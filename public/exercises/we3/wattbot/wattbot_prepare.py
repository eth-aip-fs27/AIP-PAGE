"""Before the answers: the papers, the questions, the search model, and the language model.

The WattBot notebook calls load_pages(), SearchModel(), shuffle(), load_practice(), load_hidden() and ask().
Participants do not need to read this file.
"""
import csv
import json
import os
import random
import re
import subprocess
import sys
import threading
import time
from collections import namedtuple
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor

import requests
import torch
from torch import nn

try:
    import google.colab  # noqa: F401
    ON_COLAB = True
except ImportError:
    ON_COLAB = False

COMP = "aip-wattbot"  # the private competition on Kaggle: set when it exists
SITE = "https://eth-aip-fs27.github.io/AIP-PAGE/exercises/we3/wattbot/"  # papers.csv, practice.csv
DATA = os.environ.get("WATTBOT_DATA", "/content/wattbot")  # where the files are on this machine
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"  # the GPU if there is one

GEMINI = "google/gemini-3.5-flash-lite"
PRICES = {GEMINI: (0.30, 2.50)}  # dollars per million tokens, in and out (aistudio.google.com/docs/pricing, December 2026)
OUTDATED = "Warning: Looks like you're using an outdated"  # kaggle_cli() leaves out the lines that start so

Page = namedtuple("Page", "paper number text")
Question = namedtuple("Question", "id text unit answer source")

_signed_in = False
_pages = None
_spent = 0.0  # dollars of Colab's Gemini allowance used in this session
_replies = None  # the replies so far, {(model, prompt): reply}, also in DATA/replies.jsonl
_open = {}    # the open model on the GPU, once it is loaded
csv.field_size_limit(10_000_000)


# The papers

def load_pages():
    """All pages of all papers, in order: page.paper, page.number, page.text."""
    global _pages
    if _pages is None:
        path = os.path.join(DATA, "pages.csv")
        if not os.path.exists(path):
            _write_pages(path)
        _pages = [Page(r["paper"], int(r["page"]), r["text"]) for r in _rows("pages.csv")]
        torch.manual_seed(0)  # the same training pairs and mini-batches in every first run
        random.seed(0)
    return _pages


def paper_names():
    return {page.paper for page in load_pages()}


def _write_pages(path):
    """Downloads the papers and writes their text, page by page. The arXiv papers come from the public copy that Google
    keeps with Kaggle (https://info.arxiv.org/help/bulk_data.html), the other documents from their publishers."""
    papers = _rows("papers.csv")
    os.makedirs(os.path.join(DATA, "pdf"), exist_ok=True)
    try:
        import pymupdf  # noqa: F401
    except ImportError:
        subprocess.run([sys.executable, "-m", "pip", "install", "-q", "pymupdf==2.3"], check=True)
    print("Downloading", len(papers), "papers and reading their text ...")
    with ThreadPoolExecutor(8) as pool:
        missing = [name for name in pool.map(_download_paper, papers) if name]
    if missing:
        print("No answer from the sites of:", ", ".join(missing))
    names = [r["paper"] for r in papers if r["paper"] not in missing]
    with ProcessPoolExecutor(os.cpu_count()) as pool:
        rows = [row for pages in pool.map(read_pages, names) for row in pages]
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["paper", "page", "text"])
        w.writerows(rows)


def _download_paper(row):
    """The name of the paper if it could not be downloaded."""
    path = os.path.join(DATA, "pdf", row["paper"] + ".pdf")
    if os.path.exists(path):
        return None
    for wait in (2, 5, 0):
        try:
            r = requests.get(row["pdf"], timeout=60, headers={"User-Agent": "Mozilla/5.0 (X11; Linux x86_64)"})
            r.raise_for_status()
            if r.content[:4] == b"%PDF":
                with open(path, "wb") as f:
                    f.write(r.content)
                return None
        except requests.RequestException:
            pass
        time.sleep(wait)
    return row["paper"]


def read_pages(name):
    """[(paper, page, text)]: a paragraph per line, words joined that a line break had cut, ligatures as letters."""
    import pymupdf
    flags = pymupdf.TEXTFLAGS_TEXT & ~pymupdf.TEXT_PRESERVE_LIGATURES
    blocks = [[b[4].replace("\x00", "") for b in page.get_text("blocks", flags=flags) if b[6] == 0]
              for page in pymupdf.open(os.path.join(DATA, "pdf", name + ".pdf"))]
    words = set(re.findall(r"\w+(?:-\w+)*", " ".join(b for page in blocks for b in page).lower()))

    def join(m):  # "consump-/tion" becomes consumption; "energy-/efficient" and "GPT-/3" keep the hyphen
        a, b = m.group(1), m.group(2)
        compound = (a + "-" + b).lower() in words and (a + b).lower() not in words
        return a + "-" + b if compound or not b[0].islower() else a + b

    out = []
    for n, page in enumerate(blocks, 1):
        lines = [" ".join(re.sub(r"(\w+)-[ \t]*\n[ \t]*(\w+)", join, b).split()) for b in page]
        text = "\n".join(line for line in lines if line)
        if len(text) > 100:
            out.append((name, n, text))
    return out


# The questions

def load_practice():
    """The questions whose answers are known."""
    return [Question(r["id"], r["question"], r["unit"], r["answer"], r["source"]) for r in _rows("practice.csv")]


def load_hidden():
    """The questions of the competition: Kaggle keeps their answers."""
    return [Question(r["id"], r["question"], r["unit"], None, None) for r in _rows("hidden.csv")]


def _rows(name):
    path = os.path.join(DATA, name)
    if not os.path.exists(path):
        os.makedirs(DATA, exist_ok=True)
        if name == "hidden.csv":
            _download_hidden()
        else:
            r = requests.get(SITE + name, timeout=60)
            r.raise_for_status()
            with open(path, "wb") as f:
                f.write(r.content)
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


# The search model

class SearchModel(nn.Module):
    """A search model from huggingface.co. model(texts) gives one row of numbers per text, with the gradients that training
    needs; model.encode(texts) the same without gradients, for any number of texts. Both compute in half precision:
    in full precision 48 passages do not fit into a T4's memory in training, and the index takes three times as long."""

    def __init__(self, name):
        super().__init__()
        from sentence_transformers import SentenceTransformer
        self.network = SentenceTransformer(name, device=DEVICE)

    def forward(self, texts):
        features = self.network.preprocess(list(texts))  # cut to 256 tokens: one long table would slow down its mini-batch
        features = {k: v[:, :256].to(DEVICE) if hasattr(v, "to") else v for k, v in features.items()}
        with _half():
            rows = self.network(features)["sentence_embedding"]
        return nn.functional.normalize(rows.float(), dim=1)

    def encode(self, texts):
        with _half():
            rows = self.network.encode(texts, batch_size=128, convert_to_tensor=True, show_progress_bar=False)
        return nn.functional.normalize(rows.float(), dim=-1)


def _half():
    return torch.autocast(DEVICE, dtype=torch.float16, enabled=DEVICE == "cuda")


def shuffle(X, y):
    """The two lists in one new random order: every question keeps its passage."""
    order = random.sample(range(len(X)), len(X))
    return [X[i] for i in order], [y[i] for i in order]


# The language model

def ask(prompts, model=GEMINI, max_tokens=700):
    """One reply per prompt. Gemini needs no key in Colab, but each Google account has an allowance; every other
    name is an open model from huggingface.co, which runs on this machine's GPU. A prompt that this machine has asked
    before gets the same reply again, at no cost."""
    if isinstance(prompts, str):
        return ask([prompts], model, max_tokens)[0]
    known = _known_replies()
    new = [p for p in dict.fromkeys(prompts) if (model, p) not in known]
    if len(new) < len(prompts):
        print(len(prompts) - len(new), "replies known from before")
    if new:
        send = _ask_gemini if model.startswith("google/") else _ask_open
        replies, problem = send(new, model, max_tokens)
        with open(os.path.join(DATA, "replies.jsonl"), "a", encoding="utf-8") as f:
            for prompt, reply in zip(new, replies):
                if reply:
                    known[model, prompt] = reply
                    f.write(json.dumps([model, prompt, reply]) + "\n")
        if problem:
            raise RuntimeError(problem)
    return [known.get((model, p), "") for p in prompts]


def _known_replies():
    global _replies
    if _replies is None:
        _replies = {}
        os.makedirs(DATA, exist_ok=True)
        path = os.path.join(DATA, "replies.jsonl")
        if os.path.exists(path):
            with open(path, encoding="utf-8") as f:
                for line in f:
                    model, prompt, reply = json.loads(line)
                    _replies[model, prompt] = reply
    return _replies


def _ask_gemini(prompts, model, max_tokens):
    """(replies, problem). The requests go to Colab's own service. ai.generate_text() would reserve the price of the longest
    possible reply for each of them, which uses up the allowance at once; here a reply has at most max_tokens."""
    global _spent
    from google.colab import ai
    from openai import OpenAI
    client = OpenAI(base_url=ai._get_model_proxy_host() + "/models/openapi", api_key=ai._get_model_proxy_token(),
                    max_retries=0, timeout=120)
    used_up, tokens, failed = threading.Event(), [], []

    def one(prompt):
        for wait in (2, 5, 10, 20, 0):
            if used_up.is_set():
                return ""
            try:
                r = client.chat.completions.create(model=model, max_tokens=max_tokens,
                                                   messages=[{"role": "user", "content": prompt}])
                tokens.append((r.usage.prompt_tokens, r.usage.completion_tokens))
                return r.choices[0].message.content or ""
            except Exception as e:
                if "available quota" in str(e):
                    used_up.set()
                error = str(e)
                time.sleep(wait)
        failed.append(error)
        return ""

    with ThreadPoolExecutor(16) as pool:
        replies = list(pool.map(one, prompts))
    price = PRICES.get(model)
    if price:
        _spent += sum(a * price[0] + b * price[1] for a, b in tokens) / 1e6
    print("%d replies from %s; about $%.2f of the account's Gemini allowance used in this session"
          % (len(tokens), model.split("/")[1], _spent))
    if used_up.is_set():
        return replies, ("Colab's Gemini allowance of this Google account is used up. Go on with a teammate's account, or "
                         "with an open model on this machine's GPU: ask(prompts, \"Qwen/Qwen3-4B\").")
    if failed:
        print("%d prompts got no reply: %s" % (len(failed), failed[0][:200]))
    return replies, None


def _ask_open(prompts, name, max_tokens, room=10000):
    """(replies, None). Batches of prompts of similar length, at most `room` tokens each: a T4 has memory for twice as many."""
    from transformers import AutoModelForCausalLM, AutoTokenizer
    if name not in _open:
        _open.clear()
        torch.cuda.empty_cache()
        tokenizer = AutoTokenizer.from_pretrained(name, padding_side="left")
        network = AutoModelForCausalLM.from_pretrained(name, dtype=torch.float16, device_map=DEVICE).eval()
        _open[name] = (tokenizer, network)
    tokenizer, network = _open[name]
    texts = [tokenizer.apply_chat_template([{"role": "user", "content": p}], tokenize=False, add_generation_prompt=True,
                                           enable_thinking=False) for p in prompts]
    length = [len(ids) for ids in tokenizer(texts)["input_ids"]]
    order = sorted(range(len(prompts)), key=lambda i: -length[i])
    replies = [""] * len(prompts)
    while order:
        number = max(1, min(32, room // length[order[0]]))
        chosen, order = order[:number], order[number:]
        inputs = tokenizer([texts[i] for i in chosen], return_tensors="pt", padding=True).to(DEVICE)
        with torch.no_grad():
            out = network.generate(**inputs, max_new_tokens=min(max_tokens, 300), do_sample=False,
                                   pad_token_id=tokenizer.pad_token_id)
        for i, text in zip(chosen, tokenizer.batch_decode(out[:, inputs["input_ids"].shape[1]:], skip_special_tokens=True)):
            replies[i] = text
    print("%d replies from %s" % (len(prompts), name))
    return replies, None


# Kaggle

def kaggle_cli(*args):
    """Runs Kaggle's command line tool, signed in with the Colab secret; returns what it printed."""
    global _signed_in
    if not _signed_in:
        _sign_in()
        if ON_COLAB:  # Colab's own copy of the tool predates the KAGGLE_API_TOKEN tokens
            subprocess.run([sys.executable, "-m", "pip", "install", "-q", "kaggle==2.2.5"], check=True)
        _signed_in = True
    p = subprocess.run(["kaggle", *args], capture_output=True, text=True)
    return "".join(line for line in (p.stdout + p.stderr).splitlines(True) if not line.startswith(OUTDATED))


def _sign_in():
    """Hands the token of the Colab secret KAGGLE_API_TOKEN to Kaggle's tool."""
    if os.environ.get("KAGGLE_API_TOKEN"):
        return
    token = None
    if ON_COLAB:
        from google.colab import userdata
        try:
            token = userdata.get("KAGGLE_API_TOKEN")
        except Exception:  # missing, or its notebook access off
            pass
    if not token:
        raise RuntimeError("Add the Colab secret KAGGLE_API_TOKEN (key icon, left bar) and switch on its notebook access.")
    os.environ["KAGGLE_API_TOKEN"] = token


def _download_hidden():
    """Downloads the competition's files from Kaggle into DATA; hidden.csv is one of them."""
    said = kaggle_cli("competitions", "download", COMP, "-p", DATA, "--unzip", "-q")
    if not os.path.exists(os.path.join(DATA, "hidden.csv")):
        raise RuntimeError("No questions. Join the competition on Kaggle and accept its rules first. Kaggle said:\n" + said)

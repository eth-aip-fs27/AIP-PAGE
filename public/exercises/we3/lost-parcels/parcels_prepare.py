"""Around the program: the two cabinets of notes, the search, the small language model, the drawing of a search.

The notebook "The lost parcels" calls open_cabinet(), search(), load_model(), which_town(), which_names(), show() and
show_questions(). Participants do not need to read this file.
"""
import collections
import difflib
import html
import json
import logging
import math
import os
import re
import textwrap
import warnings

FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "parcels.json")
QWEN = "Qwen/Qwen2.5-1.5B-Instruct"

_file = None        # parcels.json: the cabinets, and the replies of the language model to the notes in them
_cabinet = None     # the open cabinet: "notes", "customers", "index"
_model = None       # (tokenizer, network), once the language model is on the GPU
_replies = {}       # the replies so far in this session, {(kind, title, text): reply}
_log = []           # the notes that the searches for the present customer brought
paths = {}          # {customer: the notes that the searches for this customer brought}, for the checks
solutions = {}      # {customer: the right town, or None if nobody can know it}
ways = {}           # {customer: how many notes lie on the way to the town}


# The cabinets

def open_cabinet(name):
    """The notes of a cabinet, {title: text}, and its customers. The search looks in the cabinet opened last."""
    global _cabinet
    if name not in _load():
        raise ValueError('open_cabinet() needs "small" or "large", in quotation marks')
    cabinet = _load()[name]
    notes, customers = dict(cabinet["notes"]), list(cabinet["customers"])
    _cabinet = {"notes": notes, "customers": customers, "index": None}
    _log.clear()
    paths.clear()
    return notes, customers


def _load():
    global _file
    if _file is None:
        with open(FILE, encoding="utf-8") as f:
            _file = json.load(f)
        for name in ("small", "large"):
            for customer, (town, way) in _file[name]["customers"].items():
                solutions[customer], ways[customer] = town, way
    return _file


def _open():
    if _cabinet is None:
        raise RuntimeError("No cabinet is open yet: run the cell with open_cabinet(...) first")
    return _cabinet


# The search: keywords (BM25), and only the best note

ENDLESS = 300       # searches for one customer: more than any program of the notebook needs

SMALL_WORDS = set("""a an the of in on at to for from by with and or is are was were be been has have had it its he she his
    her him you them they their who which what where whose now not no nobody one two this that as so up out into we our us
    see also after before there because everything""".split())


def words(text):
    text = text.lower().replace("'s", " ").replace("s'", "s ")
    return [w for w in re.findall(r"[a-z0-9]+", text) if w not in SMALL_WORDS]


class Index:
    """The words of every note; those of the title count three times."""

    def __init__(self, notes):
        self.notes = dict(notes)
        self.titles = list(notes)
        self.bags = [collections.Counter(words(t) * 3 + words(notes[t])) for t in notes]
        self.sizes = [sum(bag.values()) for bag in self.bags]
        self.mean = sum(self.sizes) / max(1, len(self.sizes))
        self.spread = collections.Counter(w for bag in self.bags for w in bag)

    def best(self, text, k=1.2, b=0.75):
        wanted, best, title = words(text), 0, None
        for t, bag, size in zip(self.titles, self.bags, self.sizes):
            score = 0
            for w in wanted:
                if w in bag:
                    rare = math.log(1 + (len(self.bags) - self.spread[w] + 0.5) / (self.spread[w] + 0.5))
                    score += rare * bag[w] * (k + 1) / (bag[w] + k * (1 - b + b * size / self.mean))
            if score > best:
                best, title = score, t
        return title


def find(text):
    """The title of the note that fits best, or None if no note has a word of the text."""
    if not isinstance(text, str):
        raise TypeError("search() needs a text: the question or one name, not " + type(text).__name__)
    cabinet = _open()
    if cabinet["index"] is None or cabinet["index"].notes != cabinet["notes"]:     # a note was added or changed
        cabinet["index"] = Index(cabinet["notes"])
    return cabinet["index"].best(text)


def search(text):
    """As find(), and show() draws the note. A question begins a new customer."""
    if isinstance(text, str) and text.startswith("In which town"):
        _log.clear()
    note = find(text)
    _log.append(note)
    if len(_log) > ENDLESS:
        raise RuntimeError(f"{ENDLESS} searches for one customer: the program goes round in circles.\n"
                           "Does every note that it reads go on the list?")
    return note


# The language model: two small questions about one note. Every question comes after worked examples.

SYSTEM = "You search the archive of a company that has lost its parcels. You answer very briefly."
TOWN = ("In which town is the parcel, according to this note? Write only the town. If the note names no town, or if the "
        "parcel is not there, write NONE.")
NAMES = ("List the people, places and things that this note mentions, except %s. At most 5, one per line. If there are none, "
         "write NONE.")

NOTES = {    # invented notes for the examples; none of them is in a cabinet
    "slip": "Order slip of Zoe: One white sock. Packed on Friday into box Rose.",
    "tom": "Order slip of Tom: One grey sock. It hangs on the line at the swimming pool in Vevey.",
    "nelke": "Box Nelke: Herr Klug or Frau Kern has box Nelke. The driver of the yellow truck may know more.",
    "klug": "Herr Klug: Herr Klug is on holiday in Lugano. He took only his hat.",
    "kern": "Frau Kern: Frau Kern sells flowers. What she finds she puts into her garden shed.",
    "shed": "Garden shed: The garden shed is green and full of pots. It stands behind the school in Morges.",
    "truck": "Yellow truck: The yellow truck should have gone to Nyon on Monday, but it did not start. Its driver is Beat the baker.",
    "beat": "Beat the baker: Beat bakes at night and sleeps in the day. He gave the parcel to his aunt Rosa, who is a friend of Frau Kern.",
    "bag": "Blue bag: The blue bag is empty. It hangs behind the door of the office in Renens.",
    "moll": "Frau Moll: Frau Moll plays chess. She lives next to the station in Payerne and keeps everything under her bed.",
    "aster": "Box Aster: Box Aster is made of glass. Frau Moll carried it away. What is inside: see the order slip of Pia.",
    "gate": "Garden gate: From the garden gate it went on to the bridge house, the coal cellar or Frau Moll. Nobody saw which. What is inside: see the order slip of Pia.",
    "zahn": "Herr Zahn: Herr Zahn likes snow. On weekdays he works at the ski lift, and his bag stays there.",
}
EXAMPLES = {
    "town": [("slip", "NONE"), ("moll", "Payerne"), ("klug", "NONE"), ("shed", "Morges"), ("bag", "NONE"), ("aster", "NONE"),
             ("tom", "Vevey"), ("truck", "NONE"), ("moll", "Payerne")],
    "names": [("slip", "box Rose"), ("aster", "Frau Moll\norder slip of Pia"), ("kern", "garden shed"), ("klug", "NONE"),
              ("gate", "bridge house\ncoal cellar\nFrau Moll\norder slip of Pia"), ("zahn", "ski lift"), ("shed", "NONE"),
              ("beat", "aunt Rosa\nFrau Kern"), ("truck", "Beat the baker"), ("nelke", "Herr Klug\nFrau Kern\nyellow truck")],
}
TOWNS = """Aarau Aarberg Aigle Altdorf Appenzell Arbon Arosa Baden Basel Bellinzona Bern Biel Brig Brugg Buchs Bulle Burgdorf
    Chiasso Chur Davos Delemont Einsiedeln Frauenfeld Fribourg Geneva Glarus Grenchen Gstaad Herisau Horgen Huttwil Interlaken
    Klosters Kreuzlingen Langenthal Langnau Laufen Lausanne Lenzburg Liestal Locarno Lugano Luzern Martigny Montreux Morges
    Murten Neuchatel Nidau Nyon Olten Payerne Rapperswil Renens Romont Rorschach Sarnen Schaffhausen Schwyz Sierre Sion
    Solothurn Stans Sursee Thun Thusis Uster Uzwil Verbier Vevey Visp Wattwil Wetzikon Wil Winterthur Wohlen Yverdon Zermatt
    Zofingen Zug Zurich""".split()


def load_model(name):
    """Puts the language model on the GPU. Without a GPU, the replies to the notes come from the file."""
    global _model
    if _model is not None:
        print("The model is ready.")
        return
    try:
        import torch
        gpu = torch.cuda.is_available()
    except ImportError:
        gpu = False
    if not gpu:
        print("No GPU here, so the model's replies come from a file: it has read these notes before.")
        print("To let it read now: Runtime, Change runtime type, T4 GPU, then run the notebook again.")
        return
    print("Downloading the model, 3 GB ...")
    warnings.filterwarnings("ignore", message=".*HF_TOKEN.*")
    logging.getLogger("huggingface_hub.utils._http").setLevel(logging.ERROR)     # its advice to sign in
    from huggingface_hub.utils import disable_progress_bars
    from transformers import AutoModelForCausalLM, AutoTokenizer
    from transformers.utils.logging import disable_progress_bar
    disable_progress_bars()
    disable_progress_bar()
    tokenizer = AutoTokenizer.from_pretrained(name, padding_side="left")
    network = AutoModelForCausalLM.from_pretrained(name, dtype=torch.float16, device_map="cuda").eval()
    _model = (tokenizer, network)
    print("The model is ready.")


def prompt(kind, note):
    return "Note: " + note + "\n" + (TOWN if kind == "town" else NAMES % note.split(":")[0])


def ask(kind, notes, size=8):
    """The model's replies to one of the two questions, for many notes ("title: text"), `size` at a time."""
    import torch
    tokenizer, network = _model
    texts = []
    for note in notes:
        chat = [{"role": "system", "content": SYSTEM}]
        for example, reply in EXAMPLES[kind]:
            chat += [{"role": "user", "content": prompt(kind, NOTES[example])}, {"role": "assistant", "content": reply}]
        chat.append({"role": "user", "content": prompt(kind, note)})
        texts.append(tokenizer.apply_chat_template(chat, tokenize=False, add_generation_prompt=True))
    replies = []
    for i in range(0, len(texts), size):
        batch = tokenizer(texts[i:i + size], return_tensors="pt", padding=True).to("cuda")
        with torch.no_grad():
            out = network.generate(**batch, max_new_tokens=32, do_sample=False, temperature=None, top_p=None, top_k=None,
                                   pad_token_id=tokenizer.pad_token_id)
        replies += tokenizer.batch_decode(out[:, batch["input_ids"].shape[1]:], skip_special_tokens=True)
    return replies


def reply(kind, title):
    """The model reads the notes of the small cabinet, and every note that a participant writes, when it is asked. Its
    replies to the large cabinet are in the file, because it needs minutes for them."""
    notes = _open()["notes"]
    if not isinstance(title, str) or title not in notes:
        raise ValueError(f"the model needs the title of a note, for example a note that search() brought, not {title!r}")
    key = (kind, title, notes[title])
    if key not in _replies:
        saved = None
        for name in ("large", "small") if _model is None else ("large",):
            if _load()[name]["notes"].get(title) == notes[title]:
                saved = _load()["replies"][name][kind].get(title, saved)
        if saved is None and _model is None:
            raise RuntimeError("The model has not read this note before: it needs a GPU and load_model(...)")
        _replies[key] = ask(kind, [title + ": " + notes[title]])[0] if saved is None else saved
    return _replies[key]


def which_town(note):
    """The town where the parcel is, according to this note, or None."""
    return None if note is None else read_town(reply("town", note))


def which_names(note):
    """The people, places and things that this note names, each with a capital letter as in the titles; at most 5."""
    return [] if note is None else read_names(reply("names", note))


def read_town(text):
    """Only real towns count: "Tulip" is none, although a small model says so, and "ARBOUN" is Arbon."""
    for town in sorted(TOWNS, key=len, reverse=True):
        if re.search(r"\b" + town + r"\b", text, re.I):
            return town
    near = difflib.get_close_matches(text.strip(" .\n").lower(), [t.lower() for t in TOWNS], 1, 0.8)
    return near[0].capitalize() if near else None


def read_names(text):
    names = []
    for line in text.strip().split("\n"):
        name = re.sub(r"^[\s\-*\d.)]+", "", line).strip(" .*\"'")
        name = name[:1].upper() + name[1:]
        if name and name.upper() not in ("NONE", "NOTHING", "N/A") and name.lower() not in [n.lower() for n in names]:
            names.append(name)
    return names[:5]


def show_questions(note):
    """What the model gets to read, and what it replies. Colab does not break long lines."""
    text = note + ": " + _open()["notes"][note]
    for kind, examples in EXAMPLES.items():
        for line in prompt(kind, text).split("\n"):
            print(textwrap.fill(line, 80))
        print(f"(before it: {len(examples)} notes with the right reply, as examples)")
        print("REPLY:", ", ".join(reply(kind, note).split("\n")), "\n")


# The drawing of a search

STYLE = "display:inline-block; border:2px solid %s; border-radius:6px; padding:3px 9px; margin:3px 0; color:%s; background:%s;"
NEW, AGAIN = STYLE % ("#212121", "#212121", "#FFFFFF"), STYLE.replace("solid", "dashed") % ("#9A9A9A", "#767676", "#FFFFFF")
FOUND, NOT_FOUND = STYLE % ("#212121", "#212121", "#F2B90C"), STYLE % ("#FFFFFF", "#767676", "#FFFFFF")


def show(customer, town):
    """Draws the notes that the searches for this customer brought, in their order, and the town. A note that a search
    brought before is dashed."""
    from IPython.display import HTML, display
    path = list(_log)
    _log.clear()
    paths[customer] = path
    boxes = []
    for i, note in enumerate(path):
        boxes.append(f'<span style="{AGAIN if note in path[:i] else NEW}">{html.escape(note or "nothing")}</span>')
    boxes.append(f'<span style="{FOUND if town else NOT_FOUND}"><b>{html.escape(str(town or "no town"))}</b></span>')
    display(HTML(f'<div style="display:flex; background:#FFFFFF; color:#212121; font:15px/1.5 sans-serif; padding:4px 10px;">'
                 f'<b style="flex:0 0 76px; padding-top:5px;">{html.escape(str(customer))}</b>'
                 f'<div>{" &rarr; ".join(boxes)}</div></div>'))

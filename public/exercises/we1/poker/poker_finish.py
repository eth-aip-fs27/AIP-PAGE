"""After training: the results against the house bots, and the bot for the arena.

The poker notebook calls show_results() and save_bot(). Participants do not need to read this file.
"""
import json
import os
import subprocess
import sys
import time
import zipfile

import matplotlib

try:
    import google.colab  # noqa: F401
    ON_COLAB = True
except ImportError:
    ON_COLAB = False
IN_NOTEBOOK = "ipykernel" in sys.modules
if not IN_NOTEBOOK:
    matplotlib.use("Agg")  # a script: the figure goes to a PNG file, plt.show() would wait for its window

import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
import torch  # noqa: E402
from matplotlib.ticker import MaxNLocator  # noqa: E402
from torch import nn  # noqa: E402

import flop_poker as fp  # noqa: E402
import poker_prepare as prep  # noqa: E402

RESULT_DEALS = 5000          # deals per house bot in show_results(), each played twice: 10,000 hands
RESULT_SEED = 2027
BOT_DIR = "bot"
ZIP_NAME = "bot.zip"
MAX_FILES, MAX_BYTES, MAX_MS, MAX_IMPORT_S = 8, 2 * 1024 * 1024, 0.5, 20     # the arena's limits
CHECK_SITUATIONS = 2000


def show_results(history, model):
    """Left: the validation loss after each epoch. Right: the chips the model's bot wins per 100 hands against
    each house bot, in a duplicate match of 5,000 deals (each deal played twice, the cards and seats swapped);
    the bars' whiskers: plus and minus one standard error. Also prints them."""
    results = house_match(model, RESULT_DEALS)
    names = list(results)
    chips = [results[k][0] for k in names]
    errors = [results[k][1] for k in names]
    fig, (left, right) = plt.subplots(1, 2, figsize=(11, 4))
    left.plot(range(1, len(history) + 1), history, marker="o")
    left.xaxis.set_major_locator(MaxNLocator(integer=True))
    left.set_xlabel("epoch")
    left.set_ylabel("validation loss (mean squared error)")
    right.bar(names, chips, yerr=errors, capsize=4, color="#4a77b4")
    right.axhline(0, color="gray", linewidth=0.8)
    right.set_xlabel("house bot")
    right.set_ylabel("chips won per 100 hands")
    fig.tight_layout()
    if IN_NOTEBOOK:
        plt.show()
    else:
        fig.savefig("results.png", dpi=120)
        plt.close(fig)
        print("The figure: results.png")
    print("Chips won per 100 hands, %s deals against each house bot (each played twice):" % format(RESULT_DEALS, ","))
    for k in names:
        print("  against %-15s %+7.1f  (+- %.1f)" % (k, results[k][0], results[k][1]))


def house_match(model, deals):
    """{house bot: (chips per 100 hands, standard error)} of the model's bot, duplicate matches of `deals` deals."""
    bot = prep.ModelBot(model)
    out = {}
    for j, opponent in enumerate(fp.house_bots(RESULT_SEED)):
        out[opponent.name] = fp.duplicate(bot, opponent, deals, seed=RESULT_SEED + j)
    return out


# The bot for the arena.

def _scalar(v):
    return repr(float(v)) if isinstance(v, float) else repr(v)


LAYERS = {
    nn.Linear: lambda m: "nn.Linear(%d, %d%s)" % (m.in_features, m.out_features,
                                                 "" if m.bias is not None else ", bias=False"),
    nn.ReLU: lambda m: "nn.ReLU()",
    nn.LeakyReLU: lambda m: "nn.LeakyReLU(%s)" % _scalar(m.negative_slope),
    nn.Tanh: lambda m: "nn.Tanh()",
    nn.Sigmoid: lambda m: "nn.Sigmoid()",
    nn.ELU: lambda m: "nn.ELU(%s)" % _scalar(m.alpha),
    nn.GELU: lambda m: "nn.GELU()" if m.approximate == "none" else "nn.GELU(approximate=%r)" % m.approximate,
    nn.SiLU: lambda m: "nn.SiLU()",
    nn.Softplus: lambda m: "nn.Softplus()" if (m.beta, m.threshold) == (1, 20) else
    "nn.Softplus(%s, %s)" % (_scalar(m.beta), _scalar(m.threshold)),
    nn.Dropout: lambda m: "nn.Dropout(%s)" % _scalar(m.p),
    nn.BatchNorm1d: lambda m: "nn.BatchNorm1d(%d%s)" % (m.num_features, "" if m.affine else ", affine=False"),
    nn.LayerNorm: lambda m: "nn.LayerNorm(%d%s)" % (m.normalized_shape[0],
                                                   "" if m.elementwise_affine else ", elementwise_affine=False"),
    nn.Identity: lambda m: "nn.Identity()",
}

BOT_PY = '''# The bot for the arena, written by save_bot() (poker_finish.py).
# The arena imports this file and calls act(hole, flop, mine, theirs, first) on arrays of n situations.
import os

import numpy as np
import torch
from torch import nn

import flop_poker

torch.set_num_threads(1)

model = nn.Sequential(
{layers}
)
HERE = os.path.dirname(os.path.abspath(__file__))  # the bot's folder
model.load_state_dict(torch.load(os.path.join(HERE, "model.pt"), map_location="cpu", weights_only=True))
model.eval()


def act(hole, flop, mine, theirs, first):
    # hole (n, 2), flop (n, 3): card codes 0 to 51; mine, theirs (n,): the chips in the pot; first (n,): 1 if I act first
    X = torch.from_numpy(flop_poker.features(hole, flop, mine, theirs, first))  # (n, 37)
    with torch.no_grad():
        predictions = model(X).numpy()  # (n, 4): fold, pass, raise 1, raise 2
    predictions[~flop_poker.legal_mask(mine, theirs)] = -np.inf  # the legal actions only
    return predictions.argmax(1)  # the action with the largest prediction
'''

CHECK = r'''
import json, os, sys, time
sys.path.insert(0, sys.argv[1])          # the engine's folder
import numpy as np
import flop_poker as fp
t = time.time()
sys.path.insert(0, os.getcwd())          # the bot's folder: the working folder, as in the arena
import bot
import_s = time.time() - t
rng = np.random.default_rng(int(sys.argv[2]))
n = int(sys.argv[3])
hole, _, flop = fp.deal(n, rng)
states = fp.reachable_states()[rng.integers(0, len(fp.reachable_states()), n)]
mine, theirs, first = states[:, 0], states[:, 1], states[:, 2]
t = time.process_time()
a = bot.act(hole, flop, mine, theirs, first)
cpu = time.process_time() - t
a = np.asarray(a)
out = {"import_s": import_s, "ms": 1000 * cpu / n, "shape": list(a.shape)}
if a.shape == (n,):
    codes = a.astype(np.int64)
    ok = (codes == a) & (codes >= 0) & (codes < fp.N_ACT)
    ok[ok] = fp.legal_mask(mine, theirs)[ok][np.arange(ok.sum()), codes[ok]]
    out["illegal"] = int((~ok).sum())
    out["actions"] = np.bincount(codes[ok], minlength=fp.N_ACT).tolist()
    out["codes"] = "".join(str(int(c)) if 0 <= c < 10 else "x" for c in codes)
    one = np.asarray(bot.act(hole[:1], flop[:1], mine[:1], theirs[:1], first[:1]))
    out["one"] = list(one.shape)
    if one.shape == (1,) and one.dtype.kind in "biuf":
        c = int(one[0]) if np.isfinite(one[0]) else -1
        out["one_legal"] = bool(c == one[0] and 0 <= c < fp.N_ACT and fp.legal_mask(mine[:1], theirs[:1])[0, c])
print("RESULT " + json.dumps(out))
'''


def bot_code(model):
    """The text of bot.py for an nn.Sequential of the layers in LAYERS; a ValueError for other models."""
    if not isinstance(model, nn.Sequential):
        raise ValueError("save_bot() writes bot.py for a model made with nn.Sequential(...); this model is a %s. "
                         "Use nn.Sequential, or write bot/bot.py yourself (act(hole, flop, mine, theirs, first), as "
                         "in the bot.py that save_bot() writes) and check it with poker_finish.check_bot(\"bot\")."
                         % type(model).__name__)
    lines = []
    for layer in model:
        if type(layer) not in LAYERS:
            raise ValueError("save_bot() knows the layers %s; the model has %s. Use these layers, or write "
                             "bot/bot.py yourself (act(hole, flop, mine, theirs, first), as in the bot.py that "
                             "save_bot() writes) and check it with poker_finish.check_bot(\"bot\")."
                             % (", ".join(k.__name__ for k in LAYERS), type(layer).__name__))
        lines.append("    " + LAYERS[type(layer)](layer) + ",")
    return BOT_PY.replace("{layers}", "\n".join(lines))


def save_bot(model):
    """Writes the bot for the arena into the folder bot/: bot.py (the model's layers as code, act() as the arena
    calls it) and model.pt (the weights, model.state_dict()). Then checks the bot as the arena does, in a new
    process; writes bot.zip; in Colab, downloads it."""
    code = bot_code(model)
    state = {k: v.detach().cpu() for k, v in model.state_dict().items()}
    param = next(model.parameters(), None)
    with torch.no_grad():
        probe = model(torch.zeros(2, fp.N_FEAT, device=param.device if param is not None else "cpu"))
    if tuple(probe.shape) != (2, fp.N_ACT):
        raise ValueError("the model takes 37 numbers and must give 4 (fold, pass, raise 1, raise 2); it gives %s"
                         % (tuple(probe.shape[1:]),))
    os.makedirs(BOT_DIR, exist_ok=True)
    for name in os.listdir(BOT_DIR):
        path = os.path.join(BOT_DIR, name)
        if os.path.isfile(path) and name not in ("bot.py", "model.pt"):
            print("Note: %s is in %s/ and goes into %s as well." % (name, BOT_DIR, ZIP_NAME))
    with open(os.path.join(BOT_DIR, "bot.py"), "w") as f:
        f.write(code)
    torch.save(state, os.path.join(BOT_DIR, "model.pt"))
    print("bot/bot.py and bot/model.pt written (%s weights)." % format(sum(v.numel() for v in state.values()), ","))
    if not check_bot(BOT_DIR, model):
        print("The bot does not pass the check: bot.zip not written.")
        return
    files = sorted(f for f in os.listdir(BOT_DIR) if os.path.isfile(os.path.join(BOT_DIR, f))
                   and not f.startswith(".") and f != "__pycache__")
    with zipfile.ZipFile(ZIP_NAME, "w", zipfile.ZIP_DEFLATED) as z:
        for name in files:
            z.write(os.path.join(BOT_DIR, name), name)
    print("%s: %s (%s bytes)." % (ZIP_NAME, ", ".join(files), format(os.path.getsize(ZIP_NAME), ",")))
    if ON_COLAB:
        from google.colab import files as colab_files
        colab_files.download(ZIP_NAME)
    print("Upload %s on the arena's page (its address is given in the session) with your team's token." % ZIP_NAME)


def check_bot(folder, model=None, situations=CHECK_SITUATIONS):
    """The arena's check of a bot folder: bot.py among at most 8 files, 2 MB in all; the import of bot.py in a new
    process within 20 s; act() on 2,000 situations from random deals and reachable states, without an exception,
    one legal action each; at most 0.5 ms of CPU per situation on average. Prints what it finds; True if the bot
    passes. With `model`: the bot's actions must also be the model's."""
    folder = os.path.abspath(folder)
    names = sorted(f for f in os.listdir(folder) if os.path.isfile(os.path.join(folder, f))
                   and not f.startswith("."))
    size = sum(os.path.getsize(os.path.join(folder, f)) for f in names)
    reasons = []
    if "bot.py" not in names:
        reasons.append("no bot.py")
    if len(names) > MAX_FILES:
        reasons.append("%d files; at most %d" % (len(names), MAX_FILES))
    if size > MAX_BYTES:
        reasons.append("%s bytes; at most %s" % (format(size, ","), format(MAX_BYTES, ",")))
    result = None
    if "bot.py" in names:
        engine = os.path.dirname(os.path.abspath(fp.__file__))
        env = dict(os.environ, PYTHONDONTWRITEBYTECODE="1", OMP_NUM_THREADS="1")
        t = time.time()
        p = subprocess.run([sys.executable, "-c", CHECK, engine, str(RESULT_SEED), str(situations)], cwd=folder,
                           env=env, capture_output=True, text=True, timeout=MAX_IMPORT_S + 120)
        found = [line for line in p.stdout.splitlines() if line.startswith("RESULT ")]
        if p.returncode != 0 or not found:
            reasons.append("the bot failed:\n" + (p.stderr or p.stdout).strip()[-1500:])
        else:
            result = json.loads(found[0][len("RESULT "):])
            if result["import_s"] > MAX_IMPORT_S:
                reasons.append("the import took %.1f s; at most %d s" % (result["import_s"], MAX_IMPORT_S))
            if result["shape"] != [situations]:
                reasons.append("act() returned shape %s for %d situations" % (result["shape"], situations))
            elif result["illegal"]:
                reasons.append("%d illegal actions" % result["illegal"])
            elif result.get("one") != [1]:
                reasons.append("act() on one situation returned shape %s" % result.get("one"))
            elif not result.get("one_legal"):
                reasons.append("act() on one situation returned an illegal action")
            if result["ms"] > MAX_MS:
                reasons.append("%.3f ms of CPU per situation; at most %.1f" % (result["ms"], MAX_MS))
        if result is not None and model is not None and not reasons:
            rng = np.random.default_rng(RESULT_SEED)
            hole, _, flop = fp.deal(situations, rng)
            states = fp.reachable_states()[rng.integers(0, len(fp.reachable_states()), situations)]
            mine = prep.ModelBot(model).act(hole, flop, states[:, 0], states[:, 1], states[:, 2])
            differ = sum(a != str(int(b)) for a, b in zip(result["codes"], mine))
            if differ > situations // 100:
                reasons.append("the bot's action differs from the model's in %d of %d situations"
                               % (differ, situations))
        wall = time.time() - t
    print("The arena's check: files %s (%s bytes)" % (", ".join(names), format(size, ",")))
    if result is not None:
        print("  import %.1f s; act() on %s situations: %.4f ms of CPU per situation; actions fold, pass, raise 1, "
              "raise 2: %s" % (result["import_s"], format(situations, ","), result["ms"],
                               result.get("actions")))
        print("  check in a new process: %.1f s" % wall)
    print("  passed" if not reasons else "  NOT passed: " + "; ".join(reasons))
    return not reasons

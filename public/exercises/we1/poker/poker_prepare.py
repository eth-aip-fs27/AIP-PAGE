"""Before the model: the data of the arena's rounds as tensors.

The poker notebook calls load_data(), show_rows() and shuffle(); poker_finish.py uses ModelBot. Participants do not
need to read this file.

After each round the arena's page has a data file with games of all rounds so far, data_round_<n>.npz. A row is one
decision of a bot in a game:
    X: 37 numbers, flop_poker.features(): the ranks (13 counts, 2 to A) and suits (4 counts, c d h s) of the bot's
       hand, the ranks (13) and suits (4) of the flop, its chips in the pot, the other player's chips in the pot, it
       acts first (1 or 0).
    Y: 4 numbers, the chips the bot ends the game with (won positive, lost negative) if it takes fold, pass, raise 1,
       raise 2 at this decision and both bots then play the game to its end with the same cards. An illegal raise: Y
       as pass. Fold: minus its chips.
Its other arrays, one number per row: round, action (what the bot did), bot and other (who decided, against whom:
indices into bots, the names).
"""
import os
import re
import subprocess
import urllib.request

import numpy as np
import torch

import flop_poker as fp

try:
    from google.colab import files as colab_files
except ImportError:
    colab_files = None

SITE = "https://eth-aip-fs27.github.io/AIP-PAGE/exercises/we1/poker/"  # the folder of the helper files
REHEARSAL = "data_rehearsal.npz"                                        # the games of a rehearsal's round 1


def load_data():
    """X_train, Y_train, two float32 tensors: the rows of the arena's newest data file in the working folder,
    data_round_<n>.npz with the largest n. In Colab it first asks for the file. Without any: the file of a rehearsal,
    from the course site."""
    if colab_files is not None:
        print("Choose the newest data file from the arena's page. Cancel: the newest file here, else the rehearsal's.")
        colab_files.upload()
    path = _newest_file()
    if path is None:
        path = REHEARSAL
        print("No data_round_<n>.npz here: %s from the course site, the games of a rehearsal." % path)
        if not os.path.exists(path):
            _download(path)
    X, Y, rounds = _read(path)
    print("Data: %s, round%s %s" % (path, "s" * (len(rounds) > 1), ", ".join(str(n) for n in rounds)))
    return X, Y


def _newest_file():
    """The data file with the largest n; of several with this n the last copy (a second upload or download gets the
    name data_round_2 (1).npz). None without any."""
    found = []
    for name in os.listdir():
        match = re.fullmatch(r"data_round_(\d+)(?: ?\((\d+)\))?.*\.npz", name)
        if match:
            found.append((int(match[1]), int(match[2] or 0), os.path.getmtime(name), name))
    return max(found)[-1] if found else None


def _download(name):
    """A file of the course site into the working folder, with curl where Python has no certificates (python.org's on a
    Mac)."""
    try:
        try:
            urllib.request.urlretrieve(SITE + name, name + ".part")
        except OSError:
            subprocess.run(["curl", "-fsS", "-o", name + ".part", SITE + name], check=True)
    except (OSError, subprocess.CalledProcessError) as error:
        raise RuntimeError("The download of %s failed (%s). Download the newest data file from the arena's page, put "
                           "it in this folder and run again." % (SITE + name, error)) from None
    os.replace(name + ".part", name)


def _read(path):
    """X and Y of a data file as float32 tensors, and its rounds; a ValueError that says what to do for another file."""
    try:
        with np.load(path, allow_pickle=False) as data:
            X, Y, rounds = data["X"], data["Y"], np.unique(data["round"]).tolist()
        if X.shape != (len(X), fp.N_FEAT) or Y.shape != (len(X), fp.N_ACT) or len(X) == 0:
            raise ValueError("X %s, Y %s in place of (rows, 37), (rows, 4)" % (X.shape, Y.shape))
        return torch.from_numpy(X.astype(np.float32)), torch.from_numpy(Y.astype(np.float32)), rounds
    except Exception as error:
        raise ValueError("%s is not a complete data file of the arena (%s). Delete it, download the newest data file "
                         "from the arena's page and run again." % (path, error)) from None


def shuffle(X, Y):
    """The rows of X and of Y in one new random order: every decision keeps its four outcomes."""
    order = torch.randperm(len(X), device=X.device)
    return X[order], Y[order]


def show_rows(X, Y, count=5):
    """Prints the shapes of X and Y and their first rows: the cards as X counts them, the ranks and the suits apart
    (AK/hs: an ace and a king, a heart and a spade), the chips, who acts first, and the four values of Y."""
    print("X:", tuple(X.shape), " Y:", tuple(Y.shape), " (a row: one decision; hand and flop: ranks/suits)")
    print("%-4s %-6s %-9s %8s %11s %12s   %6s %6s %8s %8s" % ("row", "hand", "flop", "my chips", "other chips",
                                                             "I act first", "fold", "pass", "raise 1", "raise 2"))
    for i in range(min(count, len(X))):
        x = X[i].tolist()
        print("%-4d %-6s %-9s %8d %11d %12d   %+6.0f %+6.0f %+8.0f %+8.0f"
              % (i, _cards(x[0:13], x[13:17]), _cards(x[17:30], x[30:34]), x[34], x[35], x[36], *Y[i].tolist()))


def _cards(ranks, suits):
    r = "".join(fp.RANK_CHARS[k] * int(round(c)) for k, c in enumerate(ranks))[::-1]
    s = "".join(fp.SUIT_CHARS[k] * int(round(c)) for k, c in enumerate(suits))
    return r + "/" + s


class ModelBot:
    """A model as a bot: the largest of its 4 outputs among the legal actions."""

    def __init__(self, model, name="your model"):
        self.model, self.name = model, name

    def act(self, hole, flop, mine, theirs, first):
        param = next(self.model.parameters(), None)
        device = param.device if param is not None else "cpu"
        X = torch.from_numpy(fp.features(hole, flop, mine, theirs, first)).to(device)
        training = self.model.training
        self.model.eval()
        with torch.no_grad():
            q = self.model(X).float().cpu().numpy()
        self.model.train(training)
        if q.ndim != 2 or q.shape[1] != fp.N_ACT:
            raise ValueError("the model gives %s numbers per row; a bot needs 4 (fold, pass, raise 1, raise 2)"
                             % (q.shape[1:],))
        q[~fp.legal_mask(mine, theirs)] = -np.inf
        return q.argmax(1)

"""Before the model: the games that give the data, and the data as tensors.

The poker notebook calls play_games(), show_rows() and, to improve, play_games_with_model() and
play_games_from_logs(); poker_finish.py uses ModelBot. Participants do not need to read this file.

The data: hands of flop poker (flop_poker.py) between a data player, in seat 0, and the house bots (random, always
pass, always raise 2, rule; HOUSE_WEIGHTS: how many of each in every HAND_CYCLE hands); the data player acts first
in half of the hands against each. A row is one decision of the data player:
    X: 37 numbers, flop_poker.features(): the hole cards' ranks (13 counts, 2 to A) and suits (4 counts, c d h s),
       the flop's ranks (13) and suits (4), my chips in the pot, the other player's chips in the pot, I act first
       (1 or 0).
    Y: 4 numbers, the chips the data player ends the hand with (won positive, lost negative) if it takes fold,
       pass, raise 1, raise 2 at this decision and both players then play the hand to its end with the same cards
       (flop_poker.action_values()). An illegal raise: Y as pass. Fold: minus my chips.
The settings come from the simulation in ../simple/SIM2.md.
play_games_from_logs(): the same rows from the logs of an arena round, the bots of the round as opponents, each
with its cards and its actions of the round.
"""
import numpy as np
import torch

import flop_poker as fp

SEED = 0
HOUSE_WEIGHTS = [1, 1, 1, 2]   # hands against random, always pass, always raise 2, rule in each cycle of 5 hands
DATA_EPS = 0.2                 # play_games(): the rule bot, a random legal action with this probability
MODEL_EPS = 0.1                # play_games_with_model(): the model, a random legal action with this probability
TRAIN_SHARE = 0.8              # the first 80% of the hands give the training rows, the last 20% the validation rows

_rows = []                     # (X, Y, hole, flop) of the tensors returned last, for show_rows()


def play_games(n):
    """n hands against the house bots: in every 5 hands one against random, one against always pass, one against
    always raise 2 and two against the rule bot. The data player is the rule bot (flop_poker.RuleBot), with a
    random legal action one time in five. Returns four float32 tensors: X_train, Y_train (the rows of the first 80%
    of the hands) and X_valid, Y_valid (the rows of the last 20%); the rows of a hand stay together, in order."""
    data_player = fp.EpsilonBot(fp.RuleBot(SEED), DATA_EPS, SEED)
    data = _games(data_player, _opponents(SEED + 1), n, SEED)
    torch.manual_seed(0)  # the same weights and mini-batches in every first run
    return data


def play_games_with_model(model, n):
    """As play_games(), on other deals, with `model` as the data player (the largest prediction among the legal
    actions; a random legal action one time in ten): Y then holds what each action gives when the hand goes on
    with the model's play."""
    data_player = fp.EpsilonBot(ModelBot(model), MODEL_EPS, SEED + 2)
    data = _games(data_player, _opponents(SEED + 2), n, SEED + 2)
    torch.manual_seed(1)
    return data


def play_games_from_logs(path, model=None):
    """The rows from the logs of an arena round (logs_1.npz, logs_2.npz, ...: the round's deals and each bot's action
    in every situation of them). The data player plays each bot of the round in each logged deal, once in each
    seat: the bot with its cards of the round, playing its logged actions; the data player with 2 new cards in each
    game, from the 47 the bot and the flop leave (with the logged cards, the 10,000 deals come back in every game
    and 10 epochs learn them by heart). The data player: the rule bot with a random legal action one time in five,
    as in play_games(); with `model`, the model as in play_games_with_model(). Returns X_train, Y_train (the rows of
    the first 80% of the deals) and X_valid, Y_valid, as play_games()."""
    with np.load(path, allow_pickle=False) as logs:
        holes = (logs["hole0"].astype(np.int64), logs["hole1"].astype(np.int64))
        flop, first = logs["flop"].astype(np.int64), logs["first"].astype(np.int64)
        states, tables = logs["states"].astype(np.int64), logs["tables"]
    if model is None:
        data_player = fp.EpsilonBot(fp.RuleBot(SEED), DATA_EPS, SEED)
    else:
        data_player = fp.EpsilonBot(ModelBot(model), MODEL_EPS, SEED + 2)
    rng = np.random.default_rng(SEED + 3)
    n, k = len(flop), len(tables)
    parts = []
    for b in range(k):
        for seat in (0, 1):                   # the data player's seat in the logged deals
            other = holes[1 - seat]           # the logged bot's cards
            hole = _new_cards(rng, other, flop)
            bot = LoggedBot(tables[b, :, 1 - seat], other, flop, first == 1 - seat, states)
            r = fp.play_rows(data_player, bot, hole, other, flop, (first != seat).astype(np.int64))
            parts.append(((r["hand"] * k + b) * 2 + seat, r["hand"], hole[r["hand"]], r["mine"], r["theirs"],
                          r["first"], r["Y"]))
    game, deal, hole, mine, theirs, me_first, Y = (np.concatenate([p[i] for p in parts]) for i in range(7))
    order = np.argsort(game, kind="stable")   # deal by deal, each hand's decisions in order
    deal, hole, mine, theirs, me_first, Y = (v[order] for v in (deal, hole, mine, theirs, me_first, Y))
    X = fp.features(hole, flop[deal], mine, theirs, me_first)
    data = _tensors(X, Y, hole, flop[deal], deal < int(TRAIN_SHARE * n))
    torch.manual_seed(2)
    return data


def _new_cards(rng, other, flop):
    """2 cards per row, at random from the 47 cards that are not in `other` (n, 2) or `flop` (n, 3)."""
    n = len(flop)
    used = np.zeros((n, 52), bool)
    used[np.arange(n)[:, None], np.concatenate([other, flop], 1)] = True
    return np.argsort(rng.random((n, 52)) + used, 1)[:, :2]


class LoggedBot:
    """A bot of an arena round, from its logs: in each logged deal, the action it gave in the round. table (n, 18):
    its action in deal i (the hole cards hole[i], the flop flop[i], acting first where me_first[i]) at each chip
    state (mine, theirs) of `states`."""

    def __init__(self, table, hole, flop, me_first, states):
        keys = fp.hand_key(hole, flop) * 2 + me_first
        order = np.argsort(keys, kind="stable")
        self.keys, self.table = keys[order], np.asarray(table)[order]
        self.column = np.zeros((fp.CAP + 1, fp.CAP + 1), np.int64)
        self.column[states[:, 0], states[:, 1]] = np.arange(len(states))

    def act(self, hole, flop, mine, theirs, first):
        keys = fp.hand_key(hole, flop) * 2 + np.asarray(first, np.int64)
        rows = np.minimum(np.searchsorted(self.keys, keys), len(self.keys) - 1)
        return self.table[rows, self.column[mine, theirs]].astype(np.int64)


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


def _opponents(seed):
    """The house bots, each as often as HOUSE_WEIGHTS says: hand i is played against the (i % 5)-th."""
    return [bot for bot, w in zip(fp.house_bots(seed), HOUSE_WEIGHTS) for _ in range(w)]


def _games(data_player, opponents, n, seed):
    """Plays n hands: hand i against opponents[i % k], the data player acting first where (i // k) is even.
    Returns X_train, Y_train, X_valid, Y_valid."""
    if n < 10:
        raise ValueError("play at least 10 hands")
    rng = np.random.default_rng(seed)
    hole, other, flop = fp.deal(n, rng)
    k = len(opponents)
    hands = np.arange(n)
    first = (hands // k) % 2                  # the seat that acts first: 0 is the data player
    parts = []
    for g in range(k):
        idx = hands[hands % k == g]
        r = fp.play_rows(data_player, opponents[g], hole[idx], other[idx], flop[idx], first[idx])
        parts.append((idx[r["hand"]], r["mine"], r["theirs"], r["first"], r["Y"]))
    hand, mine, theirs, me_first, Y = (np.concatenate([p[i] for p in parts]) for i in range(5))
    order = np.argsort(hand, kind="stable")   # hand by hand, each hand's decisions in order
    hand, mine, theirs, me_first, Y = hand[order], mine[order], theirs[order], me_first[order], Y[order]
    X = fp.features(hole[hand], flop[hand], mine, theirs, me_first)
    return _tensors(X, Y, hole[hand], flop[hand], hand < int(TRAIN_SHARE * n))


def _tensors(X, Y, hole, flop, train):
    """X_train, Y_train (the rows where train is True), X_valid, Y_valid as float32 tensors; the rows' cards kept
    for show_rows()."""
    out = []
    _rows.clear()
    for part in (train, ~train):
        Xp, Yp = torch.from_numpy(X[part]), torch.from_numpy(Y[part].astype(np.float32))
        _rows.append((Xp, Yp, hole[part], flop[part]))
        out += [Xp, Yp]
    return out[0], out[1], out[2], out[3]


def show_rows(X, Y, count=5):
    """Prints the shapes of X and Y and their first rows: the cards (X holds their counts), the chips, who acts
    first, and the four values of Y."""
    print("X:", tuple(X.shape), " Y:", tuple(Y.shape),
          " (a row: one decision; X: its 37 inputs; Y: the chips after fold, pass, raise 1, raise 2)")
    cards = None
    for Xs, Ys, hole, flop in _rows:
        if X is Xs:
            cards = (hole, flop)
    print("%-4s %-6s %-9s %8s %11s %12s   %6s %6s %8s %8s" % ("row", "hole", "flop", "my chips", "other chips",
                                                             "I act first", "fold", "pass", "raise 1", "raise 2"))
    for i in range(min(count, len(X))):
        x = X[i].tolist()
        if cards is not None:
            hole_text, flop_text = fp.cards_str(cards[0][i]), fp.cards_str(cards[1][i])
        else:                                 # the counts only: ranks and suits apart
            hole_text, flop_text = _from_counts(x[0:13], x[13:17]), _from_counts(x[17:30], x[30:34])
        print("%-4d %-6s %-9s %8d %11d %12d   %+6.0f %+6.0f %+8.0f %+8.0f"
              % (i, hole_text, flop_text, x[34], x[35], x[36], *Y[i].tolist()))


def _from_counts(ranks, suits):
    r = "".join(fp.RANK_CHARS[k] * int(round(c)) for k, c in enumerate(ranks))[::-1]
    s = "".join(fp.SUIT_CHARS[k] * int(round(c)) for k, c in enumerate(suits))
    return r + "/" + s

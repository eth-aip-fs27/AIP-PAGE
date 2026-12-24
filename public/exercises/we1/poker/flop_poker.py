"""Flop poker: the engine (PLAN.md, "Version 3").

Two players, 1 chip each to start. A hand: a player's 2 cards (`hole` in the code). The flop: 3 cards face up on the
table. A game: one deal with its bets. The pot: the chips of both players on the table.
The showdown compares each player's 5 cards, the hand and the flop: the less likely of five combinations wins (flush,
straight, three of a kind, two pairs, pair). The same on both sides, or none on both: the cards of the combination
decide, then the other cards, the highest first; equal cards split the pot.

Actions (codes): 0 fold, 1 pass, 2 raise 1, 3 raise 2.
    fold:    give up the game; legal also when nothing is owed
    pass:    put in what is owed (0 if nothing is owed)
    raise k: match, then add k; legal only if both players stay at CAP = 10 chips or less
    an illegal answer counts as pass
A pass ends the betting, except as the first action of the game. The first player alternates between deals.

Cards 0..51: rank c // 4 in 23456789TJQKA, suit c % 4 in cdhs.

A bot: an object or module with act(hole, flop, mine, theirs, first), on numpy arrays of n situations:
hole (n, 2) and flop (n, 3) card codes; mine (n,) and theirs (n,) the chips the bot and the other player have in the
pot; first (n,) 1 where the bot acted first in the game, else 0. It returns n action codes.

Self-check: nice -n 10 python3 flop_poker.py
"""
import time
from itertools import chain, combinations
from math import comb

import numpy as np

RANK_CHARS = "23456789TJQKA"
SUIT_CHARS = "cdhs"
FOLD, PASS, RAISE1, RAISE2 = 0, 1, 2, 3
ACTIONS = ["fold", "pass", "raise 1", "raise 2"]
N_ACT = 4
ANTE = 1
CAP = 10
RAISES = (1, 2)                       # chips added by raise 1 and raise 2
N_FEAT = 37
FEATURE_NAMES = (["hole " + r for r in RANK_CHARS] + ["hole " + s for s in SUIT_CHARS]
                 + ["flop " + r for r in RANK_CHARS] + ["flop " + s for s in SUIT_CHARS]
                 + ["my chips", "other chips", "I act first"])


def card_str(c):
    """Card code 0..51 to its name, e.g. 48 to "Ac"."""
    return RANK_CHARS[c // 4] + SUIT_CHARS[c % 4]


def cards_str(cards):
    """Card codes to names, e.g. [51, 46] to "As Kh"."""
    return " ".join(card_str(int(c)) for c in cards)


def card(name):
    """Card name to its code, e.g. "As" to 51."""
    return RANK_CHARS.index(name[0].upper()) * 4 + SUIT_CHARS.index(name[1].lower())


def cards(names):
    """Card names to codes, e.g. "As Kh" to [51, 46]."""
    return [card(s) for s in names.split()]


def deal(n, rng):
    """n deals: the hand of seat 0 (n, 2), the hand of seat 1 (n, 2), the flop (n, 3)."""
    c = np.argsort(rng.random((n, 52)), axis=1)[:, :7]
    return c[:, 0:2], c[:, 2:4], c[:, 4:7]


# The 5-card evaluator, vectorised over rows.

_W = 13 ** np.arange(4, -1, -1)
HANDS = ["none", "pair", "two pairs", "three of a kind", "straight", "flush"]       # the combinations, by category()
COUNTS = [1_302_540, 1_098_240, 123_552, 59_280, 10_200, 5_148]     # how many of the 2,598,960 sets of 5 cards are each


def eval5(cards5):
    """Strength of each row of 5 distinct cards (n, 5): the combination, then its cards, then the other cards; the
    higher value wins, equal values tie. A straight in one suit is a flush, compared card by card; four of a kind and
    three with a pair are three of a kind: the rank of the three, then the two other cards, the higher first. A
    straight counts by its highest card, A 2 3 4 5 by the 5."""
    cards5 = np.asarray(cards5, dtype=np.int64)
    r, s = cards5 // 4, cards5 % 4
    cnt = (r[:, :, None] == r[:, None, :]).sum(2)                # each card's rank count
    key = -np.sort(-(cnt * 13 + r), axis=1)                       # by (count, rank), descending
    rs, cs = key % 13, key // 13
    flush = (s == s[:, :1]).all(1)
    distinct = cs[:, 0] == 1
    wheel = distinct & (rs[:, 0] == 12) & (rs[:, 1] == 3)
    straight = distinct & ~flush & ((rs[:, 0] - rs[:, 4] == 4) | wheel)
    top = np.where(wheel, 3, rs[:, 0])
    four = cs[:, 0] == 4                                          # the fourth card is one of the two other cards
    rs[four, 3:] = np.sort(rs[four, 3:], axis=1)[:, ::-1]
    cat = np.select([flush, straight, cs[:, 0] >= 3, (cs[:, 0] == 2) & (cs[:, 2] == 2), cs[:, 0] == 2],
                    [5, 4, 3, 2, 1], 0)
    tb = np.where(straight, top * _W[0], (rs * _W).sum(1))
    return cat * 13 ** 5 + tb


def category(score):
    """The combination of an eval5 value: 0 none, 1 pair, 2 two pairs, 3 three of a kind, 4 straight, 5 flush."""
    return np.asarray(score) // 13 ** 5


def _eval5_ref(c5):
    """Slow reference: a tuple (category, tie-breaks...), compared lexicographically."""
    ranks = sorted((c // 4 for c in c5), reverse=True)
    if len({c % 4 for c in c5}) == 1:
        return (5, *ranks)
    if len(set(ranks)) == 5 and ranks[0] - ranks[4] == 4:
        return (4, ranks[0])
    if ranks == [12, 3, 2, 1, 0]:
        return (4, 3)
    threes = [x for x in ranks if ranks.count(x) >= 3]
    pairs = sorted({x for x in ranks if ranks.count(x) == 2}, reverse=True)
    if threes:
        others = list(ranks)
        for x in threes[:3]:
            others.remove(x)
        return (3, threes[0], *others)
    return (len(pairs), *pairs, *(x for x in ranks if x not in pairs))


def showdown(hole0, hole1, flop):
    """+1 where seat 0's 5 cards win, -1 where seat 1's do, 0 for a tie."""
    return np.sign(eval5(np.hstack([hole0, flop])) - eval5(np.hstack([hole1, flop])))


# eval5 as a table: the value of each of the 2,598,960 sets of 5 cards, at the set's colex rank.

_BINOM = np.array([[comb(c, k) for k in range(6)] for c in range(52)], np.int64).reshape(-1)   # [c * 6 + k]: C(c, k)
_VALUES = None


def _colex_sets(n, k, memo):
    """All k-subsets of range(n), each in ascending order, in colex order (row i has colex rank i)."""
    if (n, k) not in memo:
        if k == 0:
            memo[(n, k)] = np.zeros((1, 0), np.int8)
        else:
            memo[(n, k)] = np.concatenate([np.hstack([_colex_sets(m, k - 1, memo), np.full((comb(m, k - 1), 1), m,
                                                                                               np.int8)])
                                           for m in range(k - 1, n)])
    return memo[(n, k)]


def hand_values():
    """eval5 of every set of 5 cards, by colex rank (int32; built at the first call, about 1 s)."""
    global _VALUES
    if _VALUES is None:
        sets = _colex_sets(52, 5, {})
        _VALUES = np.concatenate([eval5(sets[i:i + 400_000]) for i in range(0, len(sets), 400_000)]).astype(np.int32)
    return _VALUES


def colex_rank(cards5):
    """The colex rank of each row of 5 distinct cards (n, 5): the sum of C(c_i, i + 1) over the sorted cards."""
    c = np.sort(np.asarray(cards5, np.int64), axis=1)
    return sum(_BINOM[c[:, i] * 6 + i + 1] for i in range(5))


def _colex_rank_2_3(o1, o2, f0, f1, f2):
    """colex_rank of the sets {o1, o2, f0, f1, f2} with f0 < f1 < f2, all distinct, without sorting."""
    a0, a1, a2, b0, b1, b2, o21 = f0 < o1, f1 < o1, f2 < o1, f0 < o2, f1 < o2, f2 < o2, o2 < o1
    below1 = a0.astype(np.int64) + a1 + a2 + o21             # the cards of the set below o1
    below2 = b0.astype(np.int64) + b1 + b2 + ~o21
    return (_BINOM[o1 * 6 + below1 + 1] + _BINOM[o2 * 6 + below2 + 1] + _BINOM[f0 * 6 + 1 + ~a0 + ~b0]
            + _BINOM[f1 * 6 + 2 + ~a1 + ~b1] + _BINOM[f2 * 6 + 3 + ~a2 + ~b2])


def equity(hole, flop, rng, samples=200):
    """Each row's share of the pot against a random hand (Monte Carlo over `samples` hands, ties count 1/2)."""
    values = hand_values()
    hole, flop = np.asarray(hole, np.int64), np.asarray(flop, np.int64)
    n = len(hole)
    used = np.zeros((n, 52), bool)
    np.put_along_axis(used, hole, True, 1)
    np.put_along_axis(used, flop, True, 1)
    mine = values[colex_rank(np.hstack([hole, flop]))]
    eq = np.zeros(n)
    rest = np.argsort(used + rng.random((n, 52)), axis=1)[:, :47]     # the 47 unseen cards, shuffled
    rows = np.arange(n)
    f = np.sort(flop, axis=1)
    for _ in range(samples):
        i1 = rng.integers(0, 47, n)
        i2 = (i1 + rng.integers(1, 47, n)) % 47
        d = np.sign(mine - values[_colex_rank_2_3(rest[rows, i1], rest[rows, i2], f[:, 0], f[:, 1], f[:, 2])])
        eq += (d + 1) / 2
    return eq / samples


def _equity_ref(hole, flop, rng, samples=200):
    """equity() with eval5 in place of the table: the same random hands, the same result."""
    hole, flop = np.asarray(hole, np.int64), np.asarray(flop, np.int64)
    n = len(hole)
    used = np.zeros((n, 52), bool)
    np.put_along_axis(used, hole, True, 1)
    np.put_along_axis(used, flop, True, 1)
    mine = eval5(np.hstack([hole, flop]))
    eq = np.zeros(n)
    rest = np.argsort(used + rng.random((n, 52)), axis=1)[:, :47]
    rows = np.arange(n)
    for _ in range(samples):
        i1 = rng.integers(0, 47, n)
        i2 = (i1 + rng.integers(1, 47, n)) % 47
        opp = np.stack([rest[rows, i1], rest[rows, i2]], 1)
        eq += (np.sign(mine - eval5(np.hstack([opp, flop]))) + 1) / 2
    return eq / samples


# The 37 inputs of a decision.

def features(hole, flop, mine, theirs, first):
    """(n, 37) float32: the hand's rank counts (13, 2 to A) and suit counts (4, c d h s), the flop's rank counts (13)
    and suit counts (4), my chips in the pot, the other player's chips in the pot (1 to 10, unscaled), I act first
    (1 or 0)."""
    hole = np.atleast_2d(np.asarray(hole, np.int64))
    flop = np.atleast_2d(np.asarray(flop, np.int64))
    n = len(hole)
    x = np.zeros((n, N_FEAT), np.float32)
    rows = np.arange(n)[:, None]
    np.add.at(x, (rows, hole // 4), 1)
    np.add.at(x, (rows, 13 + hole % 4), 1)
    np.add.at(x, (rows, 17 + flop // 4), 1)
    np.add.at(x, (rows, 30 + flop % 4), 1)
    x[:, 34] = np.asarray(mine, np.float32).reshape(-1)
    x[:, 35] = np.asarray(theirs, np.float32).reshape(-1)
    x[:, 36] = np.asarray(first, np.float32).reshape(-1)
    return x


def legal_mask(mine, theirs):
    """(n, 4) bool: the legal actions of a player with `mine` chips in the pot, facing `theirs`.
    Fold and pass are always legal; raise k only if theirs + k <= CAP."""
    theirs = np.asarray(theirs).reshape(-1)
    m = np.ones((len(theirs), N_ACT), bool)
    m[:, RAISE1] = theirs + RAISES[0] <= CAP
    m[:, RAISE2] = theirs + RAISES[1] <= CAP
    return m


def legal_actions(a, mine, theirs):
    """The actions as played: codes outside 0..3 and illegal raises become pass."""
    a = np.asarray(a).reshape(-1)
    theirs = np.asarray(theirs).reshape(-1)
    if len(a) != len(theirs):
        raise ValueError("a bot answered %d actions for %d situations" % (len(a), len(theirs)))
    ok = np.isfinite(a) if a.dtype.kind == "f" else np.ones(len(a), bool)
    a = np.where(ok, a, -1).astype(np.int64)
    ok = (a >= 0) & (a < N_ACT)
    ok[ok] = legal_mask(mine, theirs)[ok][np.arange(ok.sum()), a[ok]]
    return np.where(ok, a, PASS)


def reachable_states():
    """(k, 3) int array: every (mine, theirs, first) at which a player can be asked to act."""
    seen, stack = set(), [(ANTE, ANTE, 1, 0)]          # mine, theirs, first, decisions before
    while stack:
        mine, theirs, first, before = stack.pop()
        if (mine, theirs, first, before > 0) in seen:
            continue
        seen.add((mine, theirs, first, before > 0))
        if before == 0:                                  # a first pass: the other player acts at (1, 1)
            stack.append((theirs, theirs, 1 - first, 1))
        for k in RAISES:
            if theirs + k <= CAP:
                stack.append((theirs, theirs + k, 1 - first, before + 1))
    return np.array(sorted({(m, t, f) for m, t, f, _ in seen}), np.int64)


# House bots: act(hole, flop, mine, theirs, first) -> action codes (n,).

class RandomBot:
    """A random legal action, each with the same chance."""
    name = "random"

    def __init__(self, seed=0):
        self.rng = np.random.default_rng(seed)

    def act(self, hole, flop, mine, theirs, first):
        m = legal_mask(mine, theirs)
        return (self.rng.random(m.shape) * m).argmax(1)


class PassBot:
    name = "always pass"

    def act(self, hole, flop, mine, theirs, first):
        return np.full(len(np.atleast_2d(hole)), PASS)


class Raise2Bot:
    name = "always raise 2"

    def act(self, hole, flop, mine, theirs, first):
        return np.full(len(np.atleast_2d(hole)), RAISE2)   # over the cap this is illegal and counts as pass


def hand_key(hole, flop):
    """An integer per row that names the hand and the flop, the cards of each in any order."""
    h, f = np.sort(np.asarray(hole, np.int64), 1), np.sort(np.asarray(flop, np.int64), 1)
    return (((h[:, 0] * 52 + h[:, 1]) * 52 + f[:, 0]) * 52 + f[:, 1]) * 52 + f[:, 2]


class RuleBot:
    """The house benchmark. e: the equity against a random hand (200 random hands, computed once per hand and flop).
    e >= hi: raise 2 (raise 1 if raise 2 is over the cap); e >= mid and my chips < mid_cap: raise 1;
    otherwise pass if nothing is owed or e >= owed / (pot + owed), else fold."""
    name = "rule"

    def __init__(self, seed=0, hi=0.80, mid=0.65, mid_cap=4, samples=200):
        self.hi, self.mid, self.mid_cap, self.samples = hi, mid, mid_cap, samples
        self.rng = np.random.default_rng(seed)
        self.keys, self.vals = np.zeros(0, np.int64), np.zeros(0)     # the cache, sorted by key

    def equity(self, hole, flop):
        k = hand_key(hole, flop)
        pos = np.searchsorted(self.keys, k)
        hit = pos < len(self.keys)
        hit[hit] = self.keys[pos[hit]] == k[hit]
        if not hit.all():
            new, at = np.unique(k[~hit], return_index=True)
            rows = np.flatnonzero(~hit)[at]
            e = equity(np.asarray(hole)[rows], np.asarray(flop)[rows], self.rng, self.samples)
            keys, vals = np.concatenate([self.keys, new]), np.concatenate([self.vals, e])
            order = np.argsort(keys, kind="stable")
            self.keys, self.vals = keys[order], vals[order]
            pos = np.searchsorted(self.keys, k)
        return self.vals[pos]

    def act(self, hole, flop, mine, theirs, first):
        hole, flop = np.atleast_2d(hole), np.atleast_2d(flop)
        mine, theirs = np.asarray(mine).reshape(-1), np.asarray(theirs).reshape(-1)
        e = self.equity(hole, flop)
        m = legal_mask(mine, theirs)
        owed = theirs - mine
        odds = owed / (mine + theirs + owed)
        a = np.where((owed == 0) | (e >= odds), PASS, FOLD)
        a = np.where((e >= self.mid) & (mine < self.mid_cap) & m[:, RAISE1], RAISE1, a)
        a = np.where((e >= self.hi) & m[:, RAISE1], RAISE1, a)
        a = np.where((e >= self.hi) & m[:, RAISE2], RAISE2, a)
        return a


class EpsilonBot:
    """Another bot's action, replaced with probability eps by a random legal action."""

    def __init__(self, bot, eps, seed=0):
        self.bot, self.eps, self.rng = bot, eps, np.random.default_rng(seed)
        self.name = "%s, eps %.2f" % (getattr(bot, "name", "bot"), eps)

    def act(self, hole, flop, mine, theirs, first):
        a = np.array(self.bot.act(hole, flop, mine, theirs, first), np.int64).reshape(-1)
        m = legal_mask(mine, theirs)
        r = self.rng.random(len(a)) < self.eps
        a[r] = (self.rng.random(m.shape) * m)[r].argmax(1)
        return a


HOUSE = ["random", "always pass", "always raise 2", "rule"]


def house_bots(seed=0):
    """The four house bots, in the order of HOUSE."""
    return [RandomBot(seed), PassBot(), Raise2Bot(), RuleBot(seed)]


# The betting, vectorised over games.

def play_on(bot0, bot1, hole0, hole1, flop, first, chips, to_act, before, log=None):
    """Plays games on from given states to their ends. bot0 holds hole0 in seat 0, bot1 holds hole1 in seat 1;
    first (n,): the seat that acts first in each game; chips (n, 2): each seat's chips in the pot; to_act (n,): the
    seat to act; before (n,): the actions already taken in each game (0: the next one is the game's first).
    Returns seat 0's net chips (n,), the actions taken in each game (n,), the final pot (n,).
    log: a list; if given, each decision is appended as (seat, game indices, mine, theirs, before, action)."""
    n = len(flop)
    first = np.asarray(first, np.int64)
    chips = np.array(chips, np.int64)
    to_act = np.array(to_act, np.int64)
    before = np.array(before, np.int64)
    done = np.zeros(n, bool)
    folder = np.full(n, -1)
    bots, holes = (bot0, bot1), (hole0, hole1)
    while not done.all():
        for s in (0, 1):
            idx = np.flatnonzero(~done & (to_act == s))
            if len(idx) == 0:
                continue
            mine, theirs = chips[idx, s], chips[idx, 1 - s]
            me_first = (first[idx] == s).astype(np.int64)
            a = legal_actions(bots[s].act(holes[s][idx], flop[idx], mine, theirs, me_first), mine, theirs)
            if log is not None:
                log.append((s, idx, mine, theirs, before[idx].copy(), a))
            first_action = before[idx] == 0
            before[idx] += 1
            f = a == FOLD
            folder[idx[f]] = s
            done[idx[f]] = True
            p = a == PASS
            chips[idx[p], s] = theirs[p]
            done[idx[p & ~first_action]] = True
            for code, k in ((RAISE1, RAISES[0]), (RAISE2, RAISES[1])):
                r = a == code
                chips[idx[r], s] = theirs[r] + k
            to_act[idx] = 1 - s
    win = showdown(hole0, hole1, flop)
    net0 = np.where(folder == 0, -chips[:, 0], np.where(folder == 1, chips[:, 1],
                    np.where(win > 0, chips[:, 1], np.where(win < 0, -chips[:, 0], 0))))
    return net0, before, chips.sum(1)


def play(bot0, bot1, hole0, hole1, flop, first, log=None):
    """Plays n games from the deal: bot0 holds hole0 in seat 0, bot1 holds hole1 in seat 1, first (n,) is the seat
    that acts first. Returns seat 0's net chips (n,), the actions taken in each game (n,), the final pot (n,)."""
    n = len(flop)
    return play_on(bot0, bot1, hole0, hole1, flop, first, np.full((n, 2), ANTE), first, np.zeros(n, np.int64), log)


def action_values(bot0, bot1, hole0, hole1, flop, first, seat, idx, mine, theirs, before):
    """The play-outs of m decisions: for decision i (a player in seat[i] of game idx[i], with mine[i] and theirs[i]
    chips in the pot, before[i] actions already taken), the net chips that player ends the game with if it takes
    fold, pass, raise 1, raise 2 there and both bots then play on (same cards). (m, 4); an illegal raise as pass."""
    seat = np.broadcast_to(np.asarray(seat, np.int64), np.shape(idx))
    idx, mine, theirs, before = (np.asarray(v, np.int64) for v in (idx, mine, theirs, before))
    m = len(idx)
    Y = np.zeros((m, N_ACT))
    Y[:, FOLD] = -mine
    j = np.tile(np.arange(m), 3)                         # decision of each play-out
    a = np.repeat([PASS, RAISE1, RAISE2], m)
    a = np.where(legal_mask(mine[j], theirs[j])[np.arange(3 * m), a], a, PASS)
    add = np.where(a == RAISE1, RAISES[0], np.where(a == RAISE2, RAISES[1], 0))
    h, s, t = idx[j], seat[j], theirs[j]
    sign = np.where(s == 0, 1, -1)
    ended = (a == PASS) & (before[j] > 0)                # a pass that ends the betting: the showdown at t each
    result = np.zeros(3 * m)
    if ended.any():
        e = ended
        result[e] = sign[e] * showdown(hole0[h[e]], hole1[h[e]], flop[h[e]]) * t[e]
    go = ~ended
    if go.any():
        g = np.flatnonzero(go)
        chips = np.zeros((len(g), 2), np.int64)
        chips[np.arange(len(g)), s[g]] = t[g] + add[g]
        chips[np.arange(len(g)), 1 - s[g]] = t[g]
        net0, _, _ = play_on(bot0, bot1, hole0[h[g]], hole1[h[g]], flop[h[g]], first[h[g]], chips, 1 - s[g],
                             before[j[g]] + 1)
        result[g] = sign[g] * net0
    Y[:, PASS], Y[:, RAISE1], Y[:, RAISE2] = result[:m], result[m:2 * m], result[2 * m:]
    return Y


def play_rows(bot, opponent, hole, other, flop, first, then=None):
    """Plays n games, `bot` in seat 0 with `hole`, `opponent` in seat 1 with `other`; first (n,) is the seat that
    acts first. Returns a dict of bot's decisions, in the order of the games: "hand" (the index of the game), "mine",
    "theirs", "first", "action" (m,), "Y" (m, 4) (action_values with both bots playing on), and "net" (n,) bot's chips
    per game.
    then: the bot that plays seat 0 on in the play-outs of Y (default: bot itself)."""
    log = []
    net, _, _ = play(bot, opponent, hole, other, flop, first, log)
    rec = [entry for entry in log if entry[0] == 0] or [(0,) + (np.zeros(0, np.int64),) * 5]
    hand, mine, theirs, before, action = (np.concatenate([entry[k] for entry in rec]) for k in (1, 2, 3, 4, 5))
    order = np.lexsort((before, hand))
    hand, mine, theirs, before, action = hand[order], mine[order], theirs[order], before[order], action[order]
    Y = action_values(bot if then is None else then, opponent, hole, other, flop, first, 0, hand, mine, theirs,
                      before)
    return {"hand": hand, "mine": mine, "theirs": theirs, "first": (first[hand] == 0).astype(np.int64),
            "action": action, "Y": Y, "net": net}


def duplicate(bot_a, bot_b, n, seed=0, stats=None):
    """Bot A against bot B on n deals, each played twice with the cards and seats swapped (2n games).
    Returns A's chips per 100 games and its standard error. stats: a dict to fill with action counts,
    actions per game and pots."""
    rng = np.random.default_rng(seed)
    h0, h1, flop = deal(n, rng)
    first = np.arange(n) % 2
    log_a = [] if stats is not None else None
    log_b = [] if stats is not None else None
    net1, d1, p1 = play(bot_a, bot_b, h0, h1, flop, first, log_a)       # A in seat 0
    net2, d2, p2 = play(bot_b, bot_a, h0, h1, flop, first, log_b)       # B in seat 0
    pair = net1 - net2                                                  # A's chips over the two games
    if stats is not None:
        ca, cb = np.zeros(N_ACT, np.int64), np.zeros(N_ACT, np.int64)
        for seat_a, log in ((0, log_a), (1, log_b)):
            for s, _, _, _, _, a in log:
                np.add.at(ca if s == seat_a else cb, a, 1)
        stats.update(actions_a=ca, actions_b=cb, decisions=np.concatenate([d1, d2]),
                     pots=np.concatenate([p1, p2]))
    return 100 * pair.mean() / 2, 100 * pair.std() / 2 / np.sqrt(n)


# Self-check.

class _Seq:
    """A bot for one game that plays a fixed sequence of actions."""

    def __init__(self, seq):
        self.seq = list(seq)

    def act(self, hole, flop, mine, theirs, first):
        return np.array([self.seq.pop(0)])


# Seat 0's hand, seat 1's hand, the flop, the winner (+1 seat 0, -1 seat 1, 0 a tie).
_SHOWDOWNS = [
    ("Kc 2d", "Ah Qs", "Kd Kh Ks", -1),         # three kings each, then A Q against K 2
    ("7c 7d", "8c 8d", "7h 7s 8h", -1),         # three 7s (four of a kind) against three 8s (with a pair)
    ("8h 9h", "Ah 2h", "5h 6h 7h", -1),         # two flushes, one of them 5 to 9: the A decides
    ("3h 4h", "8c 9d", "5h 6h 7h", 1),          # a flush (3 to 7) against a straight
    ("Ac 2d", "6c 7d", "3c 4d 5h", -1),         # A 2 3 4 5 counts by the 5
    ("Ac 2d", "As Ah", "3c 4d 5h", 1),          # a straight against a pair
    ("Kc Kd", "Ac 3d", "8c 8d 3h", 1),          # two pairs each: K 8 against 8 3
    ("Ac 5d", "Kc Qd", "8c 8d 3h", 1),          # the pair on the table: A against K
    ("Ac 3d", "Kc Qd", "2c 7d Jh", 1),          # no combination: the higher card in hand
    ("Ac 3d", "Ah 4s", "2c 7d Jh", -1),         # then the second
    ("Ac 3d", "Ah 3s", "2c 7d Jh", 0),
]


def self_check(seed=1):
    t0 = time.time()
    rng = np.random.default_rng(seed)
    n = 300_000
    h0, h1, flop = deal(n, rng)
    t = time.time()
    s0, s1 = eval5(np.hstack([h0, flop])), eval5(np.hstack([h1, flop]))
    print("eval5 of %d sets of 5 cards: %.2f s" % (2 * n, time.time() - t))
    freq, exact = np.bincount(category(s0), minlength=len(HANDS)) / n, np.array(COUNTS) / comb(52, 5)
    for k, name in enumerate(HANDS):
        print("%-15s measured %.5f  exact %.5f" % (name, freq[k], exact[k]))
    assert sum(COUNTS) == comb(52, 5) and np.abs(freq - exact).max() < 0.003

    # no combination on both sides: the higher card in hand decides, then the second
    none = (category(s0) == 0) & (category(s1) == 0)
    in0, in1 = (np.sort(h[none] // 4, axis=1) @ [1, 13] for h in (h0, h1))
    assert np.array_equal(showdown(h0, h1, flop)[none], np.sign(in0 - in1))
    print("no combination on both sides, %d deals: the higher card in hand decides, then the second: ok" % none.sum())

    # the combinations and their order against the slow reference, on rows sampled to cover the rare ones (four of a
    # kind and three with a pair: 3 equal neighbours among the sorted ranks)
    m = 20000
    ranks = np.sort(np.hstack([h0, flop]) // 4, axis=1)
    rows = [np.flatnonzero(category(s0) == k)[:m // len(HANDS)] for k in range(len(HANDS))]
    rows = np.concatenate(rows + [np.flatnonzero((np.diff(ranks) == 0).sum(1) == 3), np.arange(m)])
    a = np.hstack([h0[rows], flop[rows]])
    b = np.hstack([h1[rows], flop[rows]])
    ea, eb = eval5(a), eval5(b)
    bad = 0
    for i in range(len(rows)):
        ra, rb = _eval5_ref(a[i].tolist()), _eval5_ref(b[i].tolist())
        bad += int(np.sign(ea[i] - eb[i])) != int(ra > rb) - int(ra < rb)
        bad += category(ea[i]) != ra[0]
    print("showdowns that differ from the reference: %d of %d" % (bad, len(rows)))
    assert bad == 0
    for hand0, hand1, table, want in _SHOWDOWNS:
        a, b, c = cards(hand0), cards(hand1), cards(table)
        ra, rb = _eval5_ref(a + c), _eval5_ref(b + c)
        assert showdown([a], [b], [c])[0] == want == int(ra > rb) - int(ra < rb), (hand0, hand1, table)
    print("hand-made showdowns: ok (%d)" % len(_SHOWDOWNS))

    # all 2,598,960 sets of 5 cards: the count of each combination, 7,462 distinct values (counted with the slow
    # reference); a sample sorted by eval5 is sorted for the reference too
    allc = np.fromiter(chain.from_iterable(combinations(range(52), 5)), np.int8).reshape(-1, 5)
    sc = np.concatenate([eval5(allc[i:i + 500_000]) for i in range(0, len(allc), 500_000)])
    assert np.bincount(category(sc)).tolist() == COUNTS
    print("all sets of 5 cards: %s; distinct values: %d (exact 7462)"
          % (", ".join("%s %d" % c for c in zip(HANDS, COUNTS)), len(np.unique(sc))))
    assert len(np.unique(sc)) == 7462
    smp = allc[rng.choice(len(allc), 4000, replace=False)].astype(np.int64)
    order = np.argsort(eval5(smp), kind="stable")
    refs = [_eval5_ref(smp[i].tolist()) for i in order]
    assert all(refs[i] <= refs[i + 1] for i in range(len(refs) - 1))
    vals = eval5(smp[order])
    assert all((vals[i] == vals[i + 1]) == (refs[i] == refs[i + 1]) for i in range(len(refs) - 1))
    print("4,000 random sets sorted by eval5: the reference's order and ties: ok")

    # the table of the values and the equity against eval5
    t = time.time()
    values = hand_values()
    print("table of the values of all sets of 5 cards: %.1f s" % (time.time() - t))
    pick = rng.choice(len(allc), 200_000, replace=False)
    assert np.array_equal(values[colex_rank(allc[pick])], eval5(allc[pick]))
    g0, g1, gf = deal(3000, rng)
    t = time.time()
    e_ref = _equity_ref(g0, gf, np.random.default_rng(7))
    t_ref = time.time() - t
    t = time.time()
    e_tab = equity(g0, gf, np.random.default_rng(7))
    print("equity of 3,000 hands: table %.2f s, eval5 %.2f s, equal: %s" % (time.time() - t, t_ref,
                                                                            np.array_equal(e_ref, e_tab)))
    assert np.array_equal(e_ref, e_tab)

    # the inputs
    x = features([cards("As Kd")], [cards("Kh 7c 2s")], [1], [1], [1])[0]
    named = {FEATURE_NAMES[i]: x[i] for i in np.flatnonzero(x)}
    assert named == {"hole K": 1, "hole A": 1, "hole d": 1, "hole s": 1, "flop 2": 1, "flop 7": 1, "flop K": 1,
                     "flop c": 1, "flop h": 1, "flop s": 1, "my chips": 1, "other chips": 1, "I act first": 1}, named
    x = features([cards("7h 7d")], [cards("7c 7s Ah")], [3], [5], [0])[0]
    assert x[5] == 2 and x[13 + 1] == 1 and x[13 + 2] == 1 and x[17 + 5] == 2 and x[17 + 12] == 1
    assert (x[34], x[35], x[36]) == (3, 5, 0) and x.sum() == 2 + 2 + 3 + 3 + 3 + 5
    print("features: ok (%d inputs)" % N_FEAT)

    # legal actions
    assert legal_mask([1, 7, 8, 9], [1, 8, 9, 10]).tolist() == [[True] * 4, [True, True, True, True],
                                                                [True, True, True, False], [True, True, False, False]]
    assert legal_actions(np.array([3, 3, 2, 7, -1, 0]), [7, 8, 9, 1, 1, 1], [8, 9, 10, 1, 1, 1]).tolist() == \
        [3, 1, 1, 1, 1, 0]
    states = reachable_states()
    print("reachable (mine, theirs, first): %d" % len(states))
    assert ((states[:, 1] - states[:, 0] >= 0) & (states[:, 1] - states[:, 0] <= 2)).all()
    assert states[:, 1].max() == CAP and [1, 1, 1] in states.tolist() and [1, 1, 0] in states.tolist()

    # the betting: hand-made games (AA against 23 on 7 8 9: seat 0 wins at the showdown)
    H0, H1, F = np.array([[48, 49]]), np.array([[0, 5]]), np.array([[20, 25, 30]])
    cases = [([PASS], [PASS], 1, 2), ([RAISE2], [PASS], 3, 2), ([FOLD], [], -1, 1),
             ([RAISE2, RAISE2, RAISE1], [RAISE2, RAISE2, PASS], 10, 6),
             ([RAISE2] * 3, [RAISE2] * 2, 9, 5),                 # 3, 5, 7, 9; raise 2 to 11 counts as pass
             ([PASS, FOLD], [RAISE1], -1, 3), ([PASS], [FOLD], 1, 2)]
    for s0q, s1q, want, dec in cases:
        net, d, pot = play(_Seq(s0q), _Seq(s1q), H0, H1, F, np.array([0]))
        assert (net[0], d[0]) == (want, dec), (s0q, s1q, net, d)
    net, d, pot = play(_Seq([PASS]), _Seq([RAISE1]), H0, H1, F, np.array([1]))   # seat 1 first
    assert (net[0], d[0]) == (2, 2)
    print("betting cases: ok")

    # the play-outs: with bots that play the same in every play-out, the value of the action taken is the result
    rng = np.random.default_rng(seed + 1)
    g0, g1, gf = deal(20_000, rng)
    first = np.arange(20_000) % 2
    rule, house = RuleBot(seed), house_bots(seed)
    for opp in house[1:]:
        r = play_rows(rule, opp, g0, g1, gf, first)
        taken = r["Y"][np.arange(len(r["hand"])), r["action"]]
        assert np.array_equal(taken, r["net"][r["hand"]]), opp.name
        legal = legal_mask(r["mine"], r["theirs"])
        assert (r["Y"][:, FOLD] == -r["mine"]).all()
        assert (r["Y"][~legal[:, RAISE2], RAISE2] == r["Y"][~legal[:, RAISE2], PASS]).all()
        assert (np.abs(r["Y"]) <= CAP).all()
    print("play-outs: the value of the action taken equals the game's result: ok")
    # every decision's own values, played out from a log of all games, agree with play_rows in seat 1 as well
    log = []
    net0, _, _ = play(house[2], rule, g0[:2000], g1[:2000], gf[:2000], first[:2000], log)
    for s, idx, mine, theirs, before, a in log:
        if s == 1:
            Y = action_values(house[2], rule, g0, g1, gf, first, 1, idx, mine, theirs, before)
            assert np.array_equal(Y[np.arange(len(a)), a], -net0[idx])
    print("play-outs in seat 1: ok")

    # the duplicate match: the same result with the bots' places swapped, with the sign changed
    a_b, b_a = duplicate(PassBot(), rule, 2000, seed=3)[0], duplicate(rule, PassBot(), 2000, seed=3)[0]
    assert abs(a_b + b_a) < 1e-9 and duplicate(Raise2Bot(), Raise2Bot(), 1000, seed=3)[0] == 0
    e = equity(np.array([cards("Ac Ad")]), np.array([cards("2c 3d 9h")]), rng, 2000)[0]
    print("equity of Ac Ad on 2c 3d 9h against a random hand: %.3f" % e)
    print("flop_poker.py: all checks pass (%.0f s)" % (time.time() - t0))


if __name__ == "__main__":
    self_check()

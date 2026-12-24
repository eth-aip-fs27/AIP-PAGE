"""The competition's score: for each question 0.8 for the right answer and 0.2 for the right source.

Kaggle calls score(solution, submission, row_id_column_name); the notebook's score() uses this same file.
What counts as the same value follows the metric of WattBot 2026 by Chris Endemann, University of
Wisconsin-Madison (Score.py, MIT licence, https://github.com/carpentries-incubator/ML_with_AWS_SageMaker).
"""
import math
import re

import pandas as pd

BLANK = {"", "none", "nan", "na", "n/a", "is_blank", "unknown"}


class ParticipantVisibleError(Exception):
    """Shown to the participant when the file cannot be scored."""


def score(solution: pd.DataFrame, submission: pd.DataFrame, row_id_column_name: str) -> float:
    """For each question 0.8 for the right answer and 0.2 for the right source; the score is the mean.

    answer: a number within 0.1% of the right one; words, whatever their case and punctuation; 1 for true and
    0 for false; NONE if the papers do not answer the question.
    source: the paper's name; several names separated by spaces. Partial credit (F1) if some are missing or too many.
    """
    for column in (row_id_column_name, "answer", "source"):
        if column not in submission.columns:
            raise ParticipantVisibleError("The column %s is missing." % column)
    if submission[row_id_column_name].duplicated().any():
        raise ParticipantVisibleError("A question appears twice.")
    given = submission.set_index(row_id_column_name)
    missing = [i for i in solution[row_id_column_name] if i not in given.index]
    if missing:
        raise ParticipantVisibleError("%d questions are missing, for example %s." % (len(missing), missing[0]))
    points = []
    for _, truth in solution.iterrows():
        row = given.loc[truth[row_id_column_name]]
        unit = truth["unit"] if "unit" in solution.columns else ""
        right = right_answer(truth["answer"], row["answer"], unit)
        points.append(0.8 * right + 0.2 * source_f1(truth["source"], row["source"]))
    return float(sum(points) / len(points))


def right_answer(truth, given, unit=""):
    """Whether the given answer counts as right."""
    if is_blank(truth) or is_blank(given):
        return is_blank(truth) and is_blank(given)
    truth, given = str(truth).strip(), str(given).strip()
    wanted, kind = _collection(truth)
    if kind is None:
        return _same(truth, given, unit)
    values, given_kind = _collection(given)
    if given_kind is None:
        between = re.fullmatch(r"(\d[\d.,]*)\s*(?:-|–|to|and)\s*(\d[\d.,]*)\s*\D*", given)  # "4.2 to 6.6", "4.2–6.6 L"
        if between:
            values, given_kind = [between.group(1), between.group(2)], "range"
    if given_kind is not None:
        return len(values) == len(wanted) and all(
            _same(a, b, unit) for a, b in zip(sorted(wanted, key=_order), sorted(values, key=_order)))
    ends = [number(v) for v in wanted]
    if kind == "range" and len(ends) == 2 and None not in ends:  # any number between the two ends
        x = number(given, unit)
        return x is not None and min(ends) - _slack(min(ends)) <= x <= max(ends) + _slack(max(ends))
    return False


def source_f1(truth, given):
    """1 for exactly the right papers; less if some are missing or too many."""
    a, b = names(truth), names(given)
    if not a or not b:
        return float(not a and not b)
    both = len(a & b)
    return 2 * both / (len(a) + len(b))


def names(source):
    """The set of papers in "li2025b han2024", "['li2025b', 'han2024']" or "[li2025b]"."""
    if is_blank(source):
        return set()
    return {w for w in re.findall(r"[a-z0-9][a-z0-9_.-]*", str(source).lower()) if w not in BLANK}


def is_blank(value):
    return value is None or str(value).strip().strip(".").lower() in BLANK


def number(text, unit=""):
    """The number in the text, or None: "1,438", "43 percent" (unit percent), "$5", "true"."""
    t = str(text).strip().lower().rstrip(".")
    if t in ("true", "yes"):
        return 1.0
    if t in ("false", "no"):
        return 0.0
    for word in re.split(r"[\s/]+", str(unit).lower()):
        if re.search(r"[a-z]", word):
            t = re.sub(r"\b%s\b" % re.escape(word), " ", t)
    t = re.sub(r"[%$€~≈]", " ", t).strip()
    t = re.sub(r"(?<=\d),(?=\d{3}\b)", "", t)
    try:
        x = float(t)
    except ValueError:
        return None
    return x if math.isfinite(x) else None


def _slack(x):
    return max(0.001 * abs(x), 0.001)


def _same(a, b, unit=""):
    x, y = number(a, unit), number(b, unit)
    if x is not None and y is not None:
        return abs(x - y) <= _slack(x)
    return _words(a) == _words(b)


def _words(text):
    t = re.sub(r"[^\w\s]", " ", str(text).lower())
    return re.sub(r"^(the|a|an) ", "", " ".join(t.split()))


def _order(value):
    x = number(value)
    return (0, x, "") if x is not None else (1, 0.0, _words(value))


def _collection(text):
    """(values, kind): "[1, 2]" is a range, "(1, 2)" a list whose values are all required, "{a, b}" a set of words."""
    t = str(text).strip()
    kind = {"[]": "range", "()": "list", "{}": "set"}.get(t[:1] + t[-1:])
    if kind is None or len(t) < 3:
        return None, None
    return [v.strip().strip("'\"") for v in t[1:-1].split(",") if v.strip()], kind

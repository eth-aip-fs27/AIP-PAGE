"""The competition's score: for each question 0.8 for the right answer and 0.2 for the right source.

Kaggle calls score(solution, submission, row_id_column_name); the notebook's score() uses this same file.
What counts as the same value starts from the metric of WattBot 2026 by Chris Endemann, University of
Wisconsin-Madison (Score.py, MIT licence, https://github.com/carpentries-incubator/ML_with_AWS_SageMaker);
this one also reads the right value in other spellings: "about 4%", "$30M", "seven times", "1,000x",
"700 km for Oslo and 900 km for Rome".
"""
import itertools
import math
import re

import pandas as pd

BLANK = {"", "none", "nan", "na", "n/a", "is_blank", "unknown"}
DIGITS = {w: str(i) for i, w in enumerate("zero one two three four five six seven eight nine ten eleven twelve".split())}
SIZES = {"k": 1e3, "thousand": 1e3, "m": 1e6, "mil": 1e6, "mln": 1e6, "million": 1e6, "b": 1e9, "bn": 1e9, "bil": 1e9,
         "bln": 1e9, "billion": 1e9, "tn": 1e12, "trillion": 1e12}
HEDGES = ("about|approximately|approx|around|roughly|almost|nearly|over|more than|less than|under|at least|at most|up to|"
          "between|from|in|an|a|the")
CHANGE = "larger more higher greater longer faster lower less fewer smaller increase decrease reduction improvement"
OTHER_NAMES = {
    "multiplier": "x time fold as much many " + CHANGE, "percent": "pct per cent " + CHANGE, "percentage": "pp percent",
    "ms": "millisecond", "s": "second sec", "second": "sec s", "minute": "min", "hour": "hr h", "year": "yr", "usd": "dollar us",
    "hz": "hertz time-per-second", "w": "watt", "watt": "w", "kw": "kilowatt", "mw": "megawatt milliwatt", "gw": "gigawatt",
    "wh": "watt-hour", "kwh": "kilowatt-hour", "mwh": "megawatt-hour milliwatt-hour", "gwh": "gigawatt-hour",
    "twh": "terawatt-hour", "j": "joule", "kj": "kilojoule", "mj": "megajoule millijoule", "µj": "microjoule uj",
    "pj": "picojoule", "g": "gram of", "kg": "kilogram of", "ton": "tonne t metric of co2", "l": "liter litre",
    "liter": "litre l", "gl": "gigaliter gigalitre", "mb": "megabyte", "gb": "gigabyte", "dba": "db decibel",
    "cf": "cubic-feet-per-second"}  # cf: cfs without its s
# After a number, these words make it another quantity: "43 MWh" is not 43 kWh. Words of one or two letters do so as well.
OTHER_QUANTITY = re.compile(
    r"\w{1,2}|[kmgtpnuµμ]?(?:wh|hz|bps|flops?|ib)|(?:kilo|mega|giga|tera|peta|milli|micro|nano)\w+|watts?|joules?|btu|"
    r"grams?|tons?|tonnes?|pounds?|lbs|ounces?|lit(?:er|re)s?|gallons?|met(?:er|re)s?|miles?|feet|acres?|hectares?|cubic|square|"
    r"secs?|seconds?|mins?|minutes?|hrs|hours?|days?|weeks?|months?|years?|decades?|daily|monthly|yearly|annually|"
    r"percent(?:age)?|pct|points?|times|fold|bits?|bytes?|usd|dollars?|cents?|eur|euros?|chf|gbp|"
    r"hundreds?|thousands?|dozens?|half|quarters?|per|each|every|not|none|without|less|more|minus|plus|versus")


class ParticipantVisibleError(Exception):
    """Shown to the participant when the file cannot be scored."""


def score(solution: pd.DataFrame, submission: pd.DataFrame, row_id_column_name: str) -> float:
    """For each question 0.8 for the right answer and 0.2 for the right source; the score is the mean.

    answer: a number within 0.1% of the right one, with or without its unit; words, whatever their case and
    punctuation; 1 for true and 0 for false; NONE if the papers do not answer the question.
    source: the paper's name; several names separated by spaces. Partial credit (F1) if some are missing or too many.

    >>> solution = pd.DataFrame({"id": ["a", "b"], "answer": ["0.42", "NONE"], "source": ["jegham2025", "NONE"],
    ...                          "unit": ["Wh", "none"]})
    >>> entry = pd.DataFrame({"id": ["a", "b"], "answer": ["about 0.42 Wh", "NONE"], "source": ["jegham2025", "jegham2025"]})
    >>> score(solution, entry, "id")
    0.9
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
    """Whether the given answer counts as right. Two right answers stand side by side: "New York | Big Apple"."""
    if " | " in str(truth):
        return any(right_answer(one, given, unit) for one in str(truth).split(" | "))
    if is_blank(truth) or is_blank(given):
        return is_blank(truth) and is_blank(given)
    truth, given = str(truth).strip(), str(given).strip()
    wanted, kind = _collection(truth)
    if kind is None:
        return _same(truth, given, unit)
    values = _collection(given)[0]
    if values is None and kind == "range":
        x = number(given, unit)
        ends = [number(v) for v in wanted]
        if x is not None and len(ends) == 2 and None not in ends:  # any number between the two ends
            return min(ends) - _slack(min(ends)) <= x <= max(ends) + _slack(max(ends))
    readings = [values]
    if values is None:
        readings = [_two_ends(given, unit) or re.split(r"\s*(?:,(?!\d{3}\b)|;|&|\band\b)\s*", given)]
        if number(wanted[0]) is not None:  # with labels, or in a sentence: "7% of all birds eat 61% of the seeds"
            parts = re.findall(r"(?<!\S)\d\S*\s*[^\d\s]\D*|\d\S*$", given)
            readings = [[_without_label(v) for v in readings[0]],
                        [_without_label(re.sub(r"[,;]?\s+(?:and\b.*)?$", "", v)) for v in parts]]
    return any(len(values) == len(wanted) <= 6 and any(
        all(_same(a, b, unit) for a, b in zip(wanted, order)) for order in itertools.permutations(values)) for values in readings)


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
    """The number in the text, or None: "1,438", "about 43%" and "43 percent" (unit percent), "1,000x" and "seven times"
    (unit multiplier), "$30M" (unit USD), "true". A number with another unit is None: "43 MWh" (unit kWh)."""
    truth_value = re.fullmatch(r"[\W01]*(?:for )?(true|false|yes|no)[\W01]*", str(text).strip().lower())
    if truth_value:
        return float(truth_value.group(1) in ("true", "yes"))
    t = _bare(text, unit)
    more = re.fullmatch(r"([\d.]+(?: ?(?:%s))?)((?: [a-z][a-z0-9-]*){1,3})" % "|".join(SIZES), t)
    if more and not any(OTHER_QUANTITY.fullmatch(w) or w in SIZES for w in re.split(r"[ -]", more.group(2)) if w):
        return _value(more.group(1))  # "1,438 mountain huts" (unit huts), "25,000 GPU hours" (unit hours)
    return _value(t)


def _value(t):
    size = re.fullmatch(r"(\S*\d) ?(%s)" % "|".join(SIZES), t)
    try:
        x = float(size.group(1)) * SIZES[size.group(2)] if size else float(t)
    except ValueError:
        return None
    return x if math.isfinite(x) else None


def _bare(text, unit):
    """The text without its unit, a remark in brackets at the end, words such as "about", and commas in numbers."""
    t = _simple(text)
    t = re.sub(r"(?<=\S)\s*\([^()]*\)$", "", t).rstrip(". ")
    t = re.sub(r"[$€~≈<>≤≥]", " ", t).replace("%", " " if is_blank(unit) else " percent ")
    t = re.sub(r"\b(%s)\b" % "|".join(DIGITS), lambda m: DIGITS[m.group()], t)
    t = re.sub(r"^\s*(?:(?:%s)\b\s*)+" % HEDGES, "", t)
    words = [w for w in re.split(r"[\s-]+", _simple(unit).replace("/", " per ")) if re.search(r"[a-z]", w) and w not in BLANK]
    words += [a + b for a, b in zip(words, words[1:])]  # "gco2" for "g co2"
    for word in words:
        one = word[:-1] if word.endswith("s") and len(word) > 2 else word
        for name in [one] + OTHER_NAMES.get(one, "").split():
            name = re.escape(name).replace("\\-", "s?[ -]")  # "kilowatt hours", "times per second"
            t = re.sub(r"(?<![a-z%s])%s(?:s|es)?(?![a-z0-9])" % ("0-9.," if name[0].isdigit() else "", name), " ", t)
    t = re.sub(r"(?<=\d),(?=\d{3}(?!\d))", "", t.replace("/", " "))
    t = re.sub(r"[\s+-]+$", "", " ".join(t.split()))
    return t.replace(" ", "") if re.fullmatch(r"\d{1,3}(?: \d{3})+", t) else t  # "1 200"


def _simple(text):
    t = str(text).strip().lower().replace("×", "x").replace("−", "-").replace("_", " ").replace("∼", "~").replace("μ", "µ")
    t = re.sub(r"[·⋅∙]", " ", t)
    return re.sub(r"co[2₂](?:eq|e)?(?![a-z0-9])", "co2", t)


def _two_ends(text, unit):
    """["4.2", "6.6"] for "4.2 to 6.6", "4.2-6.6 L", "between 4.2 and 6.6" or "4.2% (low) to 6.6% (high)"; None for
    anything else."""
    t = re.sub(r"(?<=[\d%])\s*~\s*(?=\d)", "-", re.sub(r"\s*\([^()\d]*\)", "", _simple(text)))
    one = r"([\d.]+(?: ?(?:%s))?)" % "|".join(SIZES)
    ends = re.fullmatch(one + " ?(?:-|–|—|to|and) ?" + one, _bare(t, unit))
    return list(ends.groups()) if ends else None


def _without_label(text):
    """"700 km" for "Oslo: 700 km" or "700 km for Oslo"."""
    t = re.sub(r"^[^:]{1,40}:\s*(?=\S)", "", text)
    return re.sub(r"(?<=\S)\s+(?:(?:for|in|on|at|with|by|over|than|vs|versus)\s.*|(?:of|to)\s\D*)$", "", t)


def _slack(x):
    """0.1%, or 0.001 if that is more; for numbers below 0.005 only a fifth: 0 is not the same as 0.0003."""
    return max(0.001 * abs(x), min(0.001, 0.2 * abs(x)))


def _same(truth, given, unit=""):
    x = number(truth, unit)
    if x is None:
        return _same_words(truth, given)
    values = [number(part, unit) for part in re.split(r"\s*;\s*", str(given).strip("; "))]  # "1; true"
    return all(y is not None and abs(x - y) <= _slack(x) for y in values)


def _same_words(truth, given):
    """The same words, in singular or plural, or at most 3 words more: "Senator Edward J. Markey", "net zero commitments".
    After a name with a digit nothing may follow: "GPT-4 Turbo" is not "GPT-4". A year may follow a name without one."""
    a, b = _words(truth), _words(re.sub(r"(?<=\S)\s*\([^()]*\)\s*$", "", given))
    if a.replace(" ", "") in (b.replace(" ", ""), _words(given).replace(" ", "")):
        return True
    before, found, after = (" %s " % b).partition(" %s " % a)
    more = (before + " " + after).split()
    if not found or len(more) > 3 or re.search(r"[,;/]", given):
        return False
    if {"not", "no", "non", "without", "and", "or", "nor", "than", "versus", "vs"} & set(more):
        return False
    if not re.search(r"\d", a):
        after = re.sub(r"\b(?:19|20)\d\d\b", "", after)
        return not re.search(r"\d", before + after)
    return not (after.strip() or re.search(r"\d", before))


def _words(text):
    t = " ".join(re.sub(r"[^\w\s]", " ", str(text).lower()).split())
    t = re.sub(r"\b([a-z]{2,}[a-hj-rtv-z]|[cgt]pu)s\b", r"\1", t)  # plural
    return re.sub(r"^(the|a|an) ", "", t)


def _collection(text):
    """(values, kind): "[1, 2]" is a range, "(1, 2)" a list whose values are all required, "{a, b}" a set of words."""
    t = str(text).strip()
    kind = {"[]": "range", "()": "list", "{}": "set"}.get(t[:1] + t[-1:])
    if kind is None or len(t) < 3:
        return None, None
    return [v.strip().strip("'\"") for v in t[1:-1].split(",") if v.strip()], kind

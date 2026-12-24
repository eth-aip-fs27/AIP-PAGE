"""After the answers: the score on the practice questions, and the entry on Kaggle.

The WattBot notebook calls score() and submit_to_kaggle(). Participants do not need to read this file.
"""
import re

import pandas as pd

import wattbot_metric as metric
import wattbot_prepare as prep


def read(reply):
    """(answer, sources) from the last lines "ANSWER: ..." and "SOURCE: ..." of a reply."""
    answer = re.findall(r"(?i)\banswer[^\w\n]*:[ \t]*(.*)", reply or "")
    source = re.findall(r"(?i)\bsources?[^\w\n]*:[ \t]*(.*)", reply or "")
    answer = answer[-1].strip().strip("*`\"' ") if answer else "NONE"
    known = prep.paper_names()
    source = [n for n in sorted(metric.names(source[-1])) if n in known] if source else []
    if metric.is_blank(answer):
        return "NONE", "NONE"
    return answer, " ".join(source) or "NONE"


def score(questions, answers, prompts=None, show=5):
    """Prints the score on practice questions, where the points were lost, and the first wrong answers."""
    if questions[0].answer is None:
        print("The answers to these questions are hidden: only Kaggle can score them.")
        return
    points, right, sources, found, wrong = [], 0, 0.0, 0, []
    for i, question in enumerate(questions):
        answer, source = read(answers[i])
        ok = metric.right_answer(question.answer, answer, question.unit)
        f1 = metric.source_f1(question.source, source)
        in_prompt = prompts is not None and all("[%s]" % n in prompts[i] for n in metric.names(question.source))
        points.append(0.8 * ok + 0.2 * f1)
        right += ok
        sources += f1
        found += in_prompt
        if not ok:
            wrong.append((question, answer, source, in_prompt))
    n = len(questions)
    print("score %.3f on %d questions: %d right answers, %.0f right sources" % (sum(points) / n, n, right, sources))
    if prompts is not None:
        print("the right paper was in the prompt for %d questions" % found)
    if show and wrong:
        print("\nthe first wrong answers:")
    for question, answer, source, in_prompt in wrong[:show]:
        print("\n" + question.text + (" (%s)" % question.unit if question.unit else ""))
        print("  right:", question.answer, "in", question.source)
        print("  given:", answer, "in", source, "" if in_prompt or prompts is None else " (the right paper was not in the prompt)")


def table(questions, answers):
    """The entry as a table: id, answer, source."""
    rows = [(question.id, *read(reply)) for question, reply in zip(questions, answers)]
    return pd.DataFrame(rows, columns=["id", "answer", "source"])


def submit_to_kaggle(questions, answers, message="template"):
    """Writes submission.csv and sends it to the competition; prints Kaggle's score."""
    if questions[0].answer is not None:
        print("These are practice questions, so nothing was sent to Kaggle.")
        print("For an entry: in the cell Search, questions = load_hidden(); run Search and Answers, then this cell.")
        return
    table(questions, answers).to_csv("submission.csv", index=False)
    print("submission.csv: %d answers. Sending them to Kaggle and waiting for the score ..." % len(questions))
    said = prep.kaggle_cli("competitions", "submit", prep.COMP, "-f", "submission.csv", "-m", message,
                           "--wait", "600", "--poll-interval", "5")
    ref = re.search(r"Submission ref: (\d+)", said)
    if not ref:
        raise RuntimeError("The entry failed. Kaggle said:\n" + said)
    print(prep.kaggle_cli("competitions", "submission", ref.group(1)).strip())

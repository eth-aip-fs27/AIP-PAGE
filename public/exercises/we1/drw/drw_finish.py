"""After training: the plots of the results and the Kaggle submission.

The DRW notebook calls show_results() and submit_to_kaggle(). Participants do not need to
read this file.
"""
import json
import re
import urllib.request

import matplotlib.pyplot as plt
import numpy as np
from matplotlib.ticker import MaxNLocator
import pandas as pd

import drw_prepare as prep

COMPETITION_ID = 96164
FINAL_PRIVATE = "1st 0.13959, 10th 0.10706, 100th 0.08705, 500th 0.05494 (1,091 teams)"


def show_results(history, predictions, labels):
    """Left: the validation Pearson after each epoch. Right: the validation minutes sorted by
    prediction and cut into 20 groups of equal size, from the lowest predictions to the highest;
    the mean label of each group."""
    p = predictions.detach().double().cpu().numpy()
    y = labels.detach().double().cpu().numpy()
    groups = np.array_split(np.argsort(p), 20)
    fig, (left, right) = plt.subplots(1, 2, figsize=(11, 4))
    left.plot(range(1, len(history) + 1), history, marker="o")
    left.xaxis.set_major_locator(MaxNLocator(integer=True))
    left.set_xlabel("epoch")
    left.set_ylabel("validation Pearson")
    right.plot(range(1, 21), [y[g].mean() for g in groups], marker="o")
    right.axhline(y.mean(), color="gray", linewidth=0.8)
    right.xaxis.set_major_locator(MaxNLocator(integer=True))
    right.set_xlabel("group of validation minutes, from the lowest prediction to the highest")
    right.set_ylabel("mean label of the group")
    fig.tight_layout()
    plt.show()
    print("Validation Pearson: %.4f" % prep.pearson(predictions, labels))


def submit_to_kaggle(predictions, message="MLP from the template"):
    """Writes submission.csv (one prediction per test minute), submits it to Kaggle as a late
    submission, waits for its score and prints it beside the final leaderboard."""
    pred = predictions.detach().float().cpu().numpy()
    sample = pd.read_csv(prep.DATA + "/sample_submission.csv")
    if prep.TEST_IDS is not None:
        table = pd.DataFrame({"ID": prep.TEST_IDS, "prediction": pred})
        table = table.set_index("ID").loc[sample["ID"]].reset_index()
    else:  # the test rows come in the order of the sample file
        if len(pred) != len(sample):
            raise ValueError("%d predictions for %d test minutes" % (len(pred), len(sample)))
        table = pd.DataFrame({"ID": sample["ID"], "prediction": pred})
    table.to_csv("submission.csv", index=False)
    print("submission.csv: %d rows. Submitting; Kaggle scores it in a few minutes ..." % len(table))
    said = prep.kaggle_cli("competitions", "submit", prep.COMP, "-f", "submission.csv", "-m", message,
                           "--wait", "3600", "--poll-interval", "30")
    ref = re.search(r"Submission ref: (\d+)", said)
    if not ref:
        raise RuntimeError("The submission failed. Kaggle said:\n" + said)
    status = prep.kaggle_cli("competitions", "submission", ref.group(1))
    print(status.strip())
    private = re.search(r"Private Score:\s*(-?[0-9.]+)", status)
    if private:
        rank = _rank(float(private.group(1)))
        if rank:
            print("On the final private leaderboard, this score ranks {:,} of {:,} (late submissions do not enter it).".format(*rank))
    print("Final private leaderboard:", FINAL_PRIVATE)


def _rank(score):
    """(rank, teams): where `score` falls on the final private leaderboard; None if Kaggle does not answer."""
    request = urllib.request.Request(
        "https://www.kaggle.com/api/i/competitions.LeaderboardService/GetLeaderboard",
        data=json.dumps({"competitionId": COMPETITION_ID}).encode(), headers={"content-type": "application/json"})
    try:
        with urllib.request.urlopen(request, timeout=30) as r:
            scores = [float(e["displayScore"]) for e in json.load(r)["privateLeaderboard"]]
    except Exception:
        return None
    return sum(s > score for s in scores) + 1, len(scores)

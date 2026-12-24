"""After training: the Kaggle submission.

The DRW notebook calls submit_to_kaggle(). Participants do not need to read this file.
"""
import json
import re
import urllib.request

import pandas as pd

import drw_prepare as prep

COMPETITION_ID = 96164
FINAL_PRIVATE = "1st 0.13959, 10th 0.10706, 100th 0.08705, 500th 0.05494 (1,091 teams)"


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
    print("submission.csv: %d rows. Submitting to Kaggle and waiting for its score ..." % len(table))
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

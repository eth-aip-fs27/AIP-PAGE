"""Before the model: the Kaggle sign-in, the competition's data, and the data as tensors.

The DRW notebook calls load_data(), shuffle(), pearson() and load_test_data(); drw_finish.py
calls kaggle_cli() and reads TEST_IDS. Participants do not need to read this file.
"""
import os
import subprocess
import sys

import numpy as np
import pyarrow.parquet as pq
import torch

try:
    import google.colab  # noqa: F401
    ON_COLAB = True
except ImportError:
    ON_COLAB = False

COMP = "drw-crypto-market-prediction"
DATA = os.environ.get("DRW_DATA", "/content/drw")  # where the competition's files are downloaded
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"  # the GPU if there is one
NOT_FEATURES = ("timestamp", "label", "ID", "__index_level_0__")

FEATURES = None  # the feature columns, in the order of the columns of X
MEAN = None      # each feature's mean and standard deviation over the training minutes
STD = None
TEST_IDS = None  # the ID of each row of load_test_data()
OUTDATED = "Warning: Looks like you're using an outdated"  # kaggle_cli() leaves out the lines that start so
_signed_in = False


def load_data():
    """The training minutes as four tensors on DEVICE: X_train, y_train (the first 80% of the
    minutes) and X_valid, y_valid (the last 20%). X: one row per minute and one column per feature,
    each feature standardized; y: the label of each minute."""
    X, y = _load_train(DEVICE)
    n_train = int(0.8 * len(X))
    torch.manual_seed(0)  # the same weights and mini-batches in every first run
    return X[:n_train], y[:n_train], X[n_train:], y[n_train:]


def _load_train(device):
    """The training minutes, oldest first, as two tensors: X (standardized) and y."""
    global FEATURES
    _download()
    path = DATA + "/train.parquet"
    columns = pq.read_schema(path).names
    FEATURES = [c for c in columns if c not in NOT_FEATURES]
    X = _read_float32(path, FEATURES)
    y = _read_float32(path, ["label"])[:, 0]
    if "timestamp" in columns:
        ts = pq.read_table(path, columns=["timestamp"]).column("timestamp").to_numpy()
        if not (ts[1:] >= ts[:-1]).all():
            order = np.argsort(ts, kind="stable")
            X, y = X[order], y[order]
    return _standardize(X, device, fit=True), torch.from_numpy(y).to(device)


def shuffle(X, y):
    """The rows of X and the numbers of y in one new random order: every row keeps its label."""
    order = torch.randperm(len(X), device=X.device)
    return X[order], y[order]


def load_test_data(device=DEVICE):
    """The test minutes' features as one tensor on DEVICE, standardized with the training
    minutes' means and standard deviations. Kaggle keeps their labels."""
    global TEST_IDS
    if MEAN is None:
        raise RuntimeError("Run load_data() first: the test minutes are standardized with the training minutes' statistics.")
    path = DATA + "/test.parquet"
    columns = pq.read_schema(path).names
    X = _read_float32(path, FEATURES)
    TEST_IDS = pq.read_table(path, columns=["ID"]).column("ID").to_numpy() if "ID" in columns else None
    return _standardize(X, device, fit=False)


def pearson(a, b):
    """The competition's score: the Pearson correlation between two tensors of the same length."""
    a = a.detach().double()
    b = b.detach().double()
    a = a - a.mean()
    b = b - b.mean()
    return float((a * b).sum() / (a.norm() * b.norm()))


def kaggle_cli(*args):
    """Runs Kaggle's command line tool, signed in with the Colab secret; returns what it printed."""
    global _signed_in
    if not _signed_in:
        _sign_in()
        if ON_COLAB:  # Colab's own copy of the tool predates the KAGGLE_API_TOKEN tokens
            subprocess.run([sys.executable, "-m", "pip", "install", "-q", "kaggle==2.2.5"], check=True)
        _signed_in = True
    p = subprocess.run(["kaggle", *args], capture_output=True, text=True)
    said = p.stdout + p.stderr
    # the tool's notice that a newer version exists: the version pinned above is the one this notebook was run with
    return "".join(line for line in said.splitlines(True) if not line.startswith(OUTDATED))


def _sign_in():
    """Hands the token of the Colab secret KAGGLE_API_TOKEN to Kaggle's tool."""
    if os.environ.get("KAGGLE_API_TOKEN") or os.environ.get("KAGGLE_KEY"):
        return
    if not ON_COLAB:
        raise RuntimeError("Set the environment variable KAGGLE_API_TOKEN to your Kaggle token.")
    from google.colab import userdata

    def secret(name):
        try:
            return userdata.get(name)
        except Exception:  # missing, or its notebook access off
            return None

    if secret("KAGGLE_API_TOKEN"):
        os.environ["KAGGLE_API_TOKEN"] = secret("KAGGLE_API_TOKEN")
    elif secret("KAGGLE_KEY"):  # an older key, from kaggle.json
        os.environ["KAGGLE_USERNAME"] = secret("KAGGLE_USERNAME")
        os.environ["KAGGLE_KEY"] = secret("KAGGLE_KEY")
    else:
        raise RuntimeError("Add the Colab secret KAGGLE_API_TOKEN (key icon, left bar) and switch on its notebook access.")


def _download():
    """Downloads and unzips the competition's files into DATA, unless they are there."""
    names = ["train.parquet", "test.parquet", "sample_submission.csv"]
    if all(os.path.exists(DATA + "/" + n) for n in names):
        return
    print("Downloading the competition's data (6.8 GB) into", DATA, "...")
    said = kaggle_cli("competitions", "download", COMP, "-p", DATA, "--unzip", "-q")
    if not all(os.path.exists(DATA + "/" + n) for n in names):
        raise RuntimeError("No data. On Kaggle, accept the competition's rules (\"Late Submission\") first. "
                           "Kaggle said:\n" + said)


def _read_float32(path, columns, batch_rows=50_000):
    """Columns of a parquet file as one float32 array, read batch by batch."""
    f = pq.ParquetFile(path)
    out = np.empty((f.metadata.num_rows, len(columns)), dtype=np.float32)
    i = 0
    for batch in f.iter_batches(batch_size=batch_rows, columns=columns):
        block = np.column_stack([batch.column(c).to_numpy(zero_copy_only=False) for c in columns])
        out[i:i + len(block)] = block
        i += len(block)
    return out


def _standardize(x, device, fit):
    """float32 array -> tensor on `device`: each feature minus its mean, divided by its standard
    deviation (both over the training minutes; computed when fit is True), inf and NaN set to 0,
    clipped to [-5, 5]."""
    global MEAN, STD
    x = torch.from_numpy(x).to(device)
    x[~torch.isfinite(x)] = float("nan")
    if fit:
        mean = torch.nanmean(x, dim=0)
        std = torch.nanmean((x - mean) ** 2, dim=0).sqrt()
        std[~(std > 1e-8)] = 1.0  # constant or empty features
        MEAN, STD = mean.nan_to_num(0.0), std
    x.sub_(MEAN.to(device)).div_(STD.to(device)).nan_to_num_(0.0).clamp_(-5, 5)
    return x

# %% [markdown]
# # Flop poker: a bot in PyTorch
#
# Two players get 2 cards each, their hand. 3 cards lie face up on the table, the flop. A player's 5 cards are the hand
# and the flop.
#
# The less likely combination wins, in this order: flush (5 cards of one suit), straight (5 ranks in a row), three of a
# kind, two pairs, pair. The same combination on both sides: its cards decide, then the other cards, the highest first.
# No combination on either side: the highest card in hand wins. The arena makes this comparison.
#
# Each player puts 1 chip on the table to start. Then they take turns: fold (give up the game and the chips put in),
# pass (match the other player's chips), raise 1 or raise 2 (match them and add 1 or 2), at most 10 chips each. A pass
# ends the betting, except as the first action of the game. The winner takes all chips; a tie splits them.
#
# You build the bot that plays: a neural network that gets a decision as 37 numbers (the cards, the chips on the table,
# who acts first) and predicts the chips the game ends with after each action: fold, pass, raise 1, raise 2. The bot
# plays the action with the highest prediction.
#
# In each round of the arena the bots of all teams play each other. Round 1 is played by untrained bots. After a round
# the arena's page has a data file with games of all rounds so far: run all cells on it and upload `bot.zip`, your bot
# for the next round.
#
# In Colab:
# 1. File, Save a copy in Drive. Work in your copy: it keeps your changes.
# 2. Runtime, Run all. The default runtime is enough: no GPU.
# 3. The Data cell asks for the newest data file from the arena's page (`data_round_1.npz`, `data_round_2.npz`, ...).
# 4. The last cell checks your bot as the arena does and downloads `bot.zip`: upload it on the arena's page with your
#    team's token.
#
# On your laptop, with Claude Code for example: `poker_template.py` is this notebook as a Python script. Put it in
# one folder with `flop_poker.py`, `poker_prepare.py`, `poker_finish.py` and the newest data file and run
# `python3 poker_template.py` (Python 3 with numpy, torch and matplotlib).

# %% [hidden] Preparation: run this cell first (helper files)
import os
import subprocess
import urllib.request
HELPERS = "https://eth-aip-fs27.github.io/AIP-PAGE/exercises/we1/poker/"
for name in ["flop_poker.py", "poker_prepare.py", "poker_finish.py"]:
    if not os.path.exists(name):
        try:
            urllib.request.urlretrieve(HELPERS + name, name)
        except OSError:  # a Python without certificates, as python.org's on a Mac: curl
            subprocess.run(["curl", "-fsS", "-o", name, HELPERS + name], check=True)

# %% [markdown]
# ## Data
#
# The cell takes the newest data file of the arena; without one, the file of a rehearsal from the course site. A row is
# one decision of a bot in a game of a round.
# - X, 37 numbers: the counts of the ranks (2 to A) and suits of its hand and of the flop, its chips on the table, the
#   other player's chips on the table, whether it acts first (1 or 0).
# - Y, 4 numbers: the chips the game ends with for this bot (won positive, lost negative) if it folds, passes, raises 1
#   or raises 2 at this decision. The arena knows all cards and both bots, and plays each action out.

# %%
from poker_prepare import load_data, show_rows

X_train, Y_train = load_data()  # the games of the arena's rounds so far
show_rows(X_train, Y_train)

# %% [markdown]
# ## Model, optimizer and loss

# %%
import torch
from torch import nn

model = nn.Sequential(
    nn.Linear(37, 32),
    nn.ReLU(),
    nn.Linear(32, 4)
)
optimizer = torch.optim.Adam(model.parameters(), lr=0.001)  # lr: learning rate
loss_function = nn.MSELoss()  # mean squared error over the 4 numbers of each row

# %% [markdown]
# ## Training
#
# Running the Training cell again trains the same network further; to start over, run the Model cell first.

# %%
from poker_prepare import shuffle

for epoch in range(5):
    X_train, Y_train = shuffle(X_train, Y_train)  # the same new random order for both
    for s in range(0, len(X_train), 256):  # mini-batches of 256 rows
        X_batch = X_train[s:s + 256]
        Y_batch = Y_train[s:s + 256]
        Y_hat = model(X_batch)  # four numbers per row, like Y_batch
        loss = loss_function(Y_hat, Y_batch)
        optimizer.zero_grad()  # set the gradients to 0
        loss.backward()        # compute the gradients of the loss
        optimizer.step()       # change the weights against the gradients

# %% [markdown]
# ## Results
#
# The four house bots, which also play in every round: random (a random action), always pass, always raise 2, and rule
# (it raises, passes or folds by its chance of winning).

# %%
from poker_finish import show_results

show_results(model)  # chips won per 100 games against each house bot

# %% [markdown]
# ## Submission

# %%
from poker_finish import save_bot

save_bot(model)  # bot/bot.py and bot/model.pt; the arena's check; bot.zip (Colab: downloaded)

# %% [markdown]
# ## Improving
#
# - After each round: the new data file from the arena's page, all cells (Colab: Runtime, Run all; the script:
#   `python3 poker_template.py`), then `bot.zip` to the arena.
# - A second hidden layer: `nn.Linear(37, 32), nn.ReLU(), nn.Linear(32, 32), nn.ReLU(), nn.Linear(32, 4)`.
# - More numbers per layer: 64 in place of 32.
# - More epochs: `range(10)`. The Training cell run again trains the same network further.
# - Another learning rate: `lr=0.0005`.
# - Claude Code: in the folder of `poker_template.py`, ask Claude Code for a change and run
#   `python3 poker_template.py`.

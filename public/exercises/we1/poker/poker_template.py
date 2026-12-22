# %% [markdown]
# # Flop poker: a bot in PyTorch
#
# Two players put 1 chip each into the pot and get 2 cards each; 3 cards lie open, the flop. They take turns:
# fold, pass (put in what is owed) or raise 1 or 2 chips, at most 10 chips each. A pass ends the betting, except as
# the first action of the hand; then the better 5-card hand (2 own cards and the flop) wins the pot.
#
# You build the bot: a neural network that gets a decision as 37 numbers (the cards, the chips in the pot, who acts
# first) and predicts the chips the hand ends with after each action: fold, pass, raise 1, raise 2. The bot plays
# the action with the largest prediction. In the arena, the bots of all teams play each other.
#
# In Colab:
# 1. File, Save a copy in Drive. Work in your copy: it keeps your changes.
# 2. Runtime, Run all. The default runtime is enough: no GPU.
#
# The last cell checks your bot as the arena does and downloads `bot.zip`: upload it on the arena's page with your
# team's token.
#
# On your laptop, with Claude Code for example: `poker_template.py` is this notebook as a Python script. Put it in
# one folder with `flop_poker.py`, `poker_prepare.py` and `poker_finish.py` and run `python3 poker_template.py`
# (Python 3 with numpy, torch and matplotlib).

# %% [hidden] Preparation: run this cell first (helper files, libraries)
import os
import urllib.request
HELPERS = "https://eth-aip-fs27.github.io/AIP-PAGE/exercises/we1/poker/"
for name in ["flop_poker.py", "poker_prepare.py", "poker_finish.py"]:
    if not os.path.exists(name):
        urllib.request.urlretrieve(HELPERS + name, name)
import torch
from torch import nn
from poker_prepare import play_games, show_rows
from poker_finish import show_results, save_bot

# %% [markdown]
# ## Data
#
# Simulated hands between a data player (the house bot "rule", with a random action one time in five) and the house
# bots random, always pass, always raise 2 and rule. A row is one decision of the data player.
# X, 37 numbers: the counts of the ranks (2 to A) and suits of its 2 cards and of the flop, its chips in the pot,
# the other player's chips in the pot, it acts first (1 or 0).
# Y, 4 numbers: the chips the hand ends with for the data player (won positive, lost negative) if it folds, passes,
# raises 1 or raises 2 at this decision; the simulator knows all cards and plays each action out.

# %%
X_train, Y_train, X_valid, Y_valid = play_games(400000)  # 400,000 hands against the house bots
show_rows(X_train, Y_train)

# %% [markdown]
# ## Model

# %%
def make_model():
    model = nn.Sequential(
        nn.Linear(37, 64), nn.ReLU(),
        nn.Linear(64, 64), nn.ReLU(),
        nn.Linear(64, 4)
    )
    return model

# %% [markdown]
# ## Predictions

# %%
def predict(model, X):
    with torch.no_grad():  # no gradients needed
        return model(X)  # four numbers per row, like Y

# %% [markdown]
# ## Training

# %%
def fit(model):
    optimizer = torch.optim.Adam(model.parameters(), lr=0.001)  # lr: learning rate
    loss_function = nn.MSELoss()  # mean squared error over the 4 numbers of each row
    history = []
    for epoch in range(10):
        shuffled = torch.randperm(len(X_train))  # the row numbers in a random order
        for rows in shuffled.split(256):  # mini-batches of 256 rows
            X_batch = X_train[rows]
            Y_batch = Y_train[rows]
            output = model(X_batch)
            loss = loss_function(output, Y_batch)
            optimizer.zero_grad()  # clear the gradients of the previous mini-batch
            loss.backward()        # compute the gradients of the loss
            optimizer.step()       # change the weights against the gradients
        predictions = predict(model, X_valid)
        valid_loss = loss_function(predictions, Y_valid).item()
        history.append(valid_loss)
        print("validation loss:", round(valid_loss, 3))
    return history

# %%
model = make_model()
history = fit(model)

# %% [markdown]
# ## Results

# %%
show_results(history, model)  # the validation loss; chips won per 100 hands against each house bot

# %% [markdown]
# ## Submission

# %%
save_bot(model)  # bot/bot.py and bot/model.pt; the arena's check; bot.zip (Colab: downloaded)

# %% [markdown]
# ## Improving
#
# After a change, run the cells again (Colab: Runtime, Run all; the script: `python3 poker_template.py`) and compare
# the chips won in Results. Ideas:
# - More hands: `play_games(800000)`; more epochs or another learning rate in `fit`.
# - A larger network in `make_model`: more units per layer (128), or a third hidden layer.
# - A second round of data: hands in which your model is the data player (a random action one time in ten), so Y
#   tells what each action gives when the hand goes on with your model's play. Train the same model further on them:
#
# ```python
# from poker_prepare import play_games_with_model
# X_train, Y_train, X_valid, Y_valid = play_games_with_model(model, 400000)
# history = fit(model)
# show_results(history, model)
# save_bot(model)
# ```
#
# - The arena's logs: after rounds 1 and 2 the arena's page offers `logs_1.npz` and `logs_2.npz`, the round's deals
#   (both players' cards, the flop, who acts first) and every bot's action in every situation of them. Put the file
#   next to this notebook (Colab: the Files panel). `play_games_from_logs` plays the data player against every bot of
#   the round on these deals, each bot with its cards and actions of the round, the data player with new cards:
#
# ```python
# from poker_prepare import play_games_from_logs
# X_train, Y_train, X_valid, Y_valid = play_games_from_logs("logs_1.npz")
# history = fit(model)
# save_bot(model)
# ```
#
# - Claude Code: in the folder of `poker_template.py`, ask Claude Code for a change and run
#   `python3 poker_template.py`.

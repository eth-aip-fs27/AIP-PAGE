"""After each task: the check, the table of the four programs, and the result at the end.

The notebook "The lost parcels" calls check(), compare() and result(). Participants do not need to read this file.
"""
import html

import parcels_prepare as prep

PROGRAMS = {1: "One search", 2: "Search again", 3: "With the list of notes read", 4: "With the list of candidates"}
LIMIT = 20      # searches of program 2, which can go round in circles
done = {}       # {task: True or False}, True once its check has said so
_found = None   # how many of the 108 the participant's own program found


def run(program, customer, top=True):
    """(town, the notes that the searches brought) of program 1, 2, 3 or 4, with the same model and the same notes. The new
    names of program 4 go on top of the list, or to its end."""
    todo, read, path, town = [f"In which town is {customer}'s sock now?"], [], [], None
    while todo and not town and (program > 2 or len(path) < LIMIT):
        note = prep.find(todo.pop(0))
        path.append(note)
        if note in read and program > 2:
            continue
        read.append(note)
        town = prep.which_town(note)
        names = [] if program == 1 else prep.which_names(note)
        if program < 4:
            todo = names
        else:
            names = [name for name in names if name not in todo and name not in read]
            todo = names + todo if top else todo + names
    return town, path


def say(town):
    return "no town" if town is None else str(town)


def check(task, answers):
    """Compares the results, not the code: tasks 1 to 4 with {customer: town}, task 5 with the number of right answers."""
    prep._open()
    right = _check_number(answers) if task == 5 else _check_towns(task, answers)
    done[task] = right or done.get(task, False)     # a task that was right stays so: section 9 plays with the programs


def _check_towns(task, answers):
    customers = prep._cabinet["customers"]
    if not isinstance(answers, dict) or list(answers) == customers[:len(answers)] and len(answers) < len(customers):
        print("Not yet. The program has not reached every customer: run the cell above again.")
        return False
    if set(answers) != set(customers):      # section 9: a customer of the participant's own, or only one of them
        print(f"This check needs the {len(customers)} customers of the cabinet.")
        print("Run the cell of section 1, then the cell above, then this one.")
        return False
    for customer in customers:
        town, _ = run(task, customer)
        if answers[customer] != town:
            print(f"Not yet. For {customer} your program says: {say(answers[customer])}. It should say: {say(town)}.")
            return False
    if task == 4:
        own = [prep.paths.get(customer, []) for customer in customers]
        right = [[run(4, customer, top)[1] for customer in customers] for top in (True, False)]
        more, enough = sum(map(len, own)), sum(map(len, right[0]))
        if own not in right and more > enough:
            print(f"Not yet. The towns are right, but your program needs {more} searches, and {enough} are enough.")
            print("Does a name become a candidate only if it is on neither list?")
            return False
    known = [customer for customer in customers if prep.solutions.get(customer)]     # nobody knows where Jack's sock is
    found = [customer for customer in known if answers[customer] == prep.solutions[customer]]
    print(f"✅ Task {task} is right. Socks found: {len(found)} of {len(known)}.")
    if len(customers) < 20:
        print(", ".join(found))
    return True


def score(program, top=True):
    """How many customers of the open cabinet get the right town, by the number of notes on the way."""
    count = {}
    for customer in prep._cabinet["customers"]:
        way = prep.ways[customer]
        count[way] = count.get(way, 0) + (run(program, customer, top)[0] == prep.solutions[customer])
    return count


def _check_number(number):
    global _found
    total, right = len(prep._cabinet["customers"]), [sum(score(4, top).values()) for top in (True, False)]
    if total < 100:
        print('Not yet. This is the small cabinet: open_cabinet("large") opens the one with 108 customers.')
        return False
    if number in right:
        _found = number
        print(f"✅ Task 5 is right: your program finds {number} of the {total} socks.")
        return True
    print(f"Not yet. Your program finds {number} of the {total} socks, and it should find {right[0]}.")
    for program in (1, 2, 3):
        if number == sum(score(program).values()):
            print(f'This is the number of the program "{PROGRAMS[program]}". Is it the loop of task 4?')
    return False


def compare():
    """The four programs on the open cabinet: right answers by the number of notes on the way to the town."""
    from IPython.display import HTML, display
    customers = prep._cabinet["customers"]
    lengths = sorted({prep.ways[c] for c in customers})
    of = {n: sum(prep.ways[c] == n for c in customers) for n in lengths}
    cell = 'style="padding:7px 12px; text-align:center; border:1px solid #D9D9D9; background:%s;"'
    rows = [f'<tr><th style="padding:7px 12px; text-align:left;">Notes on the way to the town</th>'
            + "".join(f'<th {cell % "#FFFFFF"}>{n}</th>' for n in lengths) + f'<th {cell % "#FFFFFF"}>of {len(customers)}</th></tr>']
    for program, name in PROGRAMS.items():
        count = score(program)
        cells = "".join(f'<td {cell % ("rgba(242,185,12,%.2f)" % (count[n] / of[n]))}>{count[n]}</td>' for n in lengths)
        rows.append(f'<tr><td style="padding:7px 12px; text-align:left;">{html.escape(name)}</td>{cells}'
                    f'<td {cell % "#FFFFFF"}><b>{sum(count.values())}</b></td></tr>')
    display(HTML('<table style="border-collapse:collapse; background:#FFFFFF; color:#212121; font:15px sans-serif;">'
                 + "".join(rows) + "</table>"))


def result():
    """The verdict on the notebook as a banner."""
    from IPython.display import HTML, display
    still = [str(task) for task in (1, 2, 3, 4, 5) if not done.get(task)]
    if still:
        colour, ground, headline = "#D55E00", "#FBEAE1", "&#10007; Not yet"
        detail = "Still open: task " + ", ".join(still) + ". The check after each task says what is missing."
    else:
        colour, ground, headline = "#0072B2", "#E6F0F7", "&#10003; Your agent finds the socks"
        detail = f"All five tasks are right. Your program finds {_found} of the 108 socks."
    display(HTML(f'<div style="border-left:10px solid {colour}; background:{ground}; color:#212121; padding:14px 20px; '
                 f'font-family:sans-serif;"><div style="font-size:26px; font-weight:bold; color:{colour};">{headline}</div>'
                 f'<div style="font-size:16px; margin-top:8px;">{detail}</div></div>'))

"""Jira reader and ticket-scoped Herdr supervisor. No network credentials are stored here."""
import fcntl
import json
import os
import re
import subprocess
import sys
import time
import uuid
from contextlib import contextmanager
from pathlib import Path

import agents

HERE = Path(__file__).resolve()
APP = HERE.parents[2]
RUNS = APP / "natural-selection-runs"
SITE = re.compile(r"(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}")
KEY = re.compile(r"[A-Z][A-Z0-9_]*-[0-9]+")
ACTIVE = {"Starting", "Routing", "Launching", "Planning", "Investigating", "Implementing", "Reviewing", "Awaiting input"}


def command(*args, cwd=None, timeout=60):
    proc = subprocess.run(args, text=True, capture_output=True, cwd=cwd, timeout=timeout)
    if proc.returncode:
        detail = agents.plain(proc.stderr or proc.stdout)[:340]
        if args[0] == "acli" and "unauthor" in detail.lower():
            raise RuntimeError("Jira needs a login. Run acli jira auth login, then refresh.")
        raise RuntimeError(detail or f"{args[0]} failed ({proc.returncode}).")
    return proc.stdout


def site_dir(site):
    # Runs and issue keys belong to one Jira tenant, even across account switches.
    if not SITE.fullmatch(site) or len(site) > 253:
        raise ValueError("Invalid Jira site. Refresh the board.")
    return RUNS / site


def active_site(expected=None):
    try:
        status = command("acli", "jira", "auth", "status")
    except (FileNotFoundError, RuntimeError) as exc:
        raise RuntimeError("Install acli and run acli jira auth login, then refresh.") from exc
    sites = re.findall(r"^[ \t]*Site:[ \t]*(?:https://)?([^/\s]+)/?[ \t]*$", status, re.M | re.I)
    if len(sites) != 1:
        raise RuntimeError("Select one Jira site with acli jira auth login, then refresh.")
    site = sites[0].lower()
    site_dir(site)
    if expected is not None and site != expected:
        raise RuntimeError("The active Jira site changed. Refresh before continuing.")
    return site


def search(all_issues=False, key=None):
    jql = "assignee = currentUser()"
    if key:
        if not KEY.fullmatch(key):
            raise ValueError("Invalid issue key.")
        jql += " AND key = " + key
    if not all_issues:
        jql += " AND statusCategory != Done"
    response = command("acli", "jira", "workitem", "search", "--jql", jql + " ORDER BY updated DESC",
                       "--fields", "key,summary,status,priority,issuetype", "--paginate", "--json", timeout=150)
    items = json.loads(response)
    issues = []
    for item in items:
        if not KEY.fullmatch(item["key"]):
            continue
        f = item["fields"]
        status = f["status"]
        category = status["statusCategory"]["key"]
        lane = ("done" if category == "done" else "todo" if category == "new" else
                "review" if re.search(r"review|\bqa\b|test|validat|verif|ready (for|to) (deploy|release)", status["name"], re.I)
                else "active")
        issues.append(dict(key=item["key"], title=f["summary"], status=status["name"], lane=lane,
                           priority=(f.get("priority") or {}).get("name", ""),
                           type=(f.get("issuetype") or {}).get("name", "Issue")))
    return issues


def description(node):
    if isinstance(node, str):
        return node
    if not isinstance(node, dict):
        return ""
    text = node.get("text", "")
    attrs = node.get("attrs", {})
    if node.get("type") in ("inlineCard", "blockCard", "mention"):
        text += attrs.get("url") or attrs.get("text") or ""
    for mark in node.get("marks", []):
        if mark.get("type") == "link":
            text += " (" + mark["attrs"]["href"] + ")"
    text += "".join(description(child) for child in node.get("content", []))
    return text + ("\n" if node.get("type") in ("paragraph", "hardBreak", "heading", "codeBlock", "listItem") else "")


def ticket(site, key):
    active_site(site)
    assigned = search(True, key)
    if len(assigned) != 1 or assigned[0]["key"] != key:
        raise ValueError(f"{key} is no longer assigned to you. Refresh the board.")
    data = json.loads(command("acli", "jira", "workitem", "view", key, "--fields",
                             "key,summary,description,status,issuelinks", "--json"))
    active_site(site)
    if data["key"] != key:
        raise ValueError("Jira returned a different ticket.")
    f = data["fields"]
    links = [l[way]["key"] for l in f.get("issuelinks") or [] for way in ("inwardIssue", "outwardIssue") if way in l]
    body = agents.plain(description(f.get("description")))
    if len(body) > 22000:
        body = body[:22000] + "\n[Description truncated. Flag missing context.]"
    return dict(assigned[0], url=f"https://{site}/browse/{key}", description=body, related=links[:30])


def repositories(root):
    if not root.is_absolute() or not root.is_dir() or root == Path.home() or root == Path("/"):
        raise ValueError("Choose a project folder or a folder of repositories.")
    candidates = [root] if (root / ".git").exists() else sorted(root.iterdir())
    found = {p.name: p for p in candidates if not p.is_symlink() and (p / ".git").exists()
             and re.fullmatch(r"[\w.][\w. +-]{0,119}", p.name)}
    if not found:
        raise ValueError("No Git repository found. Select a repository or its parent folder.")
    return found


def base_ref(repo, key):
    refs = command("git", "for-each-ref", "--format=%(refname)", "refs/heads",
                   "refs/remotes/origin", cwd=repo).splitlines()
    match = re.compile(r"(?<![A-Z0-9])" + re.escape(key) + r"(?![A-Z0-9])", re.I)
    for prefix in ("refs/heads/", "refs/remotes/origin/"):
        candidates = [ref for ref in refs if ref.startswith(prefix) and match.search(ref[len(prefix):])]
        if len(candidates) == 1:
            return candidates[0]
    for default in ("refs/remotes/origin/HEAD", "refs/remotes/origin/main",
                    "refs/remotes/origin/master", "refs/heads/main", "refs/heads/master"):
        if default in refs:
            return default
    return "HEAD"


def checkout(repo, directory, key):
    dest = directory / "worktrees" / repo.name
    dest.parent.mkdir(parents=True, exist_ok=True)
    branch = "natural-selection/" + directory.name.lower()
    ref = base_ref(repo, key)
    print("Starting from", ref, flush=True)
    command("git", "worktree", "add", "-b", branch, str(dest), ref, cwd=repo)
    return dest


def save(path, data):
    tmp = path.with_suffix(".tmp-" + uuid.uuid4().hex)
    tmp.write_text(json.dumps(data, ensure_ascii=False))
    tmp.replace(path)


@contextmanager
def lock(site, key, wait=False):
    root = site_dir(site)
    root.mkdir(mode=0o700, parents=True, exist_ok=True)
    with (root / (key + ".lock")).open("a") as handle:
        try:
            fcntl.flock(handle, fcntl.LOCK_EX if wait else fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise ValueError(f"{key} already has a running delegation.")
        yield


def current(path):
    state = json.loads(path.read_text())
    if state["stage"] == "Needs input" and "phases" not in state and len(state.get("detail", "")) == 350:
        # Older runs clipped the routing explanation in the middle of a sentence.
        state["detail"] = state["detail"].rsplit(". ", 1)[0].rstrip(".") + "."
    if state["stage"] in ACTIVE:
        if state.get("pid"):
            try:
                os.kill(state["pid"], 0)
            except ProcessLookupError:
                state.update(stage="Interrupted", detail="The supervisor exited. Inspect the ticket space before retrying.")
        elif time.time() - state["created"] > 90:
            state.update(stage="Interrupted", detail="The terminal did not start. Check its shell and retry.")
    return state


def statuses(site):
    return {p.stem: current(p) for p in site_dir(site).glob("*.json") if KEY.fullmatch(p.stem)}


def phases_for(value):
    phases = value.split(",")
    if not phases or any(item not in ("plan", "review", "work") for item in phases):
        raise ValueError("Select Plan, Review or Do work.")
    return [item for item in ("plan", "work", "review") if item in phases]


def start(site, key, folder, agent, model, effort, selected="plan,work,review", mode="limited"):
    if not KEY.fullmatch(key):
        raise ValueError("Invalid ticket.")
    phases = phases_for(selected)
    if mode not in agents.ACTION_MODES:
        raise ValueError("Choose Full auto, Limited or Manual for agent actions.")
    agents.resolve(agent, model, effort)
    if not Path(folder).is_absolute():
        raise ValueError("Choose an absolute project folder.")
    root = Path(folder).resolve()
    if not root.is_dir() or root in (Path.home(), Path("/")):
        raise ValueError("Choose a project folder.")
    path = site_dir(site) / (key + ".json")
    active_site(site)
    with lock(site, key):
        if path.exists() and current(path)["stage"] in ACTIVE:
            raise ValueError(f"{key} already has a running delegation.")
        name = key + "-" + uuid.uuid4().hex[:10]
        directory = site_dir(site) / name
        directory.mkdir(mode=0o700)
        save(directory / "request.json", dict(key=key, folder=str(root), profile=[agent, model, effort],
                                              phases=phases, mode=mode))
        state = dict(id=name, stage="Starting", detail="Checking Jira assignment…", created=time.time(),
                     folder=str(root), model=model, effort=effort, agent=agent, phases=phases, mode=mode)
        save(path, state)
        try:
            # The coordinator outlives the board overlay. Only interactive agents get visible tabs.
            command("hc", "run", "--bg", "--no-parent", "--no-notify", "--rm", "--json",
                    "--cwd", str(directory), "--", "/usr/bin/python3", "-B", str(HERE), "run", site, name, timeout=15)
        except Exception as exc:
            state.update(stage="Launch failed", detail=agents.plain(exc)[:350])
            save(path, state)
            raise
        return state


def wait_for_turn(session, update, stage, detail):
    """Only a reported turn can finish a step. A shell or initial idle is not completion."""
    deadline = time.monotonic() + 90
    worked = False
    last = None
    while True:
        info = json.loads(command("hc", "get", session["terminal"], "--json", timeout=15))
        labels = info.get("labels", {})
        if (info.get("state") != "live" or labels.get("herdr.space") != session["space"]
                or labels.get("herdr.tab") != session["tab"]):
            raise RuntimeError("The agent terminal closed or moved. Check the ticket space.")
        status = (info.get("status") or {}).get("state")
        if status == "error":
            raise RuntimeError("The agent reported an error. Open its tab for details.")
        if status == "done" or (status == "idle" and (worked or (info.get("turn") or 0) > 0)):
            return
        if status == "working":
            worked = True
        if status is None and (last or time.monotonic() > deadline):
            raise RuntimeError("No active agent reported. Open the tab to check sign-in, trust or CLI errors.")
        if not worked and status == "idle" and time.monotonic() > deadline:
            raise RuntimeError("The agent opened but did not start the task. Check its tab before retrying.")
        if last != status:
            if status == "blocked":
                update("Awaiting input", "Open the agent tab to answer its question or permission request.")
            elif status == "working":
                update(stage, detail)
            elif status == "idle":
                update("Launching", "Waiting for the agent to start the first turn…")
            last = status
        time.sleep(1)


def session(state, update, profile, folder, prompt, stage, detail, *, repo=None):
    model = profile[1]
    label = model.title() + " · " + (repo or stage)
    args = dict(folder=str(folder), focus=False, argv=agents.interactive(profile, repo is None, state["mode"]), task=prompt)
    if state.get("space"):
        action = "tab.new"
        args.update(space=state["space"], name=label)
    else:
        action = "space.new"
        args.update(machine="", name=state["key"] + " · " + Path(state["folder"]).name, tab=label)
    update("Launching", f"Opening {label}…")
    # Never send a second message into a booting terminal. Herdr handles the initial task.
    try:
        receipt = json.loads(command("herdr-app", "do", action, json.dumps(args, ensure_ascii=False), timeout=20))
    except subprocess.TimeoutExpired:
        raise RuntimeError("Herdr did not confirm the agent launch. Check the ticket space before retrying.") from None
    if action == "space.new":
        state["space"] = receipt["space"]
    state.update(tab=receipt["tab"], terminal=receipt["terminal"], activeAgent=profile[0], activeModel=model)
    if repo:
        state.setdefault("trees", []).append(dict(repo=repo, path=str(folder), tab=state["tab"]))
    update("Launching", f"Waiting for {model.title()} to report its first turn…")
    wait_for_turn(state, update, stage, detail)


def supervise(site, name):
    if not re.fullmatch(r"[A-Z][A-Z0-9_]*-[0-9]+-[a-f0-9]{10}", name):
        raise ValueError("Invalid run ID.")
    directory = site_dir(site) / name
    request = json.loads((directory / "request.json").read_text())
    key = request["key"]
    if not KEY.fullmatch(key) or key != name.rsplit("-", 1)[0]:
        raise ValueError("Invalid ticket in run request.")
    path = site_dir(site) / (key + ".json")
    # The launching process holds this lock until hc has accepted the supervisor.
    with lock(site, key, wait=True):
        state = current(path)
        if state["id"] != name or state["stage"] != "Starting":
            raise RuntimeError("This delegation is no longer pending.")
        state.update(pid=os.getpid(), key=key, mode=request.get("mode", "limited"))
        def update(stage, detail):
            message = agents.plain(detail)
            state.update(stage=stage, detail=message if len(message) <= 700 else message[:699] + "…")
            save(directory / "status.json", state)
            save(path, state)
            print(f"\n{key} · {stage}\n{agents.plain(detail)}", flush=True)
        try:
            update("Starting", "Checking Jira assignment and reading the ticket…")
            issue = ticket(site, key)
            profile = request["profile"]
            agent, model, effort = profile
            phases = request["phases"]
            root = Path(request["folder"])
            tasks, reason = [], None
            if "work" in phases:
                try:
                    repos = repositories(root)
                except ValueError as exc:
                    repos, reason = {}, str(exc)
                if agent != "auto" and len(repos) == 1:
                    tasks = [dict(repo=next(iter(repos)), model=model, effort=effort,
                                  task="Address the Jira issue if actionable. Flag uncertainty before editing.")]
                elif repos:
                    update("Routing", f"{model.title()} is finding the relevant project. The agent tab opens next.")
                    reason, tasks = agents.plan(profile, root, directory, issue, repos)
                    if not tasks:
                        reason = reason or "No safe repository change was identified."
            if not tasks:
                # Investigation and support tickets are real work even when there is no code edit.
                stage = "Investigating" if reason else "Planning" if "plan" in phases else "Reviewing"
                session(state, update, profile, root, agents.assignment(issue, phases, reason=reason),
                        stage, reason or "Read-only session · " + " and ".join(phases))
                update("Results ready", "Open the agent for the findings and follow-up. No code changes requested from this session.")
                return
            save(directory / "steps.json", tasks)
            trees, reports = {}, []
            for i, task in enumerate(tasks, 1):
                repo, worker = task["repo"], task["model"]
                choice = (agents.WORKERS[worker], worker, task["effort"]) if agent == "auto" else profile
                if repo not in trees:
                    trees[repo] = checkout(repos[repo], directory, key)
                steps = [p for p in phases if p != "review" or agent != "auto"]
                prompt = agents.assignment(issue, steps, task["task"], reports, mode=state["mode"])
                session(state, update, choice, trees[repo], prompt, "Implementing",
                        f"{i}/{len(tasks)} · {worker.title()} · {repo}\n{task['task']}", repo=repo)
                changes = command("git", "status", "--short", cwd=trees[repo])
                reports.append(dict(model=worker, folder=str(trees[repo]), step=task["task"],
                                    changes=changes[:3500]))
            if agent == "auto" and "review" in phases:
                session(state, update, profile, root, agents.assignment(issue, ["review"], context=reports),
                        "Reviewing", "Astra is reviewing the workers’ local changes.")
            update("Results ready", "The requested turns ended. Check the agent tabs for results, tests and blockers.")
        except (Exception, KeyboardInterrupt) as exc:
            update("Needs input", str(exc) or "Delegation interrupted.")
            raise


def main(argv):
    action, *args = argv
    if action == "list":
        site = active_site()
        issues = search(args == ["all"])
        active_site(site)
        return dict(issues=issues, profiles=agents.catalog(), site=site, runs=statuses(site))
    if action == "detail":
        return ticket(*args)
    if action == "status":
        return statuses(*args)
    if action == "start":
        return start(*args)
    if action == "run":
        supervise(*args)
        return None
    raise ValueError("Unknown board action.")


if __name__ == "__main__":
    os.umask(0o077)
    # GUI applications have a smaller PATH than the user's interactive shell.
    os.environ["PATH"] = os.pathsep.join([str(Path.home() / ".local/bin"), "/opt/homebrew/bin",
                                        "/usr/local/bin", "/usr/bin", "/bin", os.environ.get("PATH", "")])
    try:
        result = main(sys.argv[1:])
        if result is not None:
            print(json.dumps(result, ensure_ascii=False))
    except Exception as exc:
        print(agents.plain(exc), file=sys.stderr)
        sys.exit(1)

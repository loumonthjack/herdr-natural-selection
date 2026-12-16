"""No network or models. Test time Git repos, executable stubs and Herdr receipts."""
import contextlib
import io
import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import agents
import board

SITE = "storefront.example.org"

STUB = r'''#!/usr/bin/python3
import json, sys, os
from pathlib import Path
tool = Path(sys.argv[0]).name
args = sys.argv[1:]
here = Path(__file__).parent
if tool == 'acli':
    fields = dict(summary="Ticket $(ignored)", status={"name":"In Development","statusCategory":{"key":"indeterminate"}},
                  description={"type":"doc","content":[{"type":"paragraph","content":[{"text":"Make a local test change"}]}]})
    issue = dict(key="DEMO-123", fields=fields)
    if 'auth' in args:
        print("Site: https://storefront.example.org/")
    elif 'search' in args:
        assert 'assignee = currentUser()' in args[args.index('--jql')+1]
        print(json.dumps([] if (here/'stale').exists() else [issue]))
    else:
        print(json.dumps(issue))
elif tool == 'hc':
    if args[0] == 'run':
        assert '--bg' in args and '--rm' in args and args[-3:-1] == ['run','storefront.example.org']
        print(json.dumps({"address":"runner"}))
    else:
        assert args[0] == 'get'
        print(json.dumps(dict(labels={"herdr.space":"test-space","herdr.tab":"review-tab"},
                              status={"state":"idle"},turn=1,state="live")))
elif tool == 'herdr-app':
    payload = json.loads(args[2])
    assert not payload['focus']
    if args[:2] == ['do','tab.new']:
        assert payload['space'] == 'test-space'
    else:
        assert args[:2] == ['do','space.new'] and payload['machine'] == ""
    command = payload["argv"]
    assert all(v not in command for v in ['exec','--print','-p'])
    assert 'Ticket' not in str(command) and 'DEMO-123' in payload['task']
    assert "Make a local test change" in payload['task']
    with (here/"opened").open("a") as f:
        print(json.dumps(payload),file=f)
    if 'Do work: implement' in payload["task"]:
        assert Path(payload['folder'],'.git').is_file()
        Path(payload['folder'],Path(command[0]).name + '.txt').write_text('Local work')
    else:
        assert 'read-only' in command or 'plan' in command
    with (here/'calls').open('a') as f:
        print(json.dumps([Path(command[0]).name,*command[1:]]), file=f)
    print('{"space":"test-space","tab":"review-tab","terminal":"t99"}')
else:
    prompt = args[-1] if tool=='agy' else sys.stdin.read()
    assert 'DEMO-123' in prompt
    with (here/'calls').open('a') as f:
        print(json.dumps([tool] + (args[:args.index('--print')] if tool == 'agy' else args)), file=f)
    assert 'read-only engineering lead' in prompt, 'Only repository routing may run headless'
    answer = (here/'plan').read_text()
    if tool == 'codex':
        Path(args[args.index('--output-last-message')+1]).write_text(answer)
    else:
        print(answer)
'''


def fixture(base, live=False):
    folder = base / "Project space"
    repo = folder / "project"
    repo.mkdir(parents=True)
    for cmd in (["init","-q","-b","main"], ["-c","user.name=Test","-c","user.email=test@example.invalid",
                "-c","commit.gpgsign=false","-c","core.hooksPath=/dev/null","commit","-q","--allow-empty","-m","Fixture"]):
        subprocess.run(["/usr/bin/git",*cmd], cwd=repo, check=True)
    for name in ["acli","agy","codex","claude"] + ([] if live else ["herdr-app","hc"]):
        script = base / name
        script.write_text(STUB)
        script.chmod(0o700)
    steps = [dict(task="Implement the test", model=m, repo="project", effort="medium")
             for m in ["hydrogen","sol","sonnet"]]
    (base/"plan").write_text(json.dumps(dict(analysis="Three steps", tasks=steps)))
    return folder, repo


class BoardTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.folder, self.repo = fixture(self.root)
        for scope in (patch.object(board, "RUNS", self.root / "runs"),
                      patch.dict(os.environ, {"PATH": str(self.root)+":/usr/bin:/bin"}),
                      contextlib.redirect_stdout(io.StringIO())):
            scope.__enter__()
            self.addCleanup(scope.__exit__, None, None, None)

    def launch(self, *profile, steps="plan,review,work", mode="limited"):
        return board.start(SITE, "DEMO-123", str(self.folder), *(profile or ("auto","astra","high")),
                           selected=steps, mode=mode)["id"]

    def test_portable_site_and_folder(self):
        listing = board.main(["list", "open"])
        self.assertEqual(listing["site"], SITE)
        self.assertNotIn("folder", listing)
        self.assertEqual(board.main(["detail", SITE, "DEMO-123"])["url"],
                         "https://storefront.example.org/browse/DEMO-123")
        with self.assertRaisesRegex(ValueError, "project folder"):
            board.start(SITE, "DEMO-123", "", "auto", "astra", "high")

    def test_change_of_site(self):
        with self.assertRaisesRegex(RuntimeError, "site changed"):
            board.main(["detail", "other.example.org", "DEMO-123"])
        run = self.launch()
        self.assertEqual(board.main(["status", "other.example.org"]), {})
        with patch.object(board, "command", return_value="Site: other.example.org"):
            with self.assertRaisesRegex(RuntimeError, "site changed"):
                board.main(["run", SITE, run])
        self.assertFalse((self.root/"calls").exists())

    def test_site_validation(self):
        for site in ["../outside", "", "user@host.example", "example.org:8080", "example.org/path"]:
            with self.assertRaises(ValueError):
                board.statuses(site)
        with patch.object(board, "command", return_value="Site: one.example.org\nSite: two.example.org"):
            with self.assertRaisesRegex(RuntimeError, "one Jira site"):
                board.active_site()

    def test_action_modes(self):
        for mode, sandbox, approval, claude, gemini in [
                ("manual", "read-only", "on-request", "manual", "plan"),
                ("limited", "workspace-write", "on-request", "acceptEdits", "accept-edits"),
                ("full-auto", "workspace-write", "never", "auto", "auto")]:
            codex = agents.action_args("codex", mode, False)
            self.assertEqual(codex, agents.action_args("auto", mode, False))
            self.assertEqual(codex[:4], ["--sandbox", sandbox, "--ask-for-approval", approval])
            self.assertIn('approvals_reviewer="user"', codex)
            self.assertEqual(agents.action_args("claude", mode, False), ["--permission-mode", claude])
            self.assertEqual(agents.action_args("gemini", mode, False), ["--sandbox", "--mode", gemini])
            for agent in agents.PROFILES:
                args = agents.action_args(agent, mode, True)
                self.assertEqual(args, agents.action_args(agent, "manual", True))
                self.assertIn("read-only" if agent in ("auto","codex") else "plan", args)
        with self.assertRaises(ValueError):
            self.launch(mode="unsupported")
        self.assertFalse((self.root/"runs").exists())

    def test_manual_work_requests_approval(self):
        board.supervise(SITE, self.launch("claude", "sonnet", "high", steps="work", mode="manual"))
        payload = json.loads((self.root/"opened").read_text())
        self.assertEqual(payload["argv"][-2:], ["--permission-mode", "manual"])
        self.assertIn("obtain my approval", payload["task"])
        self.assertEqual(board.statuses(SITE)["DEMO-123"]["mode"], "manual")

    def test_auto_workers_inherit_mode_but_review_stays_readonly(self):
        run = self.launch(mode="full-auto")
        request = json.loads((self.root/"runs"/SITE/run/"request.json").read_text())
        self.assertEqual(request["mode"], "full-auto")
        board.supervise(SITE, run)
        workers = [json.loads(line)["argv"] for line in (self.root/"opened").read_text().splitlines()]
        self.assertEqual(workers[0][-4:], ["--sandbox","--mode","auto","--prompt-interactive"])
        self.assertIn("workspace-write", workers[1])
        self.assertIn("never", workers[1])
        self.assertEqual(workers[2][-2:], ["--permission-mode", "auto"])
        self.assertIn("read-only", workers[3])
        self.assertNotIn("workspace-write", workers[3])
        self.assertEqual(board.statuses(SITE)["DEMO-123"]["mode"], "full-auto")

    def test_orchestration(self):
        run = self.launch()
        with self.assertRaisesRegex(ValueError, "running"):
            self.launch()
        board.supervise(SITE, run)
        self.assertEqual(board.statuses(SITE)["DEMO-123"]["stage"], "Results ready")
        self.assertEqual(board.statuses(SITE)["DEMO-123"]["trees"][0]["tab"], "review-tab")
        calls = [json.loads(line) for line in (self.root/"calls").read_text().splitlines()]
        self.assertEqual([c[0] for c in calls], ["codex","agy","codex","claude","codex"])
        for call, model in zip(calls, ["gpt-6.3-astra","gemini-4-hydrogen-medium","gpt-6.2-sol","sonnet","gpt-6.3-astra"]):
            self.assertIn(model, call)
        self.assertIn('model_reasoning_effort="high"', calls[0])
        self.assertEqual(len(list((self.root/"runs"/SITE/run/"worktrees"/"project").glob("*.txt"))), 3)
        self.assertFalse(list(self.repo.glob("*.txt")))
        with self.assertRaisesRegex(RuntimeError, "no longer pending"):
            board.supervise(SITE, run)

    def test_all_direct_models(self):
        for agent, model in [("codex","sol"),("claude","sonnet"),("gemini","hydrogen")]:
            board.supervise(SITE, self.launch(agent, model, "low"))
        calls = (self.root/"calls").read_text().splitlines()
        self.assertEqual(len(calls), 3)
        self.assertTrue(all("low" in call for call in calls))

    def test_reassignment(self):
        (self.root/"stale").touch()
        with self.assertRaisesRegex(ValueError,"no longer assigned"):
            board.supervise(SITE, self.launch())
        self.assertFalse((self.root/"calls").exists())
        self.assertEqual(board.statuses(SITE)["DEMO-123"]["stage"], "Needs input")

    def test_untrusted_plans(self):
        for k, v in [("repo","../outside"),("model","arbitrary"),("effort","bad")]:
            task = dict(task="Test", repo="project", model="sol", effort="medium")
            task[k] = v
            (self.root/"plan").write_text(json.dumps(dict(analysis="Plan", tasks=[task])))
            with self.assertRaisesRegex(RuntimeError,"Invalid plan"):
                board.supervise(SITE, self.launch())
        self.assertFalse(list((self.root/"runs").glob("*/*/worktrees")))

    def test_no_implementation(self):
        (self.root/"plan").write_text(json.dumps(dict(analysis="Ask for context", tasks=[])))
        board.supervise(SITE, self.launch())
        self.assertEqual(board.statuses(SITE)["DEMO-123"]["stage"], "Results ready")
        opened = json.loads((self.root/"opened").read_text())
        self.assertIn("Ask for context", opened["task"])
        self.assertIn("read-only", opened["argv"])
        self.assertIn("handoff", opened["task"])
        self.assertFalse(list((self.root/"runs").glob("*/*/worktrees")))

    def test_branch_selection(self):
        for name in ["DEMO-1234-other","fix/DEMO-123-ticket"]:
            board.command("git","branch",name,cwd=self.repo)
        self.assertEqual(board.base_ref(self.repo,"DEMO-123"),"refs/heads/fix/DEMO-123-ticket")
        self.assertEqual(board.base_ref(self.repo,"DEMO-1"),"refs/heads/main")

    def test_read_only_combinations(self):
        for steps in ("plan","review","plan,review"):
            board.supervise(SITE, self.launch(steps=steps))
            payload = json.loads((self.root/"opened").read_text().splitlines()[-1])
            self.assertEqual("Plan:" in payload["task"], "plan" in steps)
            self.assertEqual("Review:" in payload["task"], "review" in steps)
            self.assertNotIn("Do work:", payload["task"])
            self.assertIn("read-only", payload["argv"])
        self.assertFalse(list((self.root/"runs").glob("*/*/worktrees")))
        self.assertEqual(len((self.root/"calls").read_text().splitlines()),3)

    def test_work_only_does_not_request_a_plan_or_review(self):
        board.supervise(SITE, self.launch("codex","astra","high",steps="work"))
        payload = json.loads((self.root/"opened").read_text())
        self.assertIn("workspace-write",payload["argv"])
        self.assertIn("Do work: implement",payload["task"])
        self.assertNotIn("Plan:",payload["task"])
        self.assertNotIn("Review:",payload["task"])

    def test_auto_work_without_review(self):
        board.supervise(SITE, self.launch(steps="work"))
        opened = [json.loads(x) for x in (self.root/"opened").read_text().splitlines()]
        self.assertEqual(len(opened),3)
        self.assertIn("--prompt-interactive",opened[0]["argv"])
        self.assertIn("earlier_steps",opened[-1]["task"])
        self.assertIn("agy.txt",opened[-1]["task"])

    def test_rejected_steps(self):
        for steps in ("", "unknown", "work,publish"):
            with self.assertRaises(ValueError):
                self.launch(steps=steps)
        self.assertFalse((self.root/"runs").exists())

    @patch.object(board.time, "sleep", lambda seconds: None)
    def test_real_turn_required(self):
        session = dict(space="s",tab="tab",terminal="t")
        def event(status,turn=0):
            return json.dumps(dict(labels={"herdr.space":"s","herdr.tab":"tab"},
                                   status={"state":status} if status else None,turn=turn,state="live"))
        stages = []
        with patch.object(board, "command", side_effect=[event(None),event("idle"),event("working"),
                          event("blocked"),event("working"),event("idle",1)]):
            board.wait_for_turn(session,lambda stage,detail: stages.append(stage),"Reviewing","review")
        self.assertEqual(stages,["Launching","Reviewing","Awaiting input","Reviewing"])
        with patch.object(board, "command", side_effect=[event("working"),event(None)]):
            with self.assertRaisesRegex(RuntimeError,"No active agent"):
                board.wait_for_turn(session,lambda *a: None,"Planning","test")
        for status in (None, "idle"):
            with patch.object(board, "command", return_value=event(status)), \
                 patch.object(board.time, "monotonic", side_effect=[0,91]):
                with self.assertRaisesRegex(RuntimeError,"No active agent|did not start"):
                    board.wait_for_turn(session,lambda *a: None,"Planning","test")

    def test_worker_failure_stops_handoff(self):
        run = self.launch()
        with patch.object(board, "wait_for_turn", side_effect=RuntimeError("Check agent sign-in")):
            with self.assertRaisesRegex(RuntimeError,"sign-in"):
                board.supervise(SITE, run)
        job = board.statuses(SITE)["DEMO-123"]
        self.assertEqual(job["stage"], "Needs input")
        self.assertEqual(job["activeAgent"], "gemini")
        self.assertEqual(job["activeModel"], "hydrogen")
        self.assertEqual(job["terminal"], "t99")
        self.assertEqual(len((self.root/"opened").read_text().splitlines()),1)

    def test_direct_support_ticket_stays_interactive(self):
        (self.folder/"other"/".git").mkdir(parents=True)
        (self.root/"plan").write_text(json.dumps(dict(analysis="Live configuration required",tasks=[])))
        board.supervise(SITE, self.launch("codex","astra","high"))
        payload=json.loads((self.root/"opened").read_text())
        self.assertIn("Live configuration required",payload["task"])
        self.assertIn("read-only",payload["argv"])
        self.assertNotIn("exec",payload["argv"])
        self.assertEqual(payload["folder"],str(self.folder.resolve()))
        self.assertFalse(list((self.root/"runs").glob("*/*/worktrees")))

    def test_validation(self):
        for args in [("auto","sol","high"),("claude","sonnet","bad")]:
            with self.assertRaises(ValueError):
                self.launch(*args)
        with self.assertRaises(ValueError):
            board.start(SITE, "../../invalid", str(self.folder),"auto","astra","high")


if __name__ == "__main__":
    unittest.main()

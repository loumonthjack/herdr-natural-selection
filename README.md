# Natural Selection for Herdr

**Try competing fixes. Keep the one that passes. Carry the regression test forward.**

Natural Selection is a [Herdr Desktop](https://herdr.dev/) layout for working with coding agents. Tabs orbit an atom, the sidebar shows which agents need you, and a Jira board can turn a ticket into a plan, a worktree and a review.

[Install](#install) · [Jira and agents](#jira-and-agents) · [Field guide](layouts/natural-selection.md) · [Gallery recipe](RECIPE.md) · [Film in 720p](demo/Natural-Selection-720p.mp4)

![Natural Selection in Herdr with three agents in Population, a painted egg above the orbit, four tabs and checkout tests](preview.png)

*LUNA-17 in Herdr Desktop. Local scripts simulate the three agents’ activity. The terminal shows real SQLite test results from the sample checkout.*

## Take the tour

Open [demo/index.html](demo/index.html) locally in a browser. The 88-second film follows three agents through a checkout bug. Disabling a button stops double-clicks. A lost network reply reveals a second way to create two orders. See which fix survives both tests.

Switch the gallery between light and dark, inspect the agent controls, then **Hatch the egg**. The interactive tour works offline with fictional tickets. It never connects to Jira or starts an agent.

| Light appearance | Delegation |
| --- | --- |
| [![Light appearance](demo/screenshots/02-habitat-light.png)](demo/screenshots/02-habitat-light.png) | [![Jira tickets and the delegation panel](demo/screenshots/05-jira-board.png)](demo/screenshots/05-jira-board.png) |

## Install

Built against Herdr Desktop 0.1.21 on macOS. Open Herdr once so it creates the app home and its command-line tools. Review the [recipe](RECIPE.md) and code before installing. From the repository root, run

```sh
python3 install.py --dry-run
python3 install.py
herdr-app do layout.switch --name natural-selection
```

The installer uses the Python standard library and runs `herdr-app check` on all six mods. It adds the layout, artwork, themes and mods to `~/.config/herdr-app`. It honors `HERDR_APP_HOME` and accepts `--home PATH`. It stops if a target exists. It leaves other layouts, settings and keyboard shortcuts alone. The last command activates the layout in the running window.

**Already installed?** Switch layouts with **Ctrl Shift L**. For an update, back up your edits and review changes to the paths printed by the dry run. To uninstall, switch to another layout and remove only those installed paths. Keep any working trees until you have saved your changes.

## First five clicks

1. Click a numbered **Variant** to switch tabs, or the atom to find any tab or **Habitat**.
2. Open **Field guide** for the terms. Use **Settings → Look** to turn off the custom vocabulary, adjust artwork or change pane gaps.
3. Open **Genome** to browse files and **Mutations** to review a Git diff.
4. Click **Isolate** for more terminal space. **Restore** brings the panels back.
5. Click the painted **egg** above the orbit to hatch Luna. Click the DNA strand to land or wake her. Right-click the strand to reset, or search for **Luna** in the command palette.

## Jira and agents

Jira is optional. The native board uses macOS tools including `/usr/bin/python3` and `/usr/bin/open`. For tickets, install the Atlassian CLI and run `acli jira auth login`. Check the active site with `acli jira auth status`. The board reads the site from that login and keeps folder choices, tasks and run history separate by site.

Open **Jira board**, select a ticket and use **Ecosystem → Add folder…** to choose a local Git repository or a parent folder of repositories. Choose **Plan** alone for a read-only first pass. Review the brief, agent, model, effort, selected tasks and permission mode before clicking **Delegate**.

| Choice | What happens |
| --- | --- |
| Auto · Orchestrator | With **Do work** enabled, Codex Astra at High effort can route up to three ordered steps to installed Hydrogen, Sol or Sonnet workers. If requested, Astra reviews afterward. |
| Direct | Choose Codex, Gemini via Antigravity, or Claude Code. The selected agent handles the checked tasks. |
| Agent actions | **Limited** is the default. **Manual** asks first or starts in plan mode. **Full auto** uses the provider’s automation settings. Each provider enforces its own permissions. |

For delegation, install Git, Herdr Core (`hc`), and sign in to the CLIs you intend to use (`codex`, `agy`, `claude`). Auto requires Codex. Available choices reflect installed executables. Model access, flags and quotas depend on the account and CLI version. The [agent catalog](mods/natural-board/agents.py) contains the model IDs.

**Data and permissions.** The sidebar checks Git status and watches project folders. Opening the board reads assigned tickets through your local Jira login. Delegating shares ticket details and relevant project context with the selected providers and may incur charges. Agents can run tools and modify files subject to their permissions. The board makes no Jira writes. Ticket state, logs and worktrees stay under `natural-selection-runs/<jira-site>/` in the Herdr app home. Keep those files private.

## Verify a checkout

The following tests use temporary repositories, simulated providers and local SQLite. They require Python 3, Git and Node.js. They never delegate real tickets.

```sh
python3 -B -m unittest discover -s mods/natural-board/tests
node mods/natural-board/tests/choices.cjs
node mods/natural-actions/tests/actions.cjs
node mods/natural-selection/tests/luna.cjs
python3 -B demo/source/checkout.py
```

Read the [film notes](demo/README.md) for the source and rebuild instructions, and [credits](NOTICES.md) for upstream materials.

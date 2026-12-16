# Natural Selection

## What the next version inherits

Two moths land on the same tree. A bird spots one.

The pale moth stands out. The other, its wings flecked with charcoal, almost disappears against the bark.

Look closely enough at the difference between those wings and you’ll find the two symbols in this workspace. **Atoms** bond together to form the building blocks of **DNA**. Along its double helix, the order of four chemical bases carries information from one generation to the next. A small change in that order can alter the pattern on a moth’s wings.

In a forest of dark trees, better camouflage can help more speckled moths survive and leave offspring. As their offspring inherit the pattern, it can become more common over generations. That’s **natural selection**.

Put those same moths on the pale bark of a birch, and the story can go the other way.

In this workspace, your tabs orbit a single atom. Each gives you room to try a different approach. The helix is a reminder of what one attempt can pass on to the next.

Imagine three tabs open on the same bug. In the first, you reproduce it. In the second, you find a simple fix. In the third, you try a more ambitious rewrite and uncover an edge case. You ship the simple fix and turn that edge case into a permanent test.

**Even the fix you never shipped has a descendant.**

## Field guide

The tree in the moth story is part of a **habitat**. For a fix, the habitat is the project where it has to work. Each approach you try is a **variant**. Your tests help you decide which changes the next version inherits.

| Natural Selection | Herdr | What it means here |
| --- | --- | --- |
| Ecosystem | Workspace | A local repository or a folder of related repositories where a ticket can be tackled. |
| Habitat | Space | The home for a project and its tabs. |
| Variant | Tab | One approach to a task, numbered around the atom and in the dock. |
| Population | Agents | All the agents across your spaces. |
| Adapting | Working | An agent is busy. |
| Dormant | Idle | An agent is waiting for work. |
| Genome | Files | The project files you start from. |
| Mutations | Changes | Edits you can review in the Git diff. |
| Isolate | Focus | Hide the side panels. Choose **Restore** to bring them back. |

Variants are ordinary tabs. They can share the same files. Isolate only changes what you see.

Open **Field guide** from the toolbar for a quick reminder. To use Herdr’s standard labels, turn off **Natural Selection terms** in **Settings → Look**.

### Hatch Luna

With **Sidebar artwork** and **Tab orbit** enabled, expand the sidebar and look above the orbit on the right. Click the painted egg to hatch Luna. Click Luna or the DNA strand to let her land, then again to wake her. Right-click the strand to reset. You can also search for **Luna** in the command palette.

## Agent actions

Press **⌘⇧P** and search for **Agent actions**. Choose a mode directly or open the picker and use ↑, ↓ and Return. The same picker is available from the mode button on the toolbar, the **+** menu and the Jira board.

| Mode | How new sessions handle changes | Command in Natural Selection |
| --- | --- | --- |
| **Full auto** | Codex works within its workspace sandbox and declines commands requiring extra access. Claude and Antigravity use their native Auto modes. Provider restrictions still apply. | `herdr-app do natural-tabs.actions-full-auto` |
| **Limited** (default) | Allow routine workspace edits. Codex can ask for additional permissions. Claude and Antigravity use their accept-edits modes. | `herdr-app do natural-tabs.actions-limited` |
| **Manual** | Codex starts read-only and can request permission. Claude uses Manual. Antigravity starts in Plan mode so you can review the proposal before allowing edits. | `herdr-app do natural-tabs.actions-manual` |

The selection persists across restarts. It applies to new Codex, Claude and Antigravity (Gemini) sessions launched from Natural Selection’s **+** menu or Jira board. Existing sessions, commands you type into a shell and other agent programs keep their own settings.

On Jira, **Auto · Orchestrator** decides who does the work. **Agent actions** controls permissions. **Delegate** saves the current mode for the whole run, including later workers. Routing and separate review sessions stay read-only in every mode. Turning **Do work** off keeps the entire request read-only. Changing modes never starts a ticket or answers a waiting approval prompt.

## From ticket to worktree

Open **Jira board** in the toolbar. **Open** shows unfinished work assigned to you on the Jira site selected by your local Atlassian CLI. **All** includes completed work. The lanes group Jira statuses, and each card shows the actual status. Search by key or title, open a ticket with its key, or choose **Read brief** to see its description here. The board refreshes every five minutes while open.

1. Select a card. Under **Ecosystem**, choose **Add folder…** to select a Git repository or a folder containing repositories. New tickets start without a folder. Each ticket remembers its selection. When tickets use different Ecosystems, filter them at the top of the board.
2. Leave **Auto** selected or choose an agent, model and effort. The dropdown on a card is a shortcut to the agent list. The controls in **Delegation** apply only to the selected ticket.
3. Pick one or more tasks under the card or in **Delegation**. All three start checked. Both places show the same choices and remember them for this ticket.
4. Click **Delegate**. The board checks that the ticket is still yours, then shares its key, URL, summary, description and related issue keys with the selected agent. Changing a setting alone never starts a run.

| Task | What the agent does |
| --- | --- |
| **Plan** | Explain the scope, approach, risks and checks before continuing. For a plan you can approve first, select only this task. |
| **Review** | Check the work against the ticket and flag risks or missing tests. With **Do work** selected, review follows implementation. Otherwise the agent reviews existing work or a proposed procedure. |
| **Do work** | Implement and test local changes in an isolated Git worktree. If the ticket requires a live operation or has no clear local target, the agent investigates in read-only mode and explains the next steps. |

With **Do work** off, the selected agent opens directly in read-only mode. No worktree is created.

**Auto** defaults to Codex GPT-6.3 Astra at High effort. For implementation, Astra first chooses projects and assigns up to three steps to Gemini 4 Hydrogen, GPT-6.2 Sol or Claude Sonnet. Each worker opens in its own tab and receives the earlier assignments and local change summaries. When **Review** is checked, Astra opens a separate review tab after the workers finish.

**Direct** uses your chosen agent for all selected tasks. For implementation across a folder of repositories, the agent first identifies one target. Choosing a single repository skips this lookup.

During **Routing**, the agent is choosing a project in the background. The first interactive agent opens the ticket’s Habitat. **Open agent** takes you to the current tab, where you can follow progress, respond to **Awaiting input** or ask a follow-up. **Needs input** gives details if a launch or run failed. **Results ready** means the requested turns ended. Read the responses and check the diff and tests before shipping.

Steps on the same repository share one worktree for the run. A unique matching ticket branch takes precedence, followed by the locally available default branch or HEAD. No fetch runs automatically. Your uncommitted edits stay in the original checkout. **Delegate again** starts a fresh run and leaves earlier tabs and worktrees intact.

The board only reads Jira. Agents are instructed to leave changes uncommitted and avoid external actions. The board uses your signed-in `acli`, `codex`, `agy` and `claude` tools. Delegation sends ticket and relevant code context to the chosen providers and can consume their quotas. Run status, routing logs and worktrees live under `natural-selection-runs/<jira-site>/` in your Herdr app home. Each run has a separate folder. Keep it private.

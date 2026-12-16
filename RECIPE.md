# Natural Selection

A project is a Habitat. Each tab is a Variant, a place to try an approach to the same problem. Pick one around the atom, follow the agents in the Population list and review their changes in Mutations. The DNA strand represents what the next release inherits. A test from a discarded approach can outlive the fix that inspired it.

![Natural Selection with the checkout tests open and three agents in Population](preview.png)

*The preview shows a fictional ticket in Herdr Desktop. Local scripts simulate the activity of Hydrogen, Sol and Sonnet. The checkout tests run locally.*

## What you see

- **Sidebar.** A 268 px column starts with a 50 px title strip. Below it, the 230 px artwork holds a centered title, a 260 × 168 px orbit and a 120 × 24 px double helix. The atom is 64 px wide. Numbered satellites carry program icons. Two equally weighted lists below the artwork show Habitats and Population, each at least 90 px tall. A 52 px footer holds machine and settings controls.
- **Work area.** A 50 px toolbar shows the current Habitat, Variant count, branch, agent mode, Jira board, Field guide, pane tools and Isolate. The active tab fills the available space. Pane headers are 36 px tall. A faint atom and helix sit behind the terminal when Terminal artwork is enabled. The optional right panel is 320 px wide and can resize from 280 to 900 px.
- **Dock.** A 52 px bottom strip shows 35 px tabs, a plus menu, Genome and Mutations. Labels shorten to icons when space runs out. Toolbar labels use about 12.5 px, the orbit title 15 or 17 px. Use Herdr’s configured UI and monospace fonts.
- **Palette.** Dark chrome is #101620, the terminal #1b222d, text #dfe8f3 and mint accent #75ead4. Light chrome is #eaf1f6, the terminal #fcfdff, text #172b3c and teal accent #006a65. Choose the matching atom, tracks and helix for each appearance.

## How it behaves

- Click the atom to open the picker. Click a numbered satellite or a dock tab to select it. Hover for the name and status. Page arrows wrap. Selection returns the orbit to the group holding that tab. Double-click a dock tab to rename, drag to reorder, right-click for its menu and use the close control to end it.
- Hovering a control reveals its label and accent. Drag the boundary between Habitats and Population to resize. The sidebar button folds to a rail or hides the column, according to Look settings. Pin agents, expand their helpers and click an agent to focus it. A helper that needs attention appears even in a folded group.
- **Working** spins blue (#82c6ff dark, #195ea3 light). **Blocked** shows an amber Needs you badge or exclamation (#ffca85, #904508). **Done** is a solid green dot (#a7db8b, #246636). **Idle** is a hollow purple dot (#c5b2ef, #6b4995). The toolbar calls working and idle Adapting and Dormant when custom terms are on.
- Genome and Mutations share one side panel. Selecting the visible panel again closes it. Remember the selection per Habitat. Isolate hides the side panels. Restore remembers the prior view and only restores a project panel in its original Habitat.
- A painted egg bobs at the upper right of the orbit. Click it or the DNA strand to split the shell and send Luna flying. Click Luna or the strand to let her land in a different corner, then click again to wake her. Right-click the strand to reset. Both actions are also available under **Luna** in the command palette. The pixel portrait is part of the demo terminal.
- The plus menu launches terminals or installed agents. Number keys choose launchers. The Agent actions picker supports arrows and Return. Full auto, Limited and Manual apply to future supported launches. The Field guide opens Look settings. Leave the user’s keys intact, including their palette and layout-switch bindings.
- The Jira board shows open assignments in To do, In progress and In review. All adds Done. Search by title or key. Select a card for its brief and settings. The agent, model, effort, folder and Plan, Review and Do work choices follow each ticket. A narrow window switches between the cards and the inspector.
- Delegation requires a folder, a compatible executable and a selected task. Without Do work, open a read-only session. With Do work, route to one project for direct work or at most three sequential steps for Auto. Reuse a worktree for steps on the same project. A separate Auto review reads the changes. Show progress, input requests and the active tab. Results ready means the turns finished. The user still reviews the diff and tests.

## Built from

Start with a personal copy of Herdr’s main layout. Keep the IDs used by the toolbar and dock. Place the JSON and both layout SVGs under `layouts/`, paired themes under `themes/` and all six mod directories under `mods/`. Each mod uses a GPUI view in `main.js` and a `mod.json` manifest. The browser demo is independent of the native UI.

```text
root (row)
  sidebar (column)
    sidebar-top                 natural-side, part=top
    natural-mark                natural-selection
    sidebar-lists (column)      spaces and agents, natural-side with matching part
    sidebar-footer              natural-side, part=foot
  work (column)
    work-tools                  natural-tabs, toolbar=true
    work-body (row)
      sheet-left-margin         8 px, normally hidden
      sheet (row)
        main                    active tab, sheet-pane headers
        panel                   initially hidden
          panel-body (stack)    files and changes, bare=true
      sheet-right-margin        8 px
    tabs                        natural-tabs
```

- **natural-selection** reads `spaces()`, `panes()`, `settings()`, `layoutOptions()` and `theme()`. Place satellites on an ellipse centered at (130, 84) with radii 100 and 58. Use `tab.select` and `mod.open` for the built-in picker. Keep the atom and tab buttons above the animation.
- **Luna.** Fit `egg-crown.svg` and `egg-base.svg` into one 28 × 42 px frame. Separate the halves along the gold zigzag and fade them out. Keep `luna.svg` at the seam for 450 ms before expanding its flight area. Native loops control horizontal and vertical motion (7800 and 3900 ms) and wing width (315 ms). Handle `natural-selection.luna` and `natural-selection.reset-egg` through `nextCommand()` with the same handlers as the pointer controls.
- **natural-side** adapts sheet-side. Use the part props above and a menu prop for context popups. Read machine, space, tab, agent and terminal state. Publish keyboard order with `setAgentOrder`. Use `pane.focus`, `terminal.peek`, `terminal.pin`, space commands, `watchFolder`, `hc` and Git to track projects, branches and helpers.
- **natural-tabs** adapts sheet-tabs. The toolbar listens with `nextCommand()` for the three mode commands. The dock owns scrolling, panel choices and hidden-tab popup lists. Use `layout.show`, `layout.hide`, `layout.resize`, `layout.select`, `pane.split`, `pane.zoom` and tab commands. Keep scroll position and panel state across renders.
- **natural-actions** opens a 474 × 376 dialog or a 250 × 512 popup with `launcher: true`. Use `knownAgents()`, `tab.new`, `space.new` and the shipped worktree dialog. Share `natural.actions` through `shared()` and `setShared()`. Limited is the fallback. Keep custom launcher arguments intact.
- **natural-guide** opens a 470 × 452 comparison table with the current helix and calls `app.settings` for Look.
- **natural-board** opens a dialog at 94% of window width and 89% of height. Its menu prop draws a popup using the pressed control’s bounds. Use `pickFolder()` and store preferences by site and key. Call `board.py` through `exec` with an argument list. Refresh assignments every five minutes while open and poll active runs every four seconds. Use `/usr/bin/open` for ticket links.
- **Board helper.** Read the active site and assignments with `acli`. Check the assignee again before making a prompt. Use `hc run` for the supervisor, Git for branch selection and worktrees, and `herdr-app do space.new` or `tab.new` to open interactive agents. Send the task at launch. Check terminal labels and turn status with `hc get`. The adapters invoke `codex`, `agy` or `claude`. Keep run state in the app home, under `natural-selection-runs/<jira-site>/`.
- **Shipped dependencies.** Reuse Herdr’s files, changes, sheet-pane, picker, agents, menu, machine-add and worktree mods, program icons and workspace-chrome assets. Preserve the platform window controls and macOS traffic lights at (13, 18).

## Watch out

- Hide the native title bar, mark the top strips as window drag regions and stop propagation on controls. Divide measured sizes by zoom once. Popup origins use window pixels. Popup dimensions use unzoomed units. Flip menus above the chosen field if necessary.
- Show at most eight tabs per orbit. Below 208 px use a vertical group of four. Turning Tab orbit off leaves a compact 76 px strip. Disabling Sidebar artwork hides that block. Pane gaps offer off, 4, 8 or 12 px. Terminal artwork uses the watermark with opacity 0.7 on the terminal surface.
- Keep `checking()` free of launches and polling. Native checks cannot exercise delayed menus or later network states. Attach checkbox tooltips to the surrounding row.
- The optional Jira workflow assumes macOS, Python 3 with `fcntl`, Git, Herdr Core, an authenticated Atlassian CLI reporting one site and compatible agent CLIs. A listed binary does not guarantee model access. Stop if the active site changes. Never store credentials in the layout. Ticket data, code and routing context can reach the selected providers.
- Detect a real agent turn before advancing. An empty tab or an initial idle signal is insufficient. A failed worker stops the handoff. Read-only review must stay read-only in every action mode. A missing target calls for investigation. A fresh run preserves earlier worktrees and does not fetch, commit or push automatically.

## Done when

1. Check all six mods and switch to Natural Selection. Confirm there are no load errors and that the previous layout and keyboard bindings still work.
2. Test both appearances and the compact sidebar. Open nine tabs and select one on the second orbit page. Test the picker, dock, focus restoration and Field guide. Hatch, land, wake and reset Luna with the pointer and the palette. Confirm that the tab buttons still work.
3. Test mode selection by keyboard and the plus menu. Confirm new sessions receive the chosen policy and existing sessions keep theirs.
4. Run the offline tests in the README. Confirm that switching Jira sites keeps same-key tickets separate, an invalid plan cannot start workers and a failed worker stops review.
5. With a sample ticket, verify that the board starts without a project folder, that dropdowns open beside the chosen field and that card and inspector checkboxes agree. Test Plan alone before authorizing any edits.
6. Open the demo locally and hatch the egg. The full viewer must still show all 14 native captures.

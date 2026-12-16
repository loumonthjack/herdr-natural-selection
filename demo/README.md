# Natural Selection for Herdr

[Watch in 1080p](Natural-Selection.mp4) · [Share in 720p](Natural-Selection-720p.mp4) · [Cover](Cover.jpg) · [English descriptions](source/story.srt)

**What survives the test?** Dark wings help a moth hide on dark bark. In Herdr, agents try different fixes for a checkout bug. The tests show which fix to keep. The next release inherits the working change and the test that protects it.

The 88-second film uses an original score and on-screen text. The optional English subtitle track describes the action.

| Time | Chapter | Watch for |
| --- | --- | --- |
| 0:00 | The forest | A bird passes over two moths on one tree. |
| 0:10 | From moths to code | Wing patterns, camouflage and inheritance map to candidate fixes, tests and the next release. |
| 0:23 | Jira board | Choose an agent, model and effort or let Astra coordinate. Set permissions, select tasks and delegate in an isolated worktree. |
| 0:46 | Testing the fixes | Follow Hydrogen, Sol and Sonnet through the numbered tabs. A lost reply exposes a bug the double-click test missed. |
| 1:08.5 | Review | Compare order counts and open Mutations to see the unique key and its regression test. |

## What ran locally

LUNA-17 is fictional. The animation uses a Herdr demo board capture and enlarged reconstructions of controls. The agent sessions are illustrated. Rendering the film does not connect to Jira, run coding agents or change Herdr settings.

The dark and light Habitat screenshots, Mutations and Isolate were captured in Herdr with local scripts reporting simulated agent activity. The test output comes from a local checkout project.

The counts come from an in-memory SQLite simulation. The original checkout creates two orders in both scenarios. Locking the button prevents the second click, but an automatic retry still creates a duplicate. Adding a unique key lets the retry retrieve the original order.

## Rebuild

On macOS with Command Line Tools, Python 3 and FFmpeg with libx264, run these commands from this directory.

```sh
python3 -B source/checkout.py
bash source/export.sh
```

The first command checks the six counts and updates `source/results.h`. The export repeats the checks, builds the animation and score, and writes both MP4s and the cover inside `source/`. The distributed videos above stay intact. For a single frame, run `cd source && sh build && ./film 16` to produce `scene-16.png`.

## Update the web demo

The player requests the 720p film when you press Play. **Open 1080p** opens the full-resolution version. The gallery uses WebP previews and **Open PNG** links to the original captures.

Edit `demo/index.html` for both the offline demo and GitHub Pages. After changing it, the cover or the screenshots, run the following from the repository root with Node.js 22 or later.

```sh
npm install --no-save --package-lock=false --ignore-scripts sharp@0.34.5
node demo/source/build-web.mjs
```

Commit the generated root `index.html` and `demo/web/` together with the source changes. The two pages use different relative paths so both work without a redirect. The WebP crops assume 2960 × 1820 screenshots. Check the gallery and Luna’s position if you change the capture geometry.

## Easter egg for the Herdr Skin Challenge

Open the [demo](index.html) and select **Hatch the egg** beside the film. The painted shell splits open and Luna flies around the atom. In the [orbit close-up](index.html#easter-egg), select the DNA strand to let her land. Select **Reset** to hatch the egg again. **Open pixel-art reveal** shows the full Herdr window. Keyboard users can Tab to each button and press Enter.

In Herdr, use the Natural Selection layout with **Sidebar artwork** and **Tab orbit** enabled in Settings → Look. Expand the sidebar to its usual width. Click the painted egg or the DNA strand to hatch Luna. Click the moth or the strand to let her land, then click again to wake her. Right-click the strand to reset. Both controls are also in the command palette under **Luna**.

[Clue](screenshots/12-easter-egg-clue.png) · [Flight](screenshots/13-easter-egg-flight.png) · [Landing](screenshots/14-easter-egg-landing.png)

These are full-window Herdr captures. The demo terminal prints [field notes and pixel art](source/luna/luna.py). The painted egg in the Habitat, Mutations and Clue screenshots is part of the native skin. The interactive page animates the [shell](source/luna/egg.svg) and moth over a separate frame of the same window. The gallery’s Open PNG links always show the native screenshots. Reduced motion keeps all three views available without animation.

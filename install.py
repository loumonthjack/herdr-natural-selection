#!/usr/bin/env python3
"""Copy the Natural Selection runtime into a Herdr app home without replacing files."""
import argparse
import os
import shutil
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parent
MODS = ("natural-selection", "natural-side", "natural-tabs",
        "natural-actions", "natural-board", "natural-guide")
ASSETS = ("themes/natural-selection.json", "themes/natural-selection-light.json",
          "layouts/natural-selection.svg", "layouts/natural-selection-watermark.svg")
LAYOUT = "layouts/natural-selection.json"


def install(home, dry_run):
    targets = [*ASSETS, *("mods/" + mod for mod in MODS), LAYOUT]
    for item in targets:
        if not (ROOT / item).exists():
            raise SystemExit(f"Missing package file: {item}")
        if (home / item).parent.is_symlink():
            raise SystemExit(f"Use a real directory for {(home / item).parent}")
    conflicts = [item for item in targets if os.path.lexists(home / item)]
    if conflicts:
        raise SystemExit("Nothing installed. These paths already exist in " + str(home)
                         + ":\n  " + "\n  ".join(conflicts))
    print(f"Destination: {home}")
    print("\n".join(targets))
    if dry_run:
        print("Dry run complete. No files changed.")
        return
    if not shutil.which("herdr-app"):
        raise SystemExit("Open Herdr once and make herdr-app available on PATH.")
    home.mkdir(parents=True, exist_ok=True)
    # Stage outside the watched subdirectories. Expose the layout last.
    with TemporaryDirectory(dir=home, prefix=".natural-") as working:
        stage = Path(working)
        for name in MODS:
            src = ROOT / "mods" / name
            dst = stage / "mods" / name
            dst.mkdir(parents=True)
            for path in src.iterdir():
                if path.name == "mod.json" or path.suffix in (".svg", ".js", ".py"):
                    shutil.copyfile(path, dst / path.name)
            subprocess.run(["herdr-app", "check", str(dst)], check=True)
        for item in targets:
            dest = home / item
            dest.parent.mkdir(exist_ok=True)
            if item.startswith("mods/"):
                if os.path.lexists(dest):
                    raise SystemExit(f"Destination now exists: {dest}")
                (stage / item).rename(dest)
            else:
                with (ROOT / item).open("rb") as src, dest.open("xb") as dst:
                    shutil.copyfileobj(src, dst)
    print("Installed. In Herdr choose Natural Selection under Settings → Look.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--home", type=Path, default=Path(os.getenv("HERDR_APP_HOME")
                        or "~/.config/herdr-app"), help="Herdr desktop app home")
    parser.add_argument("--dry-run", action="store_true", help="Check for name collisions only")
    args = parser.parse_args()
    install(args.home.expanduser().resolve(), args.dry_run)

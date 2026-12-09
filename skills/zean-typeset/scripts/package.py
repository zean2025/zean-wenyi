#!/usr/bin/env python3
"""Build the portable Skill zip used by WorkBuddy / 豆包工作 / DSH."""

from __future__ import annotations

import shutil
import zipfile
from pathlib import Path

SKILL_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = SKILL_DIR.parent.parent
STUDIO_DIR = REPO_ROOT / "studio"
DIST_DIR = SKILL_DIR / "dist"
STAGE_DIR = DIST_DIR / "zean-typeset"
ZIP_PATH = SKILL_DIR / "zean-typeset-1.0.0.zip"

COPY_FILES = ("SKILL.md", "README.md", "LICENSE", "NOTICE", "package.json")
COPY_DIRS = ("references", "scripts", "examples")


def copy_skill() -> None:
    if STAGE_DIR.exists():
        shutil.rmtree(STAGE_DIR)
    STAGE_DIR.mkdir(parents=True)

    for name in COPY_FILES:
        source = SKILL_DIR / name
        if not source.exists():
            raise SystemExit(f"missing: {source}")
        shutil.copy2(source, STAGE_DIR / name)

    for name in COPY_DIRS:
        source = SKILL_DIR / name
        if not source.exists():
            raise SystemExit(f"missing: {source}")
        shutil.copytree(
            source,
            STAGE_DIR / name,
            ignore=shutil.ignore_patterns("__pycache__", "*.pyc", "package.py"),
        )

    studio_target = STAGE_DIR / "templates" / "studio"
    studio_target.mkdir(parents=True)
    for source in STUDIO_DIR.iterdir():
        if source.is_file() and source.suffix.lower() in {".html", ".js", ".css"}:
            shutil.copy2(source, studio_target / source.name)

    if not (studio_target / "index.html").exists():
        raise SystemExit("studio/index.html is missing")


def build_zip() -> None:
    if ZIP_PATH.exists():
        ZIP_PATH.unlink()
    with zipfile.ZipFile(ZIP_PATH, "w", zipfile.ZIP_DEFLATED) as archive:
        for source in sorted(STAGE_DIR.rglob("*")):
            if source.is_file():
                archive.write(source, source.relative_to(STAGE_DIR).as_posix())


def main() -> None:
    copy_skill()
    build_zip()
    print(f"package: {STAGE_DIR}")
    print(f"zip:     {ZIP_PATH} ({ZIP_PATH.stat().st_size} bytes)")


if __name__ == "__main__":
    main()

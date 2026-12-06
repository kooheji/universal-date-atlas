#!/usr/bin/env python3
"""Build the static Atlas ZIP from a release tag. Requires Node.js and npm."""
import argparse
import hashlib
import io
import json
import os
from pathlib import Path, PurePosixPath
import re
import stat
import subprocess
import tempfile
from zipfile import ZIP_STORED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)


def release_commit(tag):
    if not re.fullmatch(r"v\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?", tag):
        raise ValueError("Expected a release tag such as v0.1.3.")
    commit = git("rev-parse", "--verify", f"refs/tags/{tag}^{{commit}}").decode().strip()
    package = json.loads(git("show", f"{commit}:App/package.json"))
    if "v" + package["version"] != tag:
        raise ValueError("The tag must match the App package version.")
    return commit


def check_script(commit, name):
    if git("show", f"{commit}:{name}") != (ROOT / name).read_bytes():
        raise ValueError(f"Check out the tagged version of {name} before packaging.")


def build_site(commit):
    check_script(commit, "tools/package_site.py")
    with tempfile.TemporaryDirectory(prefix="atlas-release-") as tmp:
        with ZipFile(io.BytesIO(git("archive", "--format=zip", commit, "App"))) as src:
            src.extractall(tmp)
        app = Path(tmp) / "App"
        subprocess.run(["npm", "ci", "--no-audit", "--no-fund"], cwd=app, check=True)
        subprocess.run(["npm", "run", "build"], cwd=app, check=True)
        dist = app / "dist"
        expected = {"index.html", "third-party-licenses.md"}
        expected.update(p.relative_to(app / "public").as_posix()
                        for p in (app / "public").rglob("*") if p.is_file())
        files = {}
        for path in dist.rglob("*"):
            if path.is_symlink():
                raise ValueError(f"Unexpected symlink: {path.name}")
            if not path.is_file():
                continue
            name = path.relative_to(dist).as_posix()
            if ((name not in expected and not name.startswith("assets/"))
                    or name.lower().endswith(".map")
                    or any(part.startswith(".") for part in PurePosixPath(name).parts)):
                raise ValueError(f"Unexpected distribution file: {name}")
            files[name] = path.read_bytes()
        missing = expected.difference(files)
        if missing or not any(n.startswith("assets/") and n.endswith(".js") for n in files):
            raise ValueError(f"Build is missing required files: {sorted(missing)}")
        return files


def write_release(name, files):
    out = ROOT / "dist"
    out.mkdir(exist_ok=True)
    destination = out / name
    dirs = {parent.as_posix() + "/" for n in files for parent in PurePosixPath(n).parents
            if parent != PurePosixPath(".")}
    with tempfile.NamedTemporaryFile(dir=out) as tmp:
        with ZipFile(tmp.name, "w", compression=ZIP_STORED) as z:
            for n in sorted(set(files).union(dirs)):
                folder = n in dirs
                item = ZipInfo(n, (1980, 1, 1, 0, 0, 0))
                item.create_system = 3
                item.external_attr = ((stat.S_IFDIR | 0o755) << 16 | 0x10) if folder else ((stat.S_IFREG | 0o644) << 16)
                z.writestr(item, b"" if folder else files[n])
        digest = hashlib.sha256(Path(tmp.name).read_bytes()).hexdigest()
        try:
            os.link(tmp.name, destination)
        except FileExistsError:
            if hashlib.sha256(destination.read_bytes()).hexdigest() != digest:
                raise ValueError(f"A different build already exists at {destination}.")
    return destination, digest


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("tag")
    tag = parser.parse_args().tag
    commit = release_commit(tag)
    path, digest = write_release(f"uca-{tag}-public.zip", build_site(commit))
    print(f"{digest}  {path}")


if __name__ == "__main__":
    main()

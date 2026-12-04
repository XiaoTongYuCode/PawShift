"""Release from the maintainer Mac. The keychain stays local."""

import argparse, concurrent.futures, contextlib, fcntl, hashlib, json, os, re, shutil, subprocess, sys, tempfile, time
from pathlib import Path
from uuid import uuid4

APP = "XiaoTongYuCode/PawShift"
SITE = "XiaoTongYuCode/xiaotongyu.com"
URL = "https://www.xiaotongyu.com/pawshift"
ROOT = Path(__file__).resolve().parents[2]
FILES = ["index.html", "install.md", "release.json", "downloads/SHA256SUMS.txt"]


def check(ok, message):
    if not ok:
        raise RuntimeError(message)


def run(*args, cwd=ROOT, capture=False, env=None):
    result = subprocess.run(
        args,
        cwd=cwd,
        check=True,
        text=True,
        stdout=subprocess.PIPE if capture else None,
        env=env,
    )
    if capture:
        return result.stdout.strip()


def read(*args, **kw):
    return run(*args, capture=True, **kw)


def retry(operation):
    for attempt in range(3):
        try:
            return operation()
        except subprocess.CalledProcessError:
            if attempt == 2:
                raise
            time.sleep(3 * (attempt + 1))


def api(path):
    return retry(lambda: json.loads(read("gh", "api", "repos/" + path)))


def git(*args, cwd=ROOT):
    if args[0] in ("fetch", "push"):
        return retry(lambda: read("git", *args, cwd=cwd))
    return read("git", *args, cwd=cwd)


def sha(p):
    h = hashlib.sha256()
    with p.open("rb") as f:
        for chunk in iter(lambda: f.read(1048576), b""):
            h.update(chunk)
    return h.hexdigest()


def number(v):
    check(re.fullmatch(r"(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)", v), "Use X.Y.Z")
    return tuple(map(int, v.split(".")))


def wait(label, fn, minutes=30):
    end = time.monotonic() + minutes * 60
    while True:
        try:
            result = fn()
        except (subprocess.CalledProcessError, OSError) as e:
            print(e)
            result = None
        if result:
            return result
        check(time.monotonic() < end, "Timed out waiting for " + label)
        print("Waiting for", label, flush=True)
        time.sleep(15)


@contextlib.contextmanager
def checkout(repo, path, ref):
    git("worktree", "add", "--detach", str(path), ref, cwd=repo)
    try:
        yield path
    finally:
        # Only this temporary worktree is disposable.
        git("worktree", "remove", "--force", str(path), cwd=repo)


def prepare(version, tag):
    check(
        git("branch", "--show-current") == "main" and not git("status", "--porcelain"),
        "Start on a clean PawShift main branch",
    )
    git("fetch", "origin", "--tags")
    latest = api(APP + "/releases/latest")["tag_name"]
    check(
        latest == tag or number(version) > number(latest.removeprefix("v")),
        "A newer version is already public",
    )
    if not git("tag", "--list", tag):
        git("merge", "--ff-only", "origin/main")
        check(
            git("rev-parse", "HEAD") == git("rev-parse", "origin/main"),
            "Push reviewed source commits before starting",
        )
        old = json.loads((ROOT / "package.json").read_text())["version"]
        check(number(version) > number(old), "Choose a higher version")
        doc = ROOT / "README.md"
        content, count = re.subn(
            r"/releases/download/v[0-9.]+/PawShift-[0-9.]+-",
            f"/releases/download/{tag}/PawShift-{version}-",
            doc.read_text(),
        )
        check(count == 3, "Expected three README download links")
        run("npm", "version", version, "--no-git-tag-version", "--ignore-scripts")
        doc.write_text(content)
        git("add", "package.json", "package-lock.json", "README.md")
        git("commit", "-m", "Release PawShift " + version)
        git("tag", "-a", tag, "-m", "PawShift " + version)
    commit = git("rev-parse", tag + "^{commit}")
    check(
        json.loads(git("show", tag + ":package.json"))["version"] == version,
        "Tag version mismatch",
    )
    check(
        git("merge-base", commit, "HEAD") == commit or latest == tag,
        "Resume from the tagged commit",
    )
    git("push", "origin", "refs/tags/" + tag)
    print("Release source", commit)
    return commit


def windows(tag, commit, exe):
    def completed():
        runs = api(
            APP + "/actions/workflows/build.yml/runs?head_sha=" + commit + "&event=push"
        )["workflow_runs"]
        match = next(
            (r for r in runs if r["head_branch"] == tag and r["head_sha"] == commit),
            None,
        )
        if not match or match["status"] != "completed":
            return
        check(match["conclusion"] == "success", "Check or rerun " + match["html_url"])
        return str(match["id"])

    rid = wait("tag tests and Windows installer", completed)
    print("Verified CI", rid)
    request = uuid4().hex
    retry(
        lambda: run(
            "gh",
            "workflow",
            "run",
            "stage-windows.yml",
            "-R",
            APP,
            "--ref",
            "main",
            "-f",
            "tag=" + tag,
            "-f",
            "build=" + rid,
            "-f",
            "request=" + request,
        )
    )

    def staged():
        runs = api(
            APP + "/actions/workflows/stage-windows.yml/runs?event=workflow_dispatch"
        )["workflow_runs"]
        job = next(
            (r for r in runs if r["display_title"] == f"Stage {tag} / {request}"), None
        )
        if not job or job["status"] != "completed":
            return
        check(job["conclusion"] == "success", "Review " + job["html_url"])
        return job["html_url"]

    print("Windows staged", wait("Windows draft upload", staged))
    # The staging job compares the CI file with the draft digest. The website
    # independently downloads all three public files before changing any links.
    return windows_asset(release(tag)["assets"], exe.name)


def windows_asset(assets, name):
    matches = [a for a in assets if a["name"] == name]
    check(len(matches) == 1, "Expected one Windows installer")
    a = matches[0]
    check(
        a["state"] == "uploaded"
        and a["size"] > 0
        and re.fullmatch("sha256:[0-9a-f]{64}", a["digest"] or ""),
        "Invalid Windows digest",
    )
    return {name: (a["digest"], a["size"])}


def build(app, tmp, out, version, identity, profile, tag, commit, exe):
    env = os.environ.copy()
    if not shutil.which("dmgbuild"):
        tools = tmp / "tools"
        run(sys.executable, "-m", "venv", tools)
        run(tools / "bin/pip", "install", "dmgbuild==2.0.0")
        env["PATH"] = str(tools / "bin") + os.pathsep + env["PATH"]
    run("npm", "ci", cwd=app)
    run("npm", "test", cwd=app)
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        win = pool.submit(windows, tag, commit, exe)
        jobs = []
        for arch in ("arm64", "x64"):
            run("npm", "run", "package", "--", "darwin", arch, cwd=app)
            run(
                "node",
                "tests/smoke.cjs",
                "--packaged",
                cwd=app,
                env=dict(env, PAWSHIFT_TEST_ARCH=arch),
            )
            jobs.append(
                pool.submit(
                    run,
                    "bash",
                    "scripts/release/mac.sh",
                    tmp / arch,
                    arch,
                    version,
                    out,
                    identity,
                    profile,
                    cwd=app,
                    env=env,
                )
            )
        for job in jobs:
            job.result()
        return win.result()


def release(tag):
    return next(
        (r for r in api(APP + "/releases?per_page=100") if r["tag_name"] == tag), None
    )


def validate_assets(assets, files, partial=False, staged=None):
    expected = {p.name: ("sha256:" + sha(p), p.stat().st_size) for p in files}
    expected.update(staged or {})
    seen = set()
    for a in assets:
        name = a["name"]
        check(
            a["state"] == "uploaded" and expected.get(name) == (a["digest"], a["size"]),
            "Check remote asset " + name,
        )
        seen.add(name)
    check(partial or seen == set(expected), "Incomplete release")
    return seen


def draft(tag, version, notes):
    r = release(tag)
    if not r:
        args = ["--notes-file", notes] if notes else ["--generate-notes"]
        run(
            "gh",
            "release",
            "create",
            tag,
            "-R",
            APP,
            "--verify-tag",
            "--draft",
            "--title",
            "PawShift " + version,
            *args,
        )
        r = release(tag)
    check(r and r["draft"], "Expected release draft")
    return r


def publish(tag, version, files, notes, staged=None):
    def upload_missing():
        r = draft(tag, version, notes)
        seen = validate_assets(r["assets"], files, partial=True, staged=staged)
        pending = [str(f) for f in files if f.name not in seen]
        if pending:
            print("Uploading", pending)
            run("gh", "release", "upload", tag, *pending, "-R", APP)

    retry(upload_missing)
    validate_assets(release(tag)["assets"], files, staged=staged)
    retry(
        lambda: run(
            "gh", "release", "edit", tag, "-R", APP, "--draft=false", "--latest"
        )
    )


def sync_site(repo, tmp, version, out):
    git("fetch", "origin", "main", cwd=repo)
    with checkout(repo, tmp / "site", "origin/main") as site:
        folder = site / "public/pawshift"
        current = json.loads((folder / "release.json").read_text())["version"]
        check(number(current) <= number(version), "Website already has a newer version")
        if current != version:
            retry(
                lambda: run(
                    "node",
                    "scripts/pawshift-release.mjs",
                    version,
                    "--same-signing-and-requirements",
                    cwd=site,
                )
            )
            run("node", "--test", "tests/pawshift-release.test.mjs", cwd=site)
        check(
            (folder / "downloads/SHA256SUMS.txt").read_bytes()
            == (out / "SHA256SUMS.txt").read_bytes(),
            "Site checksum list differs from release",
        )
        git("add", *["public/pawshift/" + f for f in FILES], cwd=site)
        git("diff", "--cached", "--check", cwd=site)
        if git("diff", "--cached", "--name-only", cwd=site):
            git(
                "commit",
                "-m",
                "Publish verified PawShift " + version + " downloads",
                cwd=site,
            )
            git("push", "origin", "HEAD:refs/heads/main", cwd=site)
        commit = git("rev-parse", "HEAD", cwd=site)
        print("Website commit", commit)
        if git("branch", "--show-current", cwd=repo) == "main" and not git(
            "status", "--porcelain", "--untracked-files=no", cwd=repo
        ):
            run("git", "merge", "--ff-only", commit, cwd=repo)

        def deployed():
            statuses = api(SITE + "/commits/" + commit + "/status")["statuses"]
            vercel = next((s for s in statuses if s["context"] == "Vercel"), None)
            if not vercel:
                return False
            check(
                vercel["state"] not in ("failure", "error"),
                "Deployment failed " + str(vercel["target_url"]),
            )
            return vercel["state"] == "success"

        wait("Vercel deployment", deployed)

        def live():
            for name in FILES:
                url = URL if name == "index.html" else URL + "/" + name
                if (
                    subprocess.check_output(["curl", "--max-time", "45", "-fsSL", url])
                    != (folder / name).read_bytes()
                ):
                    return False
            return True

        wait("public download metadata", live, 10)
        result = retry(
            lambda: read(
                "node", "scripts/verify-pawshift-downloads.mjs", URL, version, cwd=site
            )
        )
        print(result)
        (out / "live.txt").write_text(commit + "\n" + result + "\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("version")
    parser.add_argument("--notes", type=Path)
    parser.add_argument(
        "--site",
        type=Path,
        default=os.environ.get(
            "PAWSHIFT_SITE", Path.home() / "Downloads/p/xiaotongyu.com"
        ),
    )
    args = parser.parse_args()
    version = args.version.removeprefix("v")
    number(version)
    tag = "v" + version
    if args.notes:
        check(args.notes.is_file(), "Supply a readable release notes file")
    repo = args.site.expanduser().resolve()
    for path, slug in [(ROOT, APP), (repo, SITE)]:
        remote = git("remote", "get-url", "--push", "origin", cwd=path).removesuffix(
            ".git"
        )
        check(
            remote in ["https://github.com/" + slug, "git@github.com:" + slug],
            "Check origin for " + slug,
        )
    out = (
        Path(
            os.environ.get(
                "PAWSHIFT_RELEASE_DIR", Path.home() / ".codex/outputs/PawShift"
            )
        )
        .expanduser()
        .resolve()
        / version
    )
    out.mkdir(parents=True, exist_ok=True)
    lock = (out / ".lock").open("a")
    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    profile = os.environ.get("PAWSHIFT_NOTARY_PROFILE", "PawShift")
    identity = os.environ.get(
        "PAWSHIFT_SIGN_IDENTITY", "Developer ID Application: TongYu Xiao (2HLNAHGU24)"
    )
    r = release(tag)
    if not r or r["draft"]:
        check(
            identity in read("security", "find-identity", "-v", "-p", "codesigning"),
            "Select a valid Developer ID Application identity",
        )
        read(
            "xcrun",
            "notarytool",
            "history",
            "--keychain-profile",
            profile,
            "--output-format",
            "json",
        )
    commit = prepare(version, tag)
    marker = out / "source.txt"
    if marker.exists():
        check(
            marker.read_text().strip() == commit,
            "Release directory belongs to a different commit",
        )
    marker.write_text(commit + "\n")
    files = [
        out / f"PawShift-{version}-{suffix}"
        for suffix in ("Windows-x64-setup.exe", "macOS-arm64.dmg", "macOS-x64.dmg")
    ]
    sums = out / "SHA256SUMS.txt"
    with tempfile.TemporaryDirectory(prefix="pawshift-release-") as tmpdir:
        tmp = Path(tmpdir)
        if not r or r["draft"]:
            draft(tag, version, args.notes)
            with checkout(ROOT, tmp / "app", commit) as app:
                staged = build(
                    app, tmp, out, version, identity, profile, tag, commit, files[0]
                )
            sums.write_text(
                staged[files[0].name][0].removeprefix("sha256:")
                + "  "
                + files[0].name
                + "\n"
                + "".join(sha(f) + "  " + f.name + "\n" for f in files[1:])
            )
            publish(tag, version, files[1:] + [sums], args.notes, staged)
        for f in files[1:] + [sums]:
            if not f.exists():
                run(
                    "gh", "release", "download", tag, "-R", APP, "-p", f.name, "-D", out
                )
        latest = api(APP + "/releases/latest")
        check(
            latest["tag_name"] == tag and not latest["draft"],
            "Verify latest public release",
        )
        staged = windows_asset(latest["assets"], files[0].name)
        validate_assets(latest["assets"], files[1:] + [sums], staged=staged)
        check(
            staged[files[0].name][0][7:] + "  " + files[0].name
            in sums.read_text().splitlines(),
            "Published Windows checksum mismatch",
        )
        (out / "github.json").write_text(json.dumps(latest, indent=2) + "\n")
        git("fetch", "origin", "main")
        if not git("branch", "-r", "--contains", commit, "--list", "origin/main"):
            check(
                git("merge-base", commit, "HEAD") == commit,
                "Merge the version commit into main",
            )
            check(
                not git(
                    "diff",
                    "--name-only",
                    commit,
                    "HEAD",
                    "--",
                    "ui",
                    "desktop",
                    "native",
                    "package.json",
                    "package-lock.json",
                ),
                "Push concurrent application changes separately",
            )
            git("push", "origin", "HEAD:refs/heads/main")
        sync_site(repo, tmp, version, out)
    print("Verified", latest["html_url"], URL, out)


if __name__ == "__main__":
    main()

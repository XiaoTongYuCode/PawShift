import sys, plistlib, subprocess
from pathlib import Path

root = Path(sys.argv[1])
app = root / "image/PawShift.app"
w_jit = root / "jit.plist"
w_jit.write_bytes(plistlib.dumps({"com.apple.security.cs.allow-jit": True}))
identity = sys.argv[2]
mach = {
    bytes.fromhex(n)
    for n in (
        "feedface",
        "feedfacf",
        "cefaedfe",
        "cffaedfe",
        "cafebabe",
        "cafebabf",
        "bebafeca",
        "bfbafeca",
    )
}


def sign(p, jit=False):
    print("Signing", p.relative_to(root), flush=True)
    args = ["codesign", "-f", "--sign", identity, "--options", "runtime", "--timestamp"]
    if jit:
        args += ["--entitlements", str(w_jit)]
    subprocess.run(args + [str(p)], check=True)


bundles = []
for p in app.rglob("*"):
    if p.is_symlink():
        continue
    if p.suffix in (".app", ".framework") and p.is_dir():
        bundles.append(p)
    if not p.is_file():
        continue
    with p.open("rb") as file:
        is_macho = file.read(4) in mach
    if not is_macho:
        continue
    # codesign seals each bundle's primary executable when signing its bundle.
    if p.parent.name == "MacOS" or (
        p.parent.parent.name == "Versions" and p.parent.parent.parent.stem == p.name
    ):
        continue
    sign(p)
for p in sorted(bundles + [app], key=lambda p: len(p.parts), reverse=True):
    sign(p, p.suffix == ".app" and "(GPU)" not in p.name)
subprocess.run(
    [
        "codesign",
        "--verify",
        "--deep",
        "--strict",
        "--all-architectures",
        "--verbose=2",
        str(app),
    ],
    check=True,
)

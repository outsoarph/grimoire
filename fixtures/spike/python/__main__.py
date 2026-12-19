"""Disposable Python prototype, not a runtime or shipped CLI."""
import json
import os
import platform
import subprocess
import sys


def main(argv: list[str]) -> int:
    if argv != ["--json"]:
        print("Usage: grim-spike --json", file=sys.stderr)
        return 2
    try:
        result = subprocess.run(
            ["git", "--version"], shell=False, timeout=2,
            stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL, check=False,
            env={"PATH": os.environ.get("PATH", ""), "LANG": "C", "LC_ALL": "C"},
        )
        git_available = result.returncode == 0
    except (OSError, subprocess.TimeoutExpired):
        git_available = False
    report = {
        "prototype": "grim-spike", "engine": "python",
        "version": platform.python_version(), "gitAvailable": git_available,
        "runtimeAdapter": "not-configured",
    }
    print(json.dumps(report, separators=(",", ":")))
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))

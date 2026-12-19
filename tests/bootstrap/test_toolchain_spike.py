"""Offline, disposable toolchain comparison; not a production CLI contract."""
import json
import os
from pathlib import Path
import shutil
import signal
import subprocess
import sys
import tarfile
import tempfile
import time
import unittest
import zipapp

ROOT = Path(__file__).resolve().parents[2]
NODE = ROOT / "fixtures/spike/node"
PYTHON = ROOT / "fixtures/spike/python"
FIELDS = {"prototype", "engine", "version", "gitAvailable", "runtimeAdapter"}


class ToolchainSpike(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(prefix="grim-spike-")
        self.addCleanup(self.tmp.cleanup)
        self.cwd = Path(self.tmp.name)
        self.env = {"PATH": os.environ["PATH"], "HOME": str(self.cwd),
                    "LANG": "C", "LC_ALL": "C", "PYTHONNOUSERSITE": "1",
                    "NPM_CONFIG_CACHE": str(self.cwd / "npm-cache")}
        self.node = shutil.which("node")
        self.npm = shutil.which("npm")
        self.assertIsNotNone(self.node, "Node is required for comparison")
        self.assertIsNotNone(self.npm, "npm is required for packaging comparison")

    def run_cli(self, argv, env=None):
        return subprocess.run(argv, cwd=self.cwd, env=self.env if env is None else env, shell=False,
                              capture_output=True, text=True, timeout=30)

    def assert_cli(self, argv, engine):
        first = self.run_cli([*argv, "--json"])
        self.assertEqual(first.returncode, 0, first.stderr)
        self.assertEqual(first.stderr, "")
        data = json.loads(first.stdout)
        self.assertEqual(set(data), FIELDS)
        self.assertEqual(data["prototype"], "grim-spike")
        self.assertEqual(data["engine"], engine)
        self.assertRegex(data["version"], r"^v?\d+\.\d+\.\d+")
        self.assertEqual(data["gitAvailable"], shutil.which("git", path=self.env["PATH"]) is not None)
        missing_git = self.run_cli([*argv, "--json"], {**self.env, "PATH": ""})
        self.assertEqual(missing_git.returncode, 0, missing_git.stderr)
        self.assertIs(json.loads(missing_git.stdout)["gitAvailable"], False)
        self.assertEqual(data["runtimeAdapter"], "not-configured")
        self.assertEqual(first.stdout, self.run_cli([*argv, "--json"]).stdout)
        invalid = self.run_cli([*argv, "--unexpected", "; touch should-not-exist"])
        self.assertEqual(invalid.returncode, 2)
        self.assertEqual(invalid.stdout, "")
        self.assertFalse((self.cwd / "should-not-exist").exists())

    def test_node_source(self):
        self.assert_cli([self.node, str(NODE / "grim-spike.ts")], "node")

    @unittest.skipUnless(os.name == "posix", "the timeout regression uses a POSIX Git shim")
    def test_node_git_timeout_kills_a_sigterm_ignoring_process(self):
        shim = self.cwd / "git-shim"
        shim.mkdir()
        git = shim / "git"
        git.write_text("#!/bin/sh\ntrap '' TERM\nwhile :; do :; done\n")
        git.chmod(0o755)
        command = [self.node, str(NODE / "grim-spike.ts"), "--json"]
        env = {**self.env, "PATH": str(shim)}
        started = time.monotonic()
        child = subprocess.Popen(command, cwd=self.cwd, env=env, shell=False,
                                 stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                                 text=True, start_new_session=True)
        try:
            stdout, stderr = child.communicate(timeout=4)
        except subprocess.TimeoutExpired:
            os.killpg(child.pid, signal.SIGKILL)
            child.communicate()
            self.fail("grim-spike did not return after its bounded Git timeout")
        self.assertLess(time.monotonic() - started, 4)
        self.assertEqual(child.returncode, 0, stderr)
        self.assertIs(json.loads(stdout)["gitAvailable"], False)

    def test_python_source(self):
        self.assert_cli([sys.executable, "-I", str(PYTHON / "__main__.py")], "python")

    def test_node_offline_tarball(self):
        result = self.run_cli([self.npm, "pack", str(NODE), "--offline",
                               "--ignore-scripts", "--json", "--pack-destination",
                               str(self.cwd)])
        self.assertEqual(result.returncode, 0, result.stderr)
        info = json.loads(result.stdout)
        self.assertEqual(len(info), 1)
        archive = self.cwd / info[0]["filename"]
        with tarfile.open(archive) as packed:
            files = {m.name for m in packed.getmembers() if m.isfile()}
            self.assertEqual(files, {"package/package.json", "package/grim-spike.ts"})
            packed.extractall(self.cwd, filter="data")
        self.assert_cli([self.node, str(self.cwd / "package/grim-spike.ts")], "node")

    def test_python_zipapp(self):
        archive = self.cwd / "grim-spike.pyz"
        zipapp.create_archive(PYTHON, archive, interpreter="/usr/bin/env python3")
        self.assert_cli([sys.executable, "-I", str(archive)], "python")


if __name__ == "__main__":
    unittest.main(verbosity=2)

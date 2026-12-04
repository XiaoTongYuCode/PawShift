import sys, tempfile, unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts/release"))
import publish as p


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.file = Path(temp.name) / "installer"
        self.file.write_bytes(b"abc")
        self.asset = dict(
            name="installer",
            state="uploaded",
            size=3,
            digest="sha256:" + p.sha(self.file),
        )

    def test_versions(self):
        self.assertGreater(p.number("1.0.10"), p.number("1.0.9"))
        for value in ["1.0", "01.0.1", "1.0.2/other", "1.0.0-beta"]:
            with self.assertRaises(RuntimeError):
                p.number(value)

    def test_incomplete_or_mismatched_assets_block_publication(self):
        for changes in [
            dict(size=4),
            dict(digest="sha256:wrong"),
            dict(state="starter"),
            dict(name="other"),
        ]:
            with self.assertRaises(RuntimeError):
                p.validate_assets(
                    [dict(self.asset, **changes)], [self.file], partial=True
                )
        with self.assertRaises(RuntimeError):
            p.validate_assets([], [self.file])
        self.assertEqual(p.validate_assets([], [self.file], partial=True), set())

    def test_staged_windows_digest_is_required(self):
        remote = p.windows_asset([self.asset], self.file.name)
        p.validate_assets([self.asset], [], staged=remote)
        with self.assertRaises(RuntimeError):
            p.validate_assets([], [], staged=remote)
        with self.assertRaises(RuntimeError):
            p.windows_asset([dict(self.asset, digest=None)], self.file.name)
        with self.assertRaises(RuntimeError):
            p.validate_assets([dict(self.asset, size=9)], [], staged=remote)

    def test_resume_only_uploads_missing_asset(self):
        extra = self.file.with_name("second")
        extra.write_bytes(b"abc")
        existing = dict(draft=True, assets=[self.asset])
        complete = dict(
            draft=True, assets=[self.asset, dict(self.asset, name="second")]
        )
        with patch.object(p, "release", side_effect=[existing, complete]), patch.object(
            p, "run"
        ) as run:
            p.publish("v1.2.3", "1.2.3", [self.file, extra], None)
            self.assertEqual(
                [c.args[2] for c in run.call_args_list], ["upload", "edit"]
            )
            self.assertEqual(run.call_args_list[0].args[4], str(extra))

    def test_retry_rechecks_which_files_arrived(self):
        empty = dict(draft=True, assets=[])
        done = dict(draft=True, assets=[self.asset])
        with patch.object(p, "release", side_effect=[empty, done, done]), patch.object(
            p.time, "sleep"
        ), patch.object(
            p, "run", side_effect=[p.subprocess.CalledProcessError(1, "gh"), None]
        ) as run:
            p.publish("v1.2.3", "1.2.3", [self.file], None)
            self.assertEqual(
                [c.args[2] for c in run.call_args_list], ["upload", "edit"]
            )

    def test_bad_remote_digest_keeps_release_private(self):
        bad = dict(draft=True, assets=[dict(self.asset, digest="wrong")])
        with patch.object(
            p, "release", side_effect=[dict(draft=True, assets=[]), bad]
        ), patch.object(p, "run") as run:
            with self.assertRaises(RuntimeError):
                p.publish("v1.2.3", "1.2.3", [self.file], None)
            self.assertEqual([c.args[2] for c in run.call_args_list], ["upload"])


if __name__ == "__main__":
    unittest.main()

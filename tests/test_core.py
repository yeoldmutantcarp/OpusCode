import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from opuscode import collect_project_context, parse_json_changes, safe_project_path


class SafePathTests(unittest.TestCase):
    def test_accepts_normal_relative_path(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            self.assertEqual(safe_project_path(root, "src/main.py"), (root / "src/main.py").resolve())

    def test_rejects_parent_traversal(self):
        with tempfile.TemporaryDirectory() as folder:
            with self.assertRaises(ValueError):
                safe_project_path(Path(folder), "../outside.txt")

    def test_rejects_secret_file(self):
        with tempfile.TemporaryDirectory() as folder:
            with self.assertRaises(ValueError):
                safe_project_path(Path(folder), ".env")

    def test_rejects_git_folder(self):
        with tempfile.TemporaryDirectory() as folder:
            with self.assertRaises(ValueError):
                safe_project_path(Path(folder), ".git/config")


class ContextTests(unittest.TestCase):
    def test_context_skips_env_and_hidden_directories(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root / "main.py").write_text("print('ok')", encoding="utf-8")
            (root / ".env").write_text("TOKEN=do-not-read", encoding="utf-8")
            (root / ".git").mkdir()
            (root / ".git" / "config").write_text("secret", encoding="utf-8")
            context, count, names = collect_project_context(root)
            self.assertIn("main.py", context)
            self.assertNotIn("do-not-read", context)
            self.assertNotIn("secret", context)
            self.assertEqual(count, 1)
            self.assertEqual(names, ["main.py"])


class ParserTests(unittest.TestCase):
    def test_parses_json_inside_fence(self):
        raw = '''Here is the proposal:
```json
{"summary":"Add file","files":[{"path":"hello.txt","action":"create","content":"hello"}],"notes":[],"commands":[]}
```'''
        parsed = parse_json_changes(raw)
        self.assertIsNotNone(parsed)
        self.assertEqual(parsed["files"][0]["path"], "hello.txt")


if __name__ == "__main__":
    unittest.main()

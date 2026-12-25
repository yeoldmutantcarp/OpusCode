#!/usr/bin/env python3
"""Extract the readable OpusCode application source from its compact launcher."""
from __future__ import annotations

import ast
import base64
from pathlib import Path
import zlib

ROOT = Path(__file__).resolve().parents[1]
LAUNCHER = ROOT / "opuscode.py"
OUTPUT = ROOT / "opuscode_source.py"


def main() -> None:
    tree = ast.parse(LAUNCHER.read_text(encoding="utf-8"))
    encoded = None
    for node in tree.body:
        if isinstance(node, ast.Assign) and any(
            isinstance(target, ast.Name) and target.id == "SOURCE_B64"
            for target in node.targets
        ):
            encoded = ast.literal_eval(node.value)
            break
    if not encoded:
        raise SystemExit("Could not find embedded OpusCode source in opuscode.py")
    source = zlib.decompress(base64.b64decode(encoded)).decode("utf-8")
    OUTPUT.write_text(source, encoding="utf-8")
    print(f"Readable source extracted to: {OUTPUT}")


if __name__ == "__main__":
    main()

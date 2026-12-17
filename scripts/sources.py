"""Read fixed snapshots in source order. Do not infer dates or fill missing text."""

import gzip
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
REVISION = "b8594f81a89752241442f2ce267d6f66f96704ee"


def huajian():
    for volume, name in enumerate("123456789x", 1):
        records = json.loads((DATA / f"{name}.json").read_text(encoding="utf8"))
        for row, p in enumerate(records, 1):
            work = {k: p[k] for k in ("title", "rhythmic", "author", "paragraphs")}
            work["author"] = {"尹鹗 六首": "尹鹗", "欧陽炯": "欧阳炯"}.get(
                p["author"], p["author"]
            )
            yield dict(work, volume=volume, row=row)


def song():
    folder = DATA / "song"
    hashes = json.loads((folder / "sha256.json").read_text(encoding="utf8"))
    for offset in range(0, 22000, 1000):
        name = f"ci.song.{offset}.json"
        raw = gzip.decompress((folder / (name + ".gz")).read_bytes())
        if hashlib.sha256(raw).hexdigest() != hashes[name]:
            raise ValueError(f"宋词来源校验失败 {name}")
        for row, work in enumerate(json.loads(raw), 1):
            yield dict(work, row=row, offset=offset)

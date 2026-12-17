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


# code, display name, period, genre, path at REVISION, SHA-1 of upstream Git blob
ERAS = [
    (
        "sj",
        "诗经",
        "先秦",
        "诗",
        "诗经/shijing.json",
        "78d1eb2638411b2ed0821db21348bd4a727ba8fa",
    ),
    (
        "ts",
        "唐诗三百首",
        "唐",
        "诗",
        "全唐诗/唐诗三百首.json",
        "c9522d59b11bf3cd600fffba694fd3d3b4714982",
    ),
    (
        "yq",
        "元曲",
        "元",
        "曲",
        "元曲/yuanqu.json",
        "e1690a9bab29c86f67733d56d064f28e53b301c8",
    ),
    (
        "nl",
        "纳兰性德集",
        "清",
        "诗词",
        "纳兰性德/纳兰性德诗集.json",
        "d82c2b20ec9250ebac566010bced81f67b67de58",
    ),
]


def era(code, sha):
    raw = gzip.decompress((DATA / "eras" / (code + ".json.gz")).read_bytes())
    if hashlib.sha1(b"blob %d\0" % len(raw) + raw).hexdigest() != sha:
        raise ValueError(f"选集校验失败 {code}")
    records = json.loads(raw)
    if code == "ts":
        # Keep a reproducible simplified reading copy for the simplified vocabulary.
        clean = (DATA / "eras" / "ts.simplified.json.gz").read_bytes()
        records = json.loads(gzip.decompress(clean))
    for i, record in enumerate(records, 1):
        yield dict(
            offset=0,
            row=i,
            title=record["title"],
            author=record.get("author", "佚名"),
            paragraphs=record[{"sj": "content", "nl": "para"}.get(code, "paragraphs")],
        )

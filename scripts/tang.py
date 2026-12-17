"""Rebuild the simplified reading text. Requires opencc-python-reimplemented 0.1.7."""

import gzip, json
from opencc import OpenCC
from sources import DATA

folder = DATA / "eras"
texts = json.loads(gzip.decompress((folder / "ts.json.gz").read_bytes()))
trans = OpenCC("t2s")
reading = [
    dict(
        title=trans.convert(t["title"]),
        author=trans.convert(t["author"]),
        paragraphs=[trans.convert(p) for p in t["paragraphs"]],
    )
    for t in texts
]
(folder / "ts.simplified.json.gz").write_bytes(
    gzip.compress(json.dumps(reading, ensure_ascii=False).encode(), mtime=0)
)

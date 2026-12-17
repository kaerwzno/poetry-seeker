"""Build the multi-collection offline edition. Only the C++ index supplies postings."""

import argparse
import json
import os
import subprocess
import tempfile
from pathlib import Path

from sources import ROOT, DATA, REVISION, huajian, song, ERAS, era

GENERATED = ROOT / "generated"


def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


def collect(code, name, period, source, records):
    works, seen = [], {}
    audit = dict(
        raw=0,
        missingText=0,
        missingAuthor=0,
        missingTune=0,
        duplicates=0,
        withGap=0,
        conflictingAuthors=0,
    )
    for rec in records:
        audit["raw"] += 1
        text = rec.get("paragraphs")
        if not text or not any(p.strip() for p in text):
            audit["missingText"] += 1
            continue
        if any("\n" in p or "\r" in p for p in text):
            raise ValueError("索引输入要求每段占一行")
        audit["missingAuthor"] += not bool(rec.get("author"))
        audit["missingTune"] += not bool(rec.get("rhythmic"))
        part = rec["volume"] if code == "hj" else rec["offset"]
        key = tuple(text)
        work = dict(
            id=f"{code}-{part}-{rec['row']}",
            author=rec.get("author", ""),
            rhythmic=rec.get("rhythmic", ""),
            title=rec.get("title", ""),
        )
        if key in seen:
            audit["duplicates"] += 1
            seen[key].setdefault("variants", []).append(work)
            continue
        audit["withGap"] += any("□" in p for p in text)
        work["paragraphs"] = text
        works.append(work)
        seen[key] = work
    audit["conflictingAuthors"] = sum(
        any(v["author"] != w["author"] for v in w.get("variants", [])) for w in works
    )
    return dict(
        code=code,
        name=name,
        period=period,
        genre="词",
        source=source,
        revision=REVISION,
        audit=audit,
        works=works,
    )


def build(groups, words, benchmark):
    texts, coordinates = [], []
    for g, group in enumerate(groups):
        for w, work in enumerate(group["works"]):
            for p, paragraph in enumerate(work["paragraphs"]):
                texts.append(paragraph)
                coordinates.append((g, w, p))
    if (
        not words
        or len(set(words)) != len(words)
        or any(not word.isalpha() for word in words)
    ):
        raise ValueError("请检查词表是否为空或含重复词、标点")
    payload = "\n".join([str(len(texts)), *texts, *words, ""]).encode()
    with tempfile.TemporaryDirectory() as build_dir:
        exe = Path(build_dir) / ("index.exe" if os.name == "nt" else "index")
        subprocess.run(
            [
                os.getenv("CXX", "g++"),
                "-std=c++17",
                "-O2",
                "-Wall",
                "-Wextra",
                "-pedantic",
                ROOT / "cpp/build_index.cpp",
                "-o",
                exe,
            ],
            check=True,
        )
        output = subprocess.check_output(
            [exe] + (["--bench"] if benchmark else []), input=payload
        )
    index = {}
    total = 0
    for word, line in zip(words, output.splitlines(), strict=True):
        count, *pairs = map(int, line.split())
        if len(pairs) != count * 2:
            raise ValueError(word)
        lists = [[] for _ in groups]
        for i in range(0, len(pairs), 2):
            part, pos = pairs[i : i + 2]
            g, w, p = coordinates[part]
            if not texts[part].startswith(word, pos):
                raise ValueError(f"原文坐标不符 {word} {part} {pos}")
            lists[g].extend((w, p, pos))
        index[word] = lists
        total += count
    print(f"paragraphs={len(texts)} terms={len(words)} hits={total} KMP=OK")
    return index


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--bench", action="store_true")
    parser.add_argument(
        "--check", action="store_true", help="只核对已提交的产物，不写入"
    )
    args = parser.parse_args()
    groups = [
        collect("hj", "花间集", "晚唐五代", "五代诗词/huajianji", huajian()),
        collect("sc", "全宋词", "宋", "宋词", song()),
    ]
    for code, name, period, genre, path, sha in ERAS:
        entry = collect(code, name, period, path, era(code, sha))
        entry["genre"] = genre
        groups.append(entry)
    for group in groups:
        print(group["name"], len(group["works"]), group["audit"], flush=True)
    index = build(
        groups, (DATA / "terms.txt").read_text(encoding="utf8").split(), args.bench
    )
    # JS 赋值支持直接离线打开。按作品分行，避免一行包含整份语料。
    documents = []
    for group in groups:
        works = group.pop("works")
        documents.append(
            compact(group)[:-1]
            + ',"works":[\n'
            + ",\n".join(map(compact, works))
            + "\n]}"
        )
    files = {
        "works.js": "globalThis.editions = [\n" + ",\n".join(documents) + "\n];\n",
        "postings.js": "globalThis.postings = {\n"
        + ",\n".join(compact(k) + ":" + compact(v) for k, v in index.items())
        + "\n};\n",
    }
    if not args.check:
        GENERATED.mkdir(exist_ok=True)
    for file, contents in files.items():
        dest = GENERATED / file
        raw = contents.encode()
        if args.check:
            if dest.read_bytes() != raw:
                raise ValueError(f"产物需要更新 {dest}")
        else:
            dest.write_bytes(raw)
        print(file, len(raw), "bytes")


if __name__ == "__main__":
    main()

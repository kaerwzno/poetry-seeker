"""Create an offline, self-contained HTML file from the built website."""

import argparse
import base64
import html
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
ASSETS = {"ma.ttf": "font/ttf", "seal.svg": "image/svg+xml", "river.webp": "image/webp"}


def read(file):
    return (ROOT / file).read_text(encoding="utf-8")


def standalone(name):
    def style(match):
        return "<style>\n" + read(match[1]) + "\n</style>"

    def script(match):
        source = match[1]
        # The subsidiary search page can reuse both large arrays in the parent.
        if name == "collections.html" and source in (
            "generated/works.js",
            "generated/postings.js",
        ):
            key = "editions" if source.endswith("works.js") else "postings"
            body = f"globalThis.{key} = parent.{key};"
        else:
            body = read(source)
        body = re.sub("</script", lambda m: r"<\/script", body, flags=re.I)
        return "<script>\n" + body + "\n</script>"

    page = re.sub(r'<link rel="stylesheet" href="([^"]+)"\s*/?>', style, read(name))
    for file, mime in ASSETS.items():
        path = "assets/" + file
        page = page.replace(
            path,
            f"data:{mime};base64,"
            + base64.b64encode((ROOT / path).read_bytes()).decode(),
        )
    return re.sub(r'<script src="([^"]+)"></script>', script, page)


def pack(output):
    pages = {name: standalone(name) for name in ("collections.html", "huajian.html")}
    data = json.dumps(pages, ensure_ascii=False).replace("<", r"\u003c")
    viewer = f"<script>globalThis.offlinePages = {data};</script>"
    files = [
        ROOT / "data/LICENSE",
        ROOT / "assets/OFL.txt",
        *sorted((ROOT / "licenses").glob("*.txt")),
    ]
    notices = "\n\n".join(str(f.relative_to(ROOT)) + "\n" + read(f) for f in files)
    viewer += (
        '<template id="licenses"><pre>' + html.escape(notices) + "</pre></template>"
    )
    main = standalone("index.html")
    before, end, after = main.rpartition("</body>")
    output.write_text(before + viewer + end + after, encoding="utf-8")
    print(output, output.stat().st_size, "bytes")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "output", type=Path, nargs="?", default=Path("poetry-seeker.html")
    )
    pack(parser.parse_args().output)

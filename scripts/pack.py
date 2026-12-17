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


# Keep the secondary applications in their own global scope and leave the
# current analysis mounted when switching back from a free-text search.
VIEWER = """
<style>
body:has(#reader[open]) { overflow:hidden }
#reader[open] { display:flex; flex-direction:column; width:100%; height:100%;
  max-width:none; max-height:none; border:0; border-radius:0; padding:0; background:#faf9f2 }
#reader iframe { width:100%; flex:1; border:0 }
#reader button { color:#fff; padding:8px; background:#23594c }
</style>
<dialog id="reader">
  <button type="button">← 返回当前研究</button>
  <iframe title="诗语寻踪扩展阅读"></iframe>
</dialog>
<script>
(() => {
  const other = __SUBPAGES__;
  const dialog = document.querySelector('#reader');
  const frame = dialog.querySelector('iframe');
  dialog.querySelector('button').onclick = () => dialog.close();
  function connect(doc) {
    doc.querySelectorAll('a[href$=".html"]').forEach(link => {
      link.onclick = e => {
        e.preventDefault();
        const name = link.getAttribute('href');
        if (name === 'index.html') return dialog.close();
        if (!dialog.open) dialog.showModal();
        frame.srcdoc = other[name];
      };
    });
  }
  frame.onload = () => connect(frame.contentDocument);
  connect(document);
})();
</script>
"""


def pack(output):
    pages = {name: standalone(name) for name in ("collections.html", "huajian.html")}
    viewer = VIEWER.replace(
        "__SUBPAGES__", json.dumps(pages, ensure_ascii=False).replace("<", r"\u003c")
    )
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

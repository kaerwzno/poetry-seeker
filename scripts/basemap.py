"""Natural Earth 1:50m land, lakes and rivers. Pass a folder containing the three upstream GeoJSON files."""

import json, sys
from pathlib import Path
from shapely.geometry import shape, box

source = Path(sys.argv[1])
clip = box(99, 17, 126, 41)


def paths(geom):
    if geom.is_empty:
        return
    if geom.geom_type == "Polygon":
        yield from paths(geom.exterior)
        for ring in geom.interiors:
            yield from paths(ring)
    elif geom.geom_type in ("LineString", "LinearRing"):
        yield "M" + " ".join(
            f"{(x-100)*34:.1f},{(40-y)*40:.1f}" for x, y in geom.coords
        )
    elif hasattr(geom, "geoms"):
        for g in geom.geoms:
            yield from paths(g)


output = {}
for kind in ("land", "rivers_lake_centerlines", "lakes"):
    layer = json.loads((source / f"ne_50m_{kind}.geojson").read_text())
    for item in layer["features"]:
        if not item["geometry"]:
            continue
        g = shape(item["geometry"])
        if not clip.intersects(g):
            continue
        key = (
            "major"
            if item["properties"].get("name")
            in ("Huang", "Yangtze", "Chang Jiang", "Jinsha")
            else kind
        )
        output[key] = output.get(key, "") + "".join(
            paths(clip.intersection(g).simplify(0.015))
        )
dest = Path(__file__).resolve().parents[1] / "generated/geography.js"
dest.write_text("globalThis.geography = " + json.dumps(output) + ";\n")

"""Export matching background art, floor polygons and interaction targets."""

import json
import os

from model import (
    DATA,
    OUT,
    ROOT,
    H,
    S,
    W,
    bpy,
    effects,
    floor,
    nodes,
    obstacles,
    scene_id,
    spawn,
    stairs,
    yard,
)
from PIL import Image
from rooms import build
from sky import backdrop

if scene_id == "hub":
    yard()
else:
    build(scene_id)
data = {
    "walkable": floor,
    "obstacles": obstacles,
    "stairs": stairs,
    "spawnPoints": spawn,
    "points": nodes,
    "effects": sorted(effects, key=lambda item: item[0]),
}
target = DATA / (scene_id + ".json")
source = json.dumps(data, indent=2) + "\n"
if not target.exists() or target.read_text() != source:
    target.write_text(source)
if not os.getenv("MAPS_ONLY"):
    tmp = ROOT / "output/playwright/sky"
    tmp.mkdir(parents=True, exist_ok=True)
    S.render.filepath = str(tmp / (scene_id + "-alpha.png"))
    bpy.ops.render.render(write_still=True)
    image = Image.open(S.render.filepath).convert("RGBA")
    canvas = backdrop(scene_id, W, H, image)
    canvas.convert("RGB").save(OUT / (scene_id + ".webp"), quality=94, method=6)
    canvas.thumbnail((320, 180))
    canvas.convert("RGB").save(OUT / (scene_id + "-thumb.webp"), quality=85)

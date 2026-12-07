"""
Builds the simple house shown for developers with zero public commits.

Run headless:
    blender --background --python tools/blender/build_hut.py

Outputs
    game/assets/hutModels.json    geometry the engine loads synchronously
    tools/blender/out/hut.glb     same model for previewing in any glTF viewer
    tools/blender/out/hut_*.png   rendered previews

Blender is Z-up with the door facing -Y; export converts to engine space
(Y-up, door facing +Z). Origin sits at ground level in the middle of the hut.
About 0.9 wide and 0.8 tall; the engine scales it to the plot.

Parts
    hut    flat-shaded plain house: foundation, walls, pitched roof, door
    glow   emissive window pane so it can light up at night
"""

import json
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import (  # noqa: E402
    OUT_DIR,
    ROOT,
    PartBuilder,
    export_glb,
    hex_to_linear,
    mesh_to_dict,
)

OUT_JSON = os.path.join(ROOT, "game", "assets", "hutModels.json")

WALL_W, WALL_D, WALL_H = 0.78, 0.6, 0.42  # width (x), depth (y), height (z)
FOUNDATION = 0.05

WALL = "#cdbb9e"
WALL_DARK = "#a8957a"
ROOF = "#8c5b45"
ROOF_DARK = "#6b4535"
STONE = "#8f877b"
WOOD = "#5b3a26"
LIGHT = "#fde68a"


def gable_roof(pb, color):
    """Simple pitched roof with a small overhang; ridge runs along X."""
    w, d = WALL_W / 2 + 0.07, WALL_D / 2 + 0.07
    z0 = FOUNDATION + WALL_H
    ridge = z0 + 0.3
    pts = [
        (-w, -d, z0), (w, -d, z0), (w, d, z0), (-w, d, z0),
        (-w, 0, ridge), (w, 0, ridge),
    ]
    verts = [pb.bm.verts.new(p) for p in pts]
    ret = bmesh.ops.convex_hull(pb.bm, input=verts)
    faces = [g for g in ret["geom"] if isinstance(g, bmesh.types.BMFace)]
    rgba = hex_to_linear(color)
    for f in faces:
        for loop in f.loops:
            loop[pb.layer] = rgba
    # Slab under the roof edge so it reads as a thin sheet with an overhang
    pb.box((0, 0, z0 - 0.015), (2 * w, 2 * d, 0.03), ROOF_DARK)


def build_hut():
    h = PartBuilder()
    # Low stone foundation and plain walls (door faces -Y)
    h.box((0, 0, FOUNDATION / 2), (WALL_W + 0.06, WALL_D + 0.06, FOUNDATION), STONE)
    h.box((0, 0, FOUNDATION + WALL_H / 2), (WALL_W, WALL_D, WALL_H), WALL)
    # Slightly darker lower wall to look weathered
    h.box((0, 0, FOUNDATION + 0.05), (WALL_W + 0.012, WALL_D + 0.012, 0.1), WALL_DARK)
    gable_roof(h, ROOF)
    # Door on the front, a single side window frame
    front = -WALL_D / 2
    h.box((-0.12, front - 0.008, FOUNDATION + 0.15), (0.16, 0.025, 0.3), WOOD)
    h.box((0.2, front - 0.006, FOUNDATION + 0.24), (0.15, 0.02, 0.13), WOOD)
    return h


def build_glow():
    g = PartBuilder()
    # Window pane (warm light) just in front of the frame
    g.box((0.2, -WALL_D / 2 - 0.018, FOUNDATION + 0.24), (0.105, 0.012, 0.085), LIGHT)
    return g


def render_preview():
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.light = "STUDIO"
    scene.display.shading.color_type = "VERTEX"
    scene.render.resolution_x = 1000
    scene.render.resolution_y = 700
    scene.world = bpy.data.worlds.new("w")
    scene.world.color = (0.55, 0.62, 0.7)
    cam_data = bpy.data.cameras.new("cam")
    cam = bpy.data.objects.new("cam", cam_data)
    bpy.context.collection.objects.link(cam)
    scene.camera = cam
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 1.7
    for name, loc in (("front34", (2.6, -3.4, 2.2)), ("back34", (-2.6, 3.4, 2.2))):
        cam.location = loc
        direction = Vector((0.0, 0.0, 0.3)) - cam.location
        cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.join(OUT_DIR, f"hut_{name}.png")
        bpy.ops.render.render(write_still=True)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)

    parts = {
        "hut": build_hut().to_object("hut_body", smooth=False),
        "glow": build_glow().to_object("hut_glow", smooth=False),
    }
    data = {name: mesh_to_dict(obj) for name, obj in parts.items()}
    with open(OUT_JSON, "w") as fh:
        json.dump(data, fh, separators=(",", ":"))

    export_glb(list(parts.values()), "hut")
    render_preview()
    print("Triangles:", {k: len(v["positions"]) // 9 for k, v in data.items()})
    print("Wrote", OUT_JSON)


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print("BUILD FAILED:", exc, file=sys.stderr)
        raise

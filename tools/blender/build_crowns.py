"""
Builds the floating crowns shown above the top-10 towers.

Run headless:
    blender --background --python tools/blender/build_crowns.py

Outputs
    game/assets/crownModels.json    geometry the engine loads synchronously
    tools/blender/out/crowns.glb    all crowns side by side for any glTF viewer
    tools/blender/out/crowns_*.png  rendered previews

Models
    crown1   rank 1: eight-point crown, crossed arches, orb and cross, jewelled band
    crown2   rank 2: six points with crossed arches and an orb
    crown3   rank 3: circlet with six trefoil points and a floating core gem
    beacon   ranks 4-10: halo ring with four prongs and a tall faceted gem

Each model is split in three meshes so the engine can give them their own materials:
    metal   white vertex colours, tinted by the rank's metal colour (gold / silver / bronze)
    gem     white vertex colours, tinted by the rank's gem colour and drawn emissive
    velvet  fixed vertex colours for the crown's cushion lining (crowns 1-3 only)

Blender is Z-up; export converts to engine space (Y-up). The origin is the centre of the
band and the crown is about 3.4 wide, matching the old cylinder-and-cones crown it replaces.
"""

import json
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import OUT_DIR, ROOT, PartBuilder, export_glb, mesh_to_dict  # noqa: E402

OUT_JSON = os.path.join(ROOT, "game", "assets", "crownModels.json")

WHITE = "#ffffff"
VELVET = {"crown1": "#9b1b30", "crown2": "#1e3a8a", "crown3": "#14532d"}

BAND_R = 1.62
BAND_H = 0.7
BAND_TOP = BAND_H / 2


class Crown:
    def __init__(self):
        self.metal = PartBuilder()
        self.gem = PartBuilder()
        self.velvet = PartBuilder()


def polar(r, angle, z):
    return (r * math.cos(angle), r * math.sin(angle), z)


def band(c, gem_count, rim_gems=True):
    """Hollow jewelled band with raised rims top and bottom."""
    c.metal.ring((0, 0, 0), BAND_R, BAND_R - 0.14, BAND_H, WHITE, segments=24)
    for z in (-BAND_TOP, BAND_TOP):
        c.metal.ring((0, 0, z), BAND_R + 0.07, BAND_R - 0.16, 0.12, WHITE, segments=24)
    for k in range(gem_count):
        a = 2 * math.pi * k / gem_count
        c.gem.blob(polar(BAND_R + 0.05, a, 0), 0.17, WHITE, scale=(1, 1, 1.35), subdivisions=1)
        if rim_gems:
            # small studs between the gems
            b = a + math.pi / gem_count
            c.metal.blob(polar(BAND_R + 0.07, b, 0), 0.06, WHITE, subdivisions=1)


def point(c, angle, height, radius=0.34, tip_gem=0.14):
    """Pyramid point rising from the band with a gem on its tip."""
    base = BAND_TOP + 0.02
    c.metal.cylinder(
        polar(BAND_R - 0.02, angle, base + height / 2), radius, height, WHITE, segments=4, top_ratio=0.12
    )
    c.gem.blob(polar(BAND_R - 0.02, angle, base + height + 0.06), tip_gem, WHITE, subdivisions=1)


def trefoil_point(c, angle, height):
    """Three-lobed fleur-de-lis style point for the lower-ranked circlet."""
    base = BAND_TOP + 0.02
    r = BAND_R - 0.02
    c.metal.cylinder(polar(r, angle, base + height * 0.35), 0.2, height * 0.7, WHITE, segments=4, top_ratio=0.5)
    tangent = angle + math.pi / 2
    for off in (-1, 0, 1):
        px = r * math.cos(angle) + off * 0.2 * math.cos(tangent)
        py = r * math.sin(angle) + off * 0.2 * math.sin(tangent)
        lobe_h = 0.46 if off == 0 else 0.3
        c.metal.blob((px, py, base + height * 0.72 + lobe_h / 2), 0.15, WHITE, scale=(1, 1, lobe_h / 0.3 * 0.9), subdivisions=1)
    c.gem.blob(polar(r, angle, base + height * 0.52), 0.12, WHITE, subdivisions=1)


def arches(c, peak, count=2, segments=14, thickness=0.085):
    """Crossed arches of metal that rise from the band and meet above the centre."""
    for k in range(count):
        rot = k * math.pi / count
        prev = None
        for i in range(segments + 1):
            t = math.pi * i / segments
            x = BAND_R * 0.94 * math.cos(t)
            z = BAND_TOP + (peak - BAND_TOP) * math.sin(t) ** 0.85
            p = (x * math.cos(rot), x * math.sin(rot), z)
            if prev is not None:
                c.metal.rod(prev, p, thickness, WHITE, segments=5)
            prev = p
    # pearls where the arches leave the band
    for k in range(count * 2):
        a = k * math.pi / count
        c.gem.blob(polar(BAND_R * 0.94, a, BAND_TOP + 0.05), 0.11, WHITE, subdivisions=1)


def velvet_cap(c, key, peak):
    """Cushion lining visible between the arches."""
    c.velvet.sphere(
        (0, 0, BAND_TOP - 0.05),
        BAND_R * 0.9,
        VELVET[key],
        scale=(1, 1, (peak - BAND_TOP - 0.1) / (BAND_R * 0.9)),
        u=16,
        v=8,
    )
    # sphere centred on the band, so drop the lower half below the rim
    for v in c.velvet.bm.verts:
        if v.co.z < BAND_TOP - 0.05:
            v.co.z = BAND_TOP - 0.05


def orb_and_cross(c, peak, cross=True):
    c.metal.sphere((0, 0, peak + 0.2), 0.3, WHITE, u=10, v=6)
    c.metal.cylinder((0, 0, peak + 0.5), 0.22, 0.1, WHITE, segments=10)
    if cross:
        c.metal.box((0, 0, peak + 0.95), (0.15, 0.15, 0.7), WHITE)
        c.metal.box((0, 0, peak + 1.05), (0.5, 0.15, 0.15), WHITE)
        c.gem.blob((0, 0, peak + 1.0), 0.1, WHITE, subdivisions=1)
    else:
        c.gem.blob((0, 0, peak + 0.62), 0.2, WHITE, scale=(1, 1, 1.3), subdivisions=1)


def halo(c, z=-0.3):
    c.metal.ring((0, 0, z), 2.38, 2.2, 0.1, WHITE, segments=28)


def crown1():
    c = Crown()
    peak = 1.7
    band(c, 8)
    for k in range(8):
        point(c, 2 * math.pi * k / 8, 1.05 if k % 2 == 0 else 0.7, radius=0.36)
    arches(c, peak)
    velvet_cap(c, "crown1", peak)
    orb_and_cross(c, peak, cross=True)
    halo(c)
    return c


def crown2():
    c = Crown()
    peak = 1.45
    band(c, 6)
    for k in range(6):
        point(c, 2 * math.pi * k / 6, 0.95 if k % 2 == 0 else 0.65, radius=0.34)
    arches(c, peak)
    velvet_cap(c, "crown2", peak)
    orb_and_cross(c, peak, cross=False)
    halo(c)
    return c


def crown3():
    c = Crown()
    band(c, 6, rim_gems=False)
    for k in range(6):
        trefoil_point(c, 2 * math.pi * k / 6, 1.0)
    # floating core gem above the circlet, like the original marker
    c.gem.blob((0, 0, 0.85), 0.5, WHITE, scale=(0.8, 0.8, 1.25), subdivisions=1)
    halo(c)
    return c


def beacon():
    c = Crown()
    c.metal.ring((0, 0, 0), 1.5, 1.28, 0.2, WHITE, segments=24)
    for k in range(4):
        a = 2 * math.pi * k / 4 + math.pi / 4
        c.metal.rod(polar(1.4, a, 0.1), polar(0.45, a, 0.95), 0.07, WHITE, segments=5)
        c.gem.blob(polar(1.4, a, 0.16), 0.13, WHITE, subdivisions=1)
    c.gem.sphere((0, 0, 0.7), 0.42, WHITE, scale=(0.8, 0.8, 1.7), u=6, v=5)
    return c


MODELS = {"crown1": crown1, "crown2": crown2, "crown3": crown3, "beacon": beacon}
GLTF_X = {"crown1": -6, "crown2": -2, "crown3": 2, "beacon": 6}


def render_previews():
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.light = "STUDIO"
    scene.display.shading.color_type = "VERTEX"
    scene.render.resolution_x = 1600
    scene.render.resolution_y = 700
    scene.world = bpy.data.worlds.new("w")
    scene.world.color = (0.2, 0.25, 0.32)
    cam_data = bpy.data.cameras.new("cam")
    cam = bpy.data.objects.new("cam", cam_data)
    bpy.context.collection.objects.link(cam)
    scene.camera = cam
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 15.5
    for name, loc in (("front34", (0, -14, 9)), ("side", (0, -16, 1.5))):
        cam.location = Vector(loc)
        direction = Vector((0, 0, 0.6)) - cam.location
        cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.join(OUT_DIR, f"crowns_{name}.png")
        bpy.ops.render.render(write_still=True)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)

    data, objects = {}, []
    for name, build in MODELS.items():
        crown = build()
        data[name] = {}
        for part in ("metal", "gem", "velvet"):
            obj = getattr(crown, part).to_object(f"{name}_{part}", smooth=False)
            data[name][part] = mesh_to_dict(obj)
            objects.append((name, obj))

    with open(OUT_JSON, "w") as fh:
        json.dump(data, fh, separators=(",", ":"))

    for name, obj in objects:
        obj.location.x = GLTF_X[name]
    export_glb([o for _, o in objects], "crowns")
    render_previews()

    tris = {k: sum(len(p["positions"]) // 9 for p in v.values()) for k, v in data.items()}
    print("Triangles:", tris)
    print("Wrote", OUT_JSON)


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print("BUILD FAILED:", exc, file=sys.stderr)
        raise

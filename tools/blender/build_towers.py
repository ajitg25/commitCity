"""
Builds the architectural details for developer towers.

Run headless:
    blender --background --python tools/blender/build_towers.py

Outputs
    game/assets/towerModels.json    geometry the engine loads synchronously
    tools/blender/out/towers.glb    all parts laid out side by side for any glTF viewer
    tools/blender/out/towers_*.png  rendered previews

The tower shaft stays procedural in the engine (its height is continuous per developer),
so only parts that can keep a fixed shape are authored here:

    crownLow   tiers 1-2 rooftop: parapet, stair bulkhead, water tank, AC units
    crownMid   tier 3 stepped crown with a lit band
    crownHigh  tiers 4-5 colonnade crown with a lit ring and top tier
    spire3/4/5 antenna mast per tier: tapered base, lattice legs, dishes, beacon
    entrance   lobby door with a canopy, columns and a lit doorway
    fins       vertical fins and corner piers wrapped around a box shaft

Every model is split into three meshes so the engine can colour them separately:
    body    fixed vertex colours (neutral concrete / metal)
    accent  white vertex colours, tinted per tower with the developer's accent colour
    glow    emissive, drawn unlit so it stays bright at night

Blender is Z-up with the front facing -Y; export converts to engine space (Y-up, front +Z).
Crowns, entrance and fins are modelled in a unit footprint (x, y in -0.5..0.5) and stretched
to the tower in the engine. Spires use absolute engine units, origin at the base.
"""

import json
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import OUT_DIR, ROOT, PartBuilder, export_glb, mesh_to_dict  # noqa: E402

OUT_JSON = os.path.join(ROOT, "game", "assets", "towerModels.json")

CONCRETE = "#aeb6c2"
CONCRETE_DARK = "#7b8494"
METAL = "#5d6675"
GLASS_DARK = "#2f3b4d"
ACCENT = "#ffffff"
WARM = "#fff1b8"
COOL = "#a5e3ff"
BEACON = "#ff3b30"


class Model:
    """The three meshes (body / accent / glow) that make up one tower part."""

    def __init__(self):
        self.body = PartBuilder()
        self.accent = PartBuilder()
        self.glow = PartBuilder()


# ---------------------------------------------------------------- crowns --------------------

def crown_low():
    """Tier 1-2 rooftop, 0.65 tall."""
    m = Model()
    m.body.box((0, 0, 0.05), (1.0, 1.0, 0.1), CONCRETE_DARK)
    # parapet walls (hollow so the roof clutter reads) with a tinted cap
    t, z0, ph = 0.05, 0.1, 0.13
    for cx, cy, sx, sy in (
        (0, -0.5 + t / 2, 1.0, t),
        (0, 0.5 - t / 2, 1.0, t),
        (-0.5 + t / 2, 0, t, 1.0 - 2 * t),
        (0.5 - t / 2, 0, t, 1.0 - 2 * t),
    ):
        m.body.box((cx, cy, z0 + ph / 2), (sx, sy, ph), CONCRETE)
        m.accent.box((cx, cy, z0 + ph + 0.015), (sx + 0.01, sy + 0.01, 0.03), ACCENT)
    m.body.box((0, 0, z0 + 0.01), (1.0 - 2 * t, 1.0 - 2 * t, 0.02), METAL)
    # stair bulkhead with a door
    m.body.box((-0.22, 0.2, 0.26), (0.26, 0.24, 0.3), CONCRETE)
    m.body.box((-0.22, 0.2, 0.43), (0.29, 0.27, 0.04), CONCRETE_DARK)
    m.body.box((-0.22, 0.2 - 0.121, 0.2), (0.08, 0.02, 0.14), METAL)
    # water tank on legs
    for lx, ly in ((-0.07, -0.07), (0.07, -0.07), (-0.07, 0.07), (0.07, 0.07)):
        m.body.rod((0.22 + lx, -0.2 + ly, 0.12), (0.22 + lx * 0.8, -0.2 + ly * 0.8, 0.3), 0.012, METAL, 5)
    m.body.cylinder((0.22, -0.2, 0.4), 0.11, 0.2, "#8a6f55", segments=10)
    m.body.cylinder((0.22, -0.2, 0.52), 0.115, 0.04, CONCRETE_DARK, segments=10, top_ratio=0.2)
    # rooftop AC units with fans
    for ax, ay in ((0.18, 0.28), (-0.2, -0.28), (0.3, 0.02)):
        m.body.box((ax, ay, 0.19), (0.18, 0.13, 0.12), "#c3cad4")
        m.body.cylinder((ax, ay, 0.255), 0.045, 0.012, METAL, segments=8)
    m.body.rod((-0.28, 0.26, 0.45), (-0.28, 0.26, 0.64), 0.008, METAL, 4)
    m.glow.box((-0.22, 0.2 - 0.132, 0.24), (0.03, 0.01, 0.03), BEACON)
    return m


def crown_mid():
    """Tier 3 stepped crown, 0.65 tall."""
    m = Model()
    m.body.box((0, 0, 0.05), (1.0, 1.0, 0.1), CONCRETE_DARK)
    m.body.box((0, 0, 0.21), (0.82, 0.82, 0.22), GLASS_DARK)
    m.body.box((0, 0, 0.42), (0.6, 0.6, 0.2), GLASS_DARK)
    m.accent.box((0, 0, 0.1 + 0.012), (0.9, 0.9, 0.024), ACCENT)
    m.accent.box((0, 0, 0.535), (0.68, 0.68, 0.04), ACCENT)
    for sx in (-1, 1):
        for sy in (-1, 1):
            m.body.box((sx * 0.405, sy * 0.405, 0.22), (0.05, 0.05, 0.24), CONCRETE)
            m.body.box((sx * 0.295, sy * 0.295, 0.43), (0.045, 0.045, 0.22), CONCRETE)
    m.glow.box((0, 0, 0.22), (0.835, 0.835, 0.035), WARM)
    m.glow.box((0, 0, 0.44), (0.615, 0.615, 0.03), COOL)
    m.body.box((0, 0, 0.6), (0.3, 0.3, 0.1), CONCRETE)
    return m


def crown_high():
    """Tier 4-5 colonnade crown, 1.23 tall."""
    m = Model()
    m.body.box((0, 0, 0.06), (1.0, 1.0, 0.12), CONCRETE_DARK)
    m.accent.box((0, 0, 0.12 + 0.012), (0.94, 0.94, 0.024), ACCENT)
    # slender columns around a glass core
    m.body.box((0, 0, 0.58), (0.54, 0.54, 0.92), GLASS_DARK)
    ring = [(-0.4 + 0.2 * i, s) for i in range(5) for s in (-1, 1)]
    for p, s in ring:
        m.body.box((p, s * 0.42, 0.37), (0.045, 0.045, 0.5), CONCRETE)
        m.body.box((s * 0.42, p, 0.37), (0.045, 0.045, 0.5), CONCRETE)
    m.accent.box((0, 0, 0.64), (0.96, 0.96, 0.05), ACCENT)
    m.body.box((0, 0, 0.605), (0.9, 0.9, 0.03), CONCRETE_DARK)
    m.glow.box((0, 0, 0.665), (0.98, 0.98, 0.022), WARM)
    m.glow.box((0, 0, 0.9), (0.57, 0.57, 0.03), COOL)
    m.body.box((0, 0, 1.0), (0.4, 0.4, 0.16), CONCRETE)
    m.accent.box((0, 0, 1.115), (0.46, 0.46, 0.05), ACCENT)
    m.body.box((0, 0, 1.2), (0.22, 0.22, 0.11), METAL)
    return m


# ---------------------------------------------------------------- spires --------------------

def spire(height, legs_h, platforms, dish_scale):
    """Antenna mast: tapered base, four lattice legs, platforms with dishes, needle and beacon."""
    m = Model()
    base_r = 0.28
    m.body.cylinder((0, 0, 0.18), base_r, 0.36, CONCRETE_DARK, segments=8, top_ratio=0.62)
    m.accent.cylinder((0, 0, 0.375), 0.185, 0.04, ACCENT, segments=8)
    leg_bot, leg_top = 0.17, 0.04
    levels = [0.36 + (legs_h - 0.36) * i / 4 for i in range(5)]
    radii = [leg_bot + (leg_top - leg_bot) * i / 4 for i in range(5)]
    corners = [(1, 1), (-1, 1), (-1, -1), (1, -1)]
    for i in range(4):
        z0, z1, r0, r1 = levels[i], levels[i + 1], radii[i], radii[i + 1]
        for (sx, sy), (tx, ty) in zip(corners, corners[1:] + corners[:1]):
            m.body.rod((sx * r0, sy * r0, z0), (sx * r1, sy * r1, z1), 0.012, METAL, 4)
            # horizontal brace and diagonal cross-brace on each side
            m.body.rod((sx * r1, sy * r1, z1), (tx * r1, ty * r1, z1), 0.007, METAL, 4)
            m.body.rod((sx * r0, sy * r0, z0), (tx * r1, ty * r1, z1), 0.006, METAL, 4)
    # platforms with dishes
    for pz, ang in platforms:
        pr = radii[min(4, max(0, round((pz - 0.36) / max(legs_h - 0.36, 0.01) * 4)))] + 0.06
        m.body.cylinder((0, 0, pz), pr + 0.05, 0.03, CONCRETE, segments=8)
        for k in range(2):
            a = ang + k * math.pi
            dx, dy = math.cos(a), math.sin(a)
            m.body.rod((dx * pr, dy * pr, pz + 0.015), (dx * (pr + 0.1), dy * (pr + 0.1), pz + 0.06), 0.012, METAL, 4)
            m.accent.cylinder(
                (dx * (pr + 0.13), dy * (pr + 0.13), pz + 0.075),
                0.1 * dish_scale,
                0.025,
                ACCENT,
                segments=10,
                top_ratio=1.0,
            )
    # needle above the lattice
    top_beacon = height - 0.12
    m.body.rod((0, 0, legs_h), (0, 0, top_beacon), 0.022, METAL, 5, end_radius=0.01)
    m.accent.cylinder((0, 0, legs_h), 0.07, 0.05, ACCENT, segments=6)
    m.glow.blob((0, 0, top_beacon + 0.06), 0.075, BEACON, subdivisions=1)
    return m


# ---------------------------------------------------------------- entrance ------------------

def entrance():
    """Lobby door: stone plinth, framed lit doorway, canopy on two columns, side lanterns.

    Front faces -Y in Blender. x spans -0.5..0.5, y = 0 is the wall, z up to ~0.62.
    """
    m = Model()
    m.body.box((0, -0.14, 0.02), (1.0, 0.3, 0.04), CONCRETE_DARK)  # steps / plinth
    m.body.box((0, -0.3, 0.007), (0.7, 0.1, 0.014), CONCRETE)
    # door frame and panel
    m.body.box((0, -0.01, 0.27), (0.5, 0.05, 0.46), METAL)
    m.glow.box((0, -0.038, 0.26), (0.38, 0.012, 0.4), WARM)
    m.body.box((0, -0.045, 0.26), (0.012, 0.008, 0.4), METAL)  # door split
    # canopy slab with a tinted fascia, on two columns
    m.body.box((0, -0.19, 0.55), (0.9, 0.38, 0.05), CONCRETE)
    m.accent.box((0, -0.385, 0.55), (0.92, 0.025, 0.07), ACCENT)
    for sx in (-1, 1):
        m.body.box((sx * 0.4, -0.34, 0.27), (0.045, 0.045, 0.5), CONCRETE)
        m.body.box((sx * 0.4, -0.34, 0.03), (0.07, 0.07, 0.05), CONCRETE_DARK)
        m.glow.blob((sx * 0.45, -0.02, 0.4), 0.025, WARM, subdivisions=1)
    # planters
    for sx in (-1, 1):
        m.body.box((sx * 0.44, -0.12, 0.07), (0.1, 0.16, 0.1), "#8a6f55")
        m.body.blob((sx * 0.44, -0.12, 0.15), 0.065, "#5f9d5a", subdivisions=1)
    return m


# ---------------------------------------------------------------- facade fins ---------------

def fins():
    """Vertical fins and corner piers around a unit box shaft (stretches safely in height)."""
    m = Model()
    inset, depth = 0.5, 0.03
    positions = [-0.4, -0.2, 0.0, 0.2, 0.4]
    for p in positions:
        for s in (-1, 1):
            m.body.box((p, s * (inset + depth / 2 - 0.005), 0.5), (0.035, depth, 1.0), CONCRETE)
            m.body.box((s * (inset + depth / 2 - 0.005), p, 0.5), (depth, 0.035, 1.0), CONCRETE)
    for sx in (-1, 1):
        for sy in (-1, 1):
            m.body.box((sx * 0.5, sy * 0.5, 0.5), (0.06, 0.06, 1.01), CONCRETE_DARK)
    return m


# ---------------------------------------------------------------- build ---------------------

MODELS = {
    "crownLow": crown_low,
    "crownMid": crown_mid,
    "crownHigh": crown_high,
    "spire3": lambda: spire(2.8, 1.5, [(1.5, 0.3)], 0.8),
    "spire4": lambda: spire(5.2, 2.7, [(1.5, 0.3), (2.6, 1.2)], 1.0),
    "spire5": lambda: spire(7.8, 4.3, [(1.8, 0.3), (3.2, 1.2), (4.2, 2.1)], 1.25),
    "entrance": entrance,
    "fins": fins,
}


def render_previews(layout):
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.light = "STUDIO"
    scene.display.shading.color_type = "VERTEX"
    scene.render.resolution_x = 1400
    scene.render.resolution_y = 800
    scene.world = bpy.data.worlds.new("w")
    scene.world.color = (0.55, 0.62, 0.7)
    cam_data = bpy.data.cameras.new("cam")
    cam = bpy.data.objects.new("cam", cam_data)
    bpy.context.collection.objects.link(cam)
    scene.camera = cam
    cam_data.type = "ORTHO"

    def shot(name, target, scale, loc):
        cam_data.ortho_scale = scale
        cam.location = Vector(loc)
        direction = Vector(target) - cam.location
        cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.join(OUT_DIR, f"towers_{name}.png")
        bpy.ops.render.render(write_still=True)

    crowns = layout["crowns"]
    shot("crowns", (crowns, 0, 0.5), 7.5, (crowns + 5, -6, 4.5))
    shot("spires", (layout["spires"], 0, 2.6), 9.0, (layout["spires"] + 7, -9, 6))
    shot("entrance_fins", (layout["details"], 0, 0.5), 3.4, (layout["details"] + 2.4, -3.0, 2.2))


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)

    data = {}
    all_objects = []
    for name, build in MODELS.items():
        model = build()
        data[name] = {}
        for part in ("body", "accent", "glow"):
            obj = getattr(model, part).to_object(f"{name}_{part}", smooth=False)
            data[name][part] = mesh_to_dict(obj)
            all_objects.append((name, obj))

    with open(OUT_JSON, "w") as fh:
        json.dump(data, fh, separators=(",", ":"))

    # Lay the parts out side by side (after dumping the engine data) for the glb + previews
    x_by_group = {
        "crownLow": -4, "crownMid": -2, "crownHigh": 0,
        "spire3": 8, "spire4": 11, "spire5": 15,
        "entrance": 28, "fins": 30,
    }
    for name, obj in all_objects:
        obj.location.x = x_by_group[name]
        if name == "fins":
            obj.scale.z = 3.0
    layout = {"crowns": -2, "spires": 11, "details": 29}
    export_glb([o for _, o in all_objects], "towers")
    render_previews(layout)

    tris = {k: sum(len(p["positions"]) // 9 for p in v.values()) for k, v in data.items()}
    print("Triangles:", tris, "total", sum(tris.values()))
    print("Wrote", OUT_JSON)


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print("BUILD FAILED:", exc, file=sys.stderr)
        raise

"""
Builds the sponsor helicopter model.

Run headless:
    blender --background --python tools/blender/build_helicopter.py

Outputs
    game/assets/helicopterModels.json   geometry the engine loads synchronously
    tools/blender/out/helicopter.glb    same model for previewing in any glTF viewer
    tools/blender/out/helicopter_preview.png

Blender is Z-up with the nose pointing -Y. Export converts to engine space
(Y-up, nose +Z). Units match the engine's helicopter units (about 7 long with tail).

Parts
    fuselage   smooth lofted hull + tail boom, painted by height (white belly,
               amber waist stripe, blue upper)
    glass      canopy and side windows (translucent in the engine)
    details    smooth cowling, mast, exhausts, skids and struts
    hard       flat-shaded fin, stabiliser and lamp housings
    mainRotor  hub and four blades, origin on the rotor axis (spins about Z)
    tailRotor  hub and two blades, origin on the tail rotor axis (spins about X)
"""

import json
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import (  # noqa: E402
    OUT_DIR,
    ROOT,
    PartBuilder,
    export_glb,
    hex_to_linear,
    mesh_to_dict,
)

OUT_JSON = os.path.join(ROOT, "game", "assets", "helicopterModels.json")

# Shared with game/entities/SponsorHelicopter.ts (engine = (x, z, -y) of these)
MAIN_ROTOR_POS = (0.0, 0.1, 1.5)
TAIL_ROTOR_POS = (0.16, 4.3, 0.85)

BLUE = "#2563eb"
BLUE_DARK = "#1d4ed8"
WHITE = "#e8eef7"
AMBER = "#fbbf24"
DARK = "#1e293b"
BLACK = "#0f172a"

# (y, half-width, half-height, centre-z): nose (-y) to tail boom end (+y)
STATIONS = [
    (-2.05, 0.10, 0.09, 0.00),
    (-1.90, 0.34, 0.30, 0.02),
    (-1.60, 0.58, 0.52, 0.06),
    (-1.15, 0.78, 0.68, 0.10),
    (-0.55, 0.90, 0.78, 0.14),
    (0.15, 0.93, 0.82, 0.16),
    (0.80, 0.84, 0.74, 0.19),
    (1.35, 0.62, 0.56, 0.25),
    (1.85, 0.40, 0.38, 0.31),
    (2.50, 0.31, 0.31, 0.36),
    (3.20, 0.24, 0.24, 0.41),
    (3.85, 0.17, 0.18, 0.46),
    (4.35, 0.09, 0.11, 0.50),
]
RING = 28


def _catmull(p0, p1, p2, p3, t):
    t2, t3 = t * t, t * t * t
    return 0.5 * (
        2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3
    )


def smooth_stations(stations, steps=4):
    """Resample the hand-placed stations with a Catmull-Rom spline for a rounder hull."""
    out = []
    n = len(stations)
    for i in range(n - 1):
        a = stations[max(i - 1, 0)]
        b, c = stations[i], stations[i + 1]
        d = stations[min(i + 2, n - 1)]
        for k in range(steps):
            t = k / steps
            out.append(tuple(_catmull(a[j], b[j], c[j], d[j], t) for j in range(4)))
    out.append(stations[-1])
    # keep the sections positive and the y strictly increasing
    return [(y, max(w, 0.04), max(h, 0.04), zc) for y, w, h, zc in out]


SMOOTH_STATIONS = smooth_stations(STATIONS)


def interp_station(y):
    """Cross-section (half-width, half-height, centre-z) at a given y."""
    for a, b in zip(STATIONS, STATIONS[1:]):
        if a[0] <= y <= b[0]:
            t = (y - a[0]) / (b[0] - a[0])
            return tuple(a[i] + (b[i] - a[i]) * t for i in (1, 2, 3))
    last = STATIONS[-1]
    return last[1:]


def build_fuselage():
    pb = PartBuilder()
    bm = pb.bm
    rings = []
    for y, w, h, zc in SMOOTH_STATIONS:
        ring = []
        for i in range(RING):
            a = 2 * math.pi * i / RING
            ring.append(bm.verts.new((w * math.cos(a), y, zc + h * math.sin(a))))
        rings.append(ring)
    for r0, r1 in zip(rings, rings[1:]):
        for i in range(RING):
            j = (i + 1) % RING
            bm.faces.new((r0[i], r0[j], r1[j], r1[i]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])

    # Paint by height relative to the local cross-section centre
    layer = pb.layer
    white, amber, blue, blue2 = (hex_to_linear(c) for c in (WHITE, AMBER, BLUE, BLUE_DARK))
    for f in bm.faces:
        c = f.calc_center_median()
        w, h, zc = interp_station(max(STATIONS[0][0], min(STATIONS[-1][0], c.y)))
        rel = (c.z - zc) / max(h, 1e-3)
        if c.y > 1.9:  # tail boom: blue with a pale underside
            rgba = white if rel < -0.45 else blue
        elif rel < -0.62:
            rgba = white
        elif rel < -0.36:
            rgba = amber
        elif rel < 0.1:
            rgba = blue
        else:
            rgba = blue2
        for loop in f.loops:
            loop[layer] = rgba
    return pb


def make_glass(fuselage_bm):
    """Windshield and side windows: offset copies of selected fuselage faces."""
    bm = fuselage_bm.copy()
    keep = []
    for f in bm.faces:
        c = f.calc_center_median()
        w, h, zc = interp_station(max(STATIONS[0][0], min(STATIONS[-1][0], c.y)))
        rel = (c.z - zc) / max(h, 1e-3)
        windshield = -1.85 < c.y < -0.7 and 0.0 < rel < 0.78
        side = -0.45 < c.y < 0.95 and 0.1 < rel < 0.6 and abs(c.x) > 0.55 * w
        if windshield or side:
            keep.append(f)
    drop = [f for f in bm.faces if f not in keep]
    bmesh.ops.delete(bm, geom=drop, context="FACES")
    bm.normal_update()
    for v in bm.verts:
        v.co += v.normal * 0.02
    layer = bm.loops.layers.color.verify()
    glass = hex_to_linear("#7dd3fc")
    for f in bm.faces:
        for loop in f.loops:
            loop[layer] = glass
    return bm


def object_from_bm(bm, name, smooth):
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = smooth
    mesh.color_attributes.active_color = mesh.color_attributes["Col"]
    mesh.color_attributes.render_color_index = 0
    obj = bpy.data.objects.new(name, mesh)
    obj["smooth"] = smooth
    bpy.context.collection.objects.link(obj)
    return obj


def hull(pb, points, color):
    """Convex solid through the given points (used for the fin and stabiliser)."""
    verts = [pb.bm.verts.new(p) for p in points]
    ret = bmesh.ops.convex_hull(pb.bm, input=verts)
    faces = [g for g in ret["geom"] if isinstance(g, bmesh.types.BMFace)]
    rgba = hex_to_linear(color)
    for f in faces:
        for loop in f.loops:
            loop[pb.layer] = rgba


def build_details():
    d = PartBuilder()
    # Engine cowling sitting on the roof, with intake lip and twin exhausts
    d.sphere((0.0, 0.25, 0.98), 0.62, DARK, scale=(0.85, 1.35, 0.42), u=16, v=10)
    d.sphere((0.0, -0.45, 1.02), 0.3, BLACK, scale=(0.9, 0.6, 0.45), u=12, v=8)
    for sx in (-1, 1):
        d.rod((sx * 0.22, 0.95, 1.12), (sx * 0.22, 1.35, 1.2), 0.07, BLACK, segments=10, end_radius=0.09)
    # Rotor mast
    d.rod((MAIN_ROTOR_POS[0], MAIN_ROTOR_POS[1], 1.15), (MAIN_ROTOR_POS[0], MAIN_ROTOR_POS[1], MAIN_ROTOR_POS[2] - 0.05), 0.1, DARK, segments=12, end_radius=0.075)
    # Skids with upturned noses, struts and cross bar
    for sx in (-1, 1):
        x = sx * 0.78
        d.rod((x, -1.35, -1.12), (x, 1.35, -1.12), 0.06, DARK, segments=10)
        d.rod((x, -1.35, -1.12), (x, -1.75, -0.82), 0.06, DARK, segments=10)
        d.rod((x, 1.35, -1.12), (x, 1.5, -1.0), 0.06, DARK, segments=10)
        for y in (-0.55, 0.75):
            d.rod((sx * 0.55, y, -0.55), (x, y, -1.12), 0.05, DARK, segments=8)
    for y in (-0.55, 0.75):
        d.rod((-0.78, y, -1.12), (0.78, y, -1.12), 0.04, DARK, segments=8)
    # Antenna and belly sensor ball
    d.rod((0.0, 3.0, 0.62), (0.0, 3.15, 0.95), 0.02, DARK, segments=6)
    d.sphere((0.0, -1.35, -0.58), 0.16, "#475569", scale=(1.0, 1.0, 0.9), u=12, v=8)
    return d


def build_hard():
    h = PartBuilder()
    # Vertical fin, swept back, amber cap
    hull(
        h,
        [(sx * 0.04, y, z) for sx in (-1, 1) for y, z in ((3.55, 0.42), (4.35, 0.5), (4.5, 1.35), (4.18, 1.38))],
        BLUE,
    )
    hull(
        h,
        [(sx * 0.045, y, z) for sx in (-1, 1) for y, z in ((4.12, 1.1), (4.5, 1.1), (4.52, 1.38), (4.2, 1.4))],
        AMBER,
    )
    # Horizontal stabiliser
    hull(
        h,
        [(x, y, z) for x, y, z in (
            (-0.8, 3.95, 0.5), (-0.8, 4.25, 0.5), (0.8, 3.95, 0.5), (0.8, 4.25, 0.5),
            (-0.8, 3.95, 0.56), (-0.8, 4.25, 0.56), (0.8, 3.95, 0.56), (0.8, 4.25, 0.56),
            (-0.1, 3.5, 0.5), (0.1, 3.5, 0.5), (-0.1, 3.5, 0.58), (0.1, 3.5, 0.58),
        )],
        BLUE,
    )
    # Tail rotor gearbox and lamp housings
    h.box((0.1, 4.3, 0.85), (0.12, 0.18, 0.2), DARK)
    h.box((0.0, -1.0, -0.62), (0.32, 0.55, 0.06), "#fde68a")  # belly searchlight
    return h


def blade(pb, angle, length, width_root, width_tip, thick, color, tip_color, tip_len):
    """Tapered rotor blade along +X rotated by `angle` about Z (main rotor)."""
    ca, sa = math.cos(angle), math.sin(angle)

    def pt(x, y, z):
        return (x * ca - y * sa, x * sa + y * ca, z)

    root = 0.22
    split = length - tip_len
    for x0, x1, w0, w1, col in (
        (root, split, width_root, width_root * 0.88, color),
        (split, length, width_root * 0.88, width_tip, tip_color),
    ):
        hull(
            pb,
            [
                pt(x, sy * w / 2, sz * thick / 2)
                for x, w in ((x0, w0), (x1, w1))
                for sy in (-1, 1)
                for sz in (-1, 1)
            ],
            col,
        )


def build_main_rotor():
    r = PartBuilder()
    r.cylinder((0, 0, 0.0), 0.22, 0.16, DARK, segments=14)
    r.cylinder((0, 0, 0.1), 0.12, 0.08, "#475569", segments=10)
    for i in range(4):
        blade(r, i * math.pi / 2, 3.15, 0.26, 0.2, 0.04, "#1e293b", AMBER, 0.32)
    return r


def build_tail_rotor():
    """Origin on the axle; blades span Y/Z and spin about X."""
    t = PartBuilder()
    t.rod((-0.05, 0, 0), (0.05, 0, 0), 0.07, DARK, segments=10)
    for angle in (0.0, math.pi / 2):
        ca, sa = math.cos(angle), math.sin(angle)
        pts = []
        for r0, r1, w in ((0.08, 0.5, 0.11),):
            for rr, ww in ((r0, w), (r1, w * 0.75)):
                for sx in (-1, 1):
                    for sw in (-1, 1):
                        # Blade extends both ways along its radial axis
                        for sign in (-1, 1):
                            y = sign * rr * ca - sw * ww / 2 * sa
                            z = sign * rr * sa + sw * ww / 2 * ca
                            pts.append((sx * 0.015, y, z))
        hull(t, pts, "#0f172a")
    return t


def render_preview(objs):
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.light = "STUDIO"
    scene.display.shading.color_type = "VERTEX"
    scene.render.resolution_x = 1400
    scene.render.resolution_y = 700
    scene.world = bpy.data.worlds.new("w")
    scene.world.color = (0.55, 0.62, 0.7)
    cam_data = bpy.data.cameras.new("cam")
    cam = bpy.data.objects.new("cam", cam_data)
    bpy.context.collection.objects.link(cam)
    scene.camera = cam
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 11.5
    for name, loc, target in (
        ("front34", (7.0, -8.5, 4.5), (0.0, 1.2, 0.4)),
        ("side", (11.0, 1.2, 1.0), (0.0, 1.2, 0.4)),
        ("back34", (-7.5, 9.5, 4.0), (0.0, 1.2, 0.4)),
    ):
        cam.location = loc
        direction = Vector(target) - cam.location
        cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.join(OUT_DIR, f"helicopter_{name}.png")
        bpy.ops.render.render(write_still=True)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)

    fus = build_fuselage()
    glass_bm = make_glass(fus.bm)
    fuselage = object_from_bm(fus.bm, "heli_fuselage", True)
    glass = object_from_bm(glass_bm, "heli_glass", True)
    details = build_details().to_object("heli_details", smooth=True)
    hard = build_hard().to_object("heli_hard", smooth=False)
    main_rotor = build_main_rotor().to_object("heli_main_rotor", smooth=False)
    tail_rotor = build_tail_rotor().to_object("heli_tail_rotor", smooth=False)

    parts = {
        "fuselage": fuselage,
        "glass": glass,
        "details": details,
        "hard": hard,
        "mainRotor": main_rotor,
        "tailRotor": tail_rotor,
    }
    data = {name: mesh_to_dict(obj) for name, obj in parts.items()}
    with open(OUT_JSON, "w") as fh:
        json.dump(data, fh, separators=(",", ":"))

    # Place rotors on their axes for the preview / GLB
    main_rotor.location = MAIN_ROTOR_POS
    tail_rotor.location = TAIL_ROTOR_POS
    export_glb(list(parts.values()), "helicopter")
    render_preview(list(parts.values()))

    print("Triangles:", {k: len(v["positions"]) // 9 for k, v in data.items()})
    print("Wrote", OUT_JSON)


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print("BUILD FAILED:", exc, file=sys.stderr)
        raise

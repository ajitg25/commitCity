"""
Builds the founder airship model.

Run headless:
    blender --background --python tools/blender/build_blimp.py

Outputs
    game/assets/blimpModels.json    geometry the engine loads synchronously
    tools/blender/out/blimp.glb     same model for previewing in any glTF viewer
    tools/blender/out/blimp_*.png   rendered previews

Blender is Z-up with the nose pointing -Y; export converts to engine space
(Y-up, nose +Z). The engine wraps the model so the nose points along +X.

Parts
    envelope    smooth gas bag: amber hull, pale belly, sky-blue belt and rings
    fins        flat-shaded cruciform tail
    gondola     smooth cabin
    glass       windshield and side windows (translucent in the engine)
    details     smooth pylons, engine pods, mooring cone, landing wheel
    propeller   three-blade pusher prop, origin on its axle (spins about Y);
                the engine places one on each engine pod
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

OUT_JSON = os.path.join(ROOT, "game", "assets", "blimpModels.json")

NOSE_Y, TAIL_Y = -4.4, 4.8
RADIUS = 1.7
GONDOLA = (0.0, -0.1, -2.3)  # centre
GONDOLA_SIZE = (0.58, 1.55, 0.5)  # half-extents
POD_X, POD_Y, POD_Z = 0.95, 0.95, -2.28
PROP_Y = POD_Y + 0.55

AMBER = "#fbbf24"
AMBER_PALE = "#fde68a"
AMBER_DEEP = "#f59e0b"
SKY = "#38bdf8"
SKY_DEEP = "#0284c7"
NAVY = "#1e293b"
SLATE = "#475569"
WHITE = "#e2e8f0"


def envelope_radius(y):
    a = -NOSE_Y if y < 0 else TAIL_Y
    u = max(-1.0, min(1.0, y / a))
    return RADIUS * math.sqrt(max(0.0, 1.0 - u * u))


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
    verts = [pb.bm.verts.new(p) for p in points]
    ret = bmesh.ops.convex_hull(pb.bm, input=verts)
    faces = [g for g in ret["geom"] if isinstance(g, bmesh.types.BMFace)]
    rgba = hex_to_linear(color)
    for f in faces:
        for loop in f.loops:
            loop[pb.layer] = rgba


def build_envelope():
    pb = PartBuilder()
    bm = pb.bm
    ring_n, stations = 40, 56
    rings = []
    for i in range(stations + 1):
        phi = -math.pi / 2 + math.pi * i / stations
        a = -NOSE_Y if phi < 0 else TAIL_Y
        y = a * math.sin(phi)
        r = max(RADIUS * math.cos(phi), 0.03)
        ring = []
        for k in range(ring_n):
            ang = 2 * math.pi * k / ring_n
            ring.append(bm.verts.new((r * math.cos(ang), y, r * math.sin(ang))))
        rings.append(ring)
    for r0, r1 in zip(rings, rings[1:]):
        for k in range(ring_n):
            j = (k + 1) % ring_n
            bm.faces.new((r0[k], r0[j], r1[j], r1[k]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])

    amber, pale, deep, sky, skyd = (hex_to_linear(c) for c in (AMBER, AMBER_PALE, AMBER_DEEP, SKY, SKY_DEEP))
    for f in bm.faces:
        c = f.calc_center_median()
        r = max(envelope_radius(c.y), 0.05)
        up = c.z / r  # -1 belly .. +1 top
        if abs(c.y) < 0.2:
            rgba = sky  # belt
        elif abs(abs(c.y) - 2.1) < 0.1:
            rgba = skyd  # thin rings
        elif c.y < NOSE_Y + 0.55:
            rgba = sky  # nose cap
        elif c.y > TAIL_Y - 0.7:
            rgba = sky  # tail cone
        elif up < -0.55:
            rgba = pale
        elif up > 0.8:
            rgba = deep
        else:
            rgba = amber
        for loop in f.loops:
            loop[pb.layer] = rgba
    return pb


def build_fins():
    fb = PartBuilder()
    t = 0.035
    for alpha in (0, 90, 180, 270):
        a = math.radians(alpha)
        d = (math.cos(a), math.sin(a))  # radial direction in (x, z)
        n = (-math.sin(a), math.cos(a))  # thickness direction

        def pt(y, rad, side):
            return (d[0] * rad + n[0] * side * t, y, d[1] * rad + n[1] * side * t)

        pts = []
        for side in (-1, 1):
            pts += [
                pt(2.4, envelope_radius(2.4) * 0.92, side),
                pt(4.4, envelope_radius(4.4) * 0.7, side),
                pt(4.62, 2.45, side),
                pt(3.8, 2.4, side),
            ]
        hull(fb, pts, SKY_DEEP)
        # amber tip
        tip = []
        for side in (-1, 1):
            tip += [pt(3.8, 2.15, side * 1.3), pt(4.5, 2.2, side * 1.3), pt(4.62, 2.45, side * 1.3), pt(3.8, 2.4, side * 1.3)]
        hull(fb, tip, AMBER)
    return fb


def build_gondola():
    gb = PartBuilder()
    gb.sphere(GONDOLA, 1.0, WHITE, scale=GONDOLA_SIZE, u=24, v=14)
    bmesh.ops.recalc_face_normals(gb.bm, faces=gb.bm.faces[:])
    cx, cy, cz = GONDOLA
    sx, sy, sz = GONDOLA_SIZE
    white, navy, sky = (hex_to_linear(c) for c in (WHITE, NAVY, SKY))
    for f in gb.bm.faces:
        c = f.calc_center_median()
        rel = (c.z - cz) / sz
        rgba = navy if rel < -0.45 else (sky if -0.45 <= rel < -0.28 else white)
        for loop in f.loops:
            loop[gb.layer] = rgba
    return gb


def make_glass(gondola_bm):
    bm = gondola_bm.copy()
    cx, cy, cz = GONDOLA
    sx, sy, sz = GONDOLA_SIZE
    keep = []
    for f in bm.faces:
        c = f.calc_center_median()
        rel = (c.z - cz) / sz
        front = c.y < cy - 0.45 * sy and 0.05 < rel < 0.75
        side = abs(c.y - cy) < 0.6 * sy and 0.1 < rel < 0.6 and abs(c.x - cx) > 0.55 * sx
        if front or side:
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


def build_details():
    d = PartBuilder()
    gx, gy, gz = GONDOLA
    top = gz + GONDOLA_SIZE[2]
    # A-frame pylons joining gondola to the envelope belly
    for sx in (-1, 1):
        for y in (-0.75, 0.55):
            belly = -envelope_radius(y) + 0.12
            d.rod((sx * 0.5, y, belly), (sx * 0.28, y, top - 0.04), 0.06, NAVY, segments=8)
    # Engine pods with pusher mounts
    for sx in (-1, 1):
        x = sx * POD_X
        d.rod((sx * 0.4, POD_Y, POD_Z), (x, POD_Y, POD_Z), 0.05, NAVY, segments=8)
        d.sphere((x, POD_Y - 0.5, POD_Z), 0.17, SKY_DEEP, scale=(1.0, 1.4, 1.0), u=14, v=8)
        d.rod((x, POD_Y - 0.5, POD_Z), (x, POD_Y + 0.45, POD_Z), 0.17, SKY_DEEP, segments=14)
        d.sphere((x, POD_Y + 0.45, POD_Z), 0.17, NAVY, scale=(1.0, 0.7, 1.0), u=14, v=8)
        d.rod((x, POD_Y + 0.45, POD_Z), (x, PROP_Y, POD_Z), 0.05, SLATE, segments=8)
    # Mooring cone, top valve and landing wheel
    d.rod((0, NOSE_Y - 0.05, 0), (0, NOSE_Y - 0.4, 0), 0.07, NAVY, segments=10, end_radius=0.03)
    d.rod((0, TAIL_Y - 0.15, 0), (0, TAIL_Y + 0.05, 0), 0.05, NAVY, segments=8)
    d.cylinder((0, 0.9, RADIUS - 0.02), 0.2, 0.08, SLATE, segments=14)
    bottom = gz - GONDOLA_SIZE[2]
    d.rod((0, -0.3, bottom + 0.04), (0, -0.3, bottom - 0.2), 0.04, NAVY, segments=8)
    d.wheel((0, -0.3, bottom - 0.2), 0.12, 0.1, NAVY, segments=12)
    return d


def build_propeller():
    p = PartBuilder()
    p.sphere((0, -0.03, 0), 0.07, SLATE, u=10, v=6)
    for k in range(3):
        a = 2 * math.pi * k / 3
        ca, sa = math.cos(a), math.sin(a)
        pts = []
        for r, w in ((0.06, 0.12), (0.62, 0.08)):
            for sw in (-1, 1):
                for sy in (-1, 1):
                    x = r * ca - sw * w / 2 * sa
                    z = r * sa + sw * w / 2 * ca
                    pts.append((x, sy * 0.012, z))
        hull(p, pts, "#0f172a")
    return p


def render_preview():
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
    cam_data.ortho_scale = 13.5
    for name, loc, target in (
        ("front34", (9.0, -10.0, 3.0), (0.0, 0.2, -0.6)),
        ("side", (14.0, 0.2, -0.3), (0.0, 0.2, -0.6)),
        ("back34", (-9.0, 11.0, 2.0), (0.0, 0.2, -0.6)),
    ):
        cam.location = loc
        direction = Vector(target) - cam.location
        cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.join(OUT_DIR, f"blimp_{name}.png")
        bpy.ops.render.render(write_still=True)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)

    env = build_envelope()
    gondola_pb = build_gondola()
    glass_bm = make_glass(gondola_pb.bm)
    parts = {
        "envelope": object_from_bm(env.bm, "blimp_envelope", True),
        "fins": build_fins().to_object("blimp_fins", smooth=False),
        "gondola": object_from_bm(gondola_pb.bm, "blimp_gondola", True),
        "glass": object_from_bm(glass_bm, "blimp_glass", True),
        "details": build_details().to_object("blimp_details", smooth=True),
        "propeller": build_propeller().to_object("blimp_propeller", smooth=False),
    }
    data = {name: mesh_to_dict(obj) for name, obj in parts.items()}
    with open(OUT_JSON, "w") as fh:
        json.dump(data, fh, separators=(",", ":"))

    # Preview/GLB: place a propeller on each pod
    parts["propeller"].location = (POD_X, PROP_Y, POD_Z)
    twin = parts["propeller"].copy()
    twin.location = (-POD_X, PROP_Y, POD_Z)
    bpy.context.collection.objects.link(twin)
    export_glb(list(parts.values()) + [twin], "blimp")
    render_preview()

    print("Triangles:", {k: len(v["positions"]) // 9 for k, v in data.items()})
    print("Wrote", OUT_JSON)


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print("BUILD FAILED:", exc, file=sys.stderr)
        raise

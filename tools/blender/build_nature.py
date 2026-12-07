"""
Builds the low-poly trees, plaza fountain, street light and clouds used by the city.

Run headless:
    blender --background --python tools/blender/build_nature.py

Outputs
    game/assets/natureModels.json    geometry the engine loads synchronously
    tools/blender/out/trees.glb, fountain.glb, nature_preview.png

Trees are split into a fixed-colour `trunk` and a `foliage` part that the engine
tints per instance. Vertex colours on the foliage are light-to-dark greys so each
canopy keeps some depth once tinted green. The fountain is split into `stone`
(vertex coloured), `water` and `spray` so each can use its own material.

Blender is Z-up; export converts to the engine's Y-up space. Origin is at ground level.
"""

import json
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import OUT_DIR, ROOT, PartBuilder, export_glb, mesh_to_dict  # noqa: E402

OUT_JSON = os.path.join(ROOT, "game", "assets", "natureModels.json")
WHITE = "#ffffff"


# --------------------------------------------------------------------------
# Trees
# --------------------------------------------------------------------------
def build_oak():
    """Broad, lumpy canopy built from overlapping blobs (about 3.9 units tall)."""
    trunk = PartBuilder()
    trunk.cylinder((0, 0, 0.1), 0.4, 0.3, WHITE, segments=6, top_ratio=0.7)  # root flare
    trunk.cylinder((0, 0, 0.85), 0.27, 1.5, WHITE, segments=6, top_ratio=0.75)
    # Two branch stubs reaching into the canopy
    trunk.cylinder((0.3, 0, 1.75), 0.1, 0.7, WHITE, segments=5)
    trunk.cylinder((-0.28, 0.1, 1.7), 0.1, 0.6, WHITE, segments=5)

    foliage = PartBuilder()
    foliage.blob((0.0, 0.0, 2.55), 1.35, "#ffffff", scale=(1.0, 1.0, 0.88))
    foliage.blob((0.1, -0.1, 3.2), 0.9, "#ffffff")
    foliage.blob((-0.9, 0.15, 2.2), 1.0, "#ececec")
    foliage.blob((0.85, 0.35, 2.3), 0.95, "#f3f3f3")
    foliage.blob((-0.1, -0.85, 2.15), 0.9, "#e6e6e6")
    foliage.blob((0.2, 0.85, 2.4), 0.9, "#eeeeee")
    return trunk.to_object("oak_trunk"), foliage.to_object("oak_foliage")


def build_pine():
    """Four stacked cone tiers over a short trunk (about 4.6 units tall)."""
    trunk = PartBuilder()
    trunk.cylinder((0, 0, 0.1), 0.3, 0.3, WHITE, segments=6, top_ratio=0.7)
    trunk.cylinder((0, 0, 0.65), 0.2, 1.1, WHITE, segments=6, top_ratio=0.8)

    foliage = PartBuilder()
    tiers = [
        (1.45, 1.5, 1.45, "#e2e2e2"),
        (1.15, 1.4, 2.3, "#ebebeb"),
        (0.82, 1.3, 3.15, "#f4f4f4"),
        (0.48, 1.3, 3.95, "#ffffff"),
    ]
    for radius, depth, z, color in tiers:
        foliage.cylinder((0, 0, z), radius, depth, color, segments=7, top_ratio=0.04)
    return trunk.to_object("pine_trunk"), foliage.to_object("pine_foliage")


def build_round():
    """Slimmer ornamental tree with a tall oval crown (about 3.6 units tall)."""
    trunk = PartBuilder()
    trunk.cylinder((0, 0, 0.1), 0.28, 0.3, WHITE, segments=6, top_ratio=0.7)
    trunk.cylinder((0, 0, 0.95), 0.2, 1.9, WHITE, segments=6, top_ratio=0.8)

    foliage = PartBuilder()
    foliage.blob((0.0, 0.0, 2.55), 1.0, "#ffffff", scale=(0.9, 0.9, 1.4))
    foliage.blob((0.42, 0.2, 1.95), 0.58, "#ebebeb")
    foliage.blob((-0.4, -0.2, 3.2), 0.52, "#f8f8f8")
    foliage.blob((-0.35, 0.3, 1.95), 0.5, "#e4e4e4")
    return trunk.to_object("round_trunk"), foliage.to_object("round_foliage")


# --------------------------------------------------------------------------
# Fountain
# --------------------------------------------------------------------------
def build_fountain():
    """Octagonal plaza with a basin, two-tier fountain, spray and four benches.

    Fits inside a radius of about 4.7 (trees are kept 4.5 clear of the centre).
    """
    stone = PartBuilder()
    water = PartBuilder()
    spray = PartBuilder()

    paving, rim, column, bowl = "#dfe5ec", "#b7c1ce", "#eef1f5", "#cfd7e1"

    # Paved apron and basin wall
    stone.cylinder((0, 0, 0.05), 4.65, 0.1, paving, segments=8)
    stone.ring((0, 0, 0.36), 3.6, 3.1, 0.52, rim, segments=8)
    # Basin floor
    stone.cylinder((0, 0, 0.14), 3.1, 0.08, "#9fb0c2", segments=8)

    # Lower pedestal and wide bowl
    stone.cylinder((0, 0, 0.95), 0.55, 1.1, column, segments=8, top_ratio=0.75)
    stone.cylinder((0, 0, 1.45), 0.5, 0.36, bowl, segments=8, top_ratio=3.3)
    # Upper column and small bowl
    stone.cylinder((0, 0, 2.05), 0.22, 0.9, column, segments=8)
    stone.cylinder((0, 0, 2.52), 0.2, 0.24, bowl, segments=8, top_ratio=3.6)
    # Finial
    stone.blob((0, 0, 2.78), 0.13, "#ffffff", subdivisions=1)

    # Benches on the four sides
    wood, leg = "#c08a4f", "#94a3b8"
    for sx, sy, along_x in ((0, 4.0, True), (0, -4.0, True), (4.0, 0, False), (-4.0, 0, False)):
        size = (1.6, 0.42, 0.1) if along_x else (0.42, 1.6, 0.1)
        stone.box((sx, sy, 0.46), size, wood)
        offsets = (-0.6, 0.6)
        for o in offsets:
            lx, ly = (sx + o, sy) if along_x else (sx, sy + o)
            lsize = (0.12, 0.36, 0.36) if along_x else (0.36, 0.12, 0.36)
            stone.box((lx, ly, 0.28), lsize, leg)

    # Water surfaces
    water.cylinder((0, 0, 0.41), 3.1, 0.06, "#ffffff", segments=8)
    water.cylinder((0, 0, 1.64), 1.62, 0.05, "#ffffff", segments=8)
    water.cylinder((0, 0, 2.65), 0.7, 0.04, "#ffffff", segments=8)

    # Spray jet and falling droplets
    spray.cylinder((0, 0, 3.25), 0.14, 1.1, "#ffffff", segments=6, top_ratio=0.1)
    for i in range(6):
        import math

        ang = i * math.tau / 6
        spray.blob(
            (0.55 * math.cos(ang), 0.55 * math.sin(ang), 2.95),
            0.1,
            "#ffffff",
            subdivisions=1,
        )
        spray.blob(
            (1.1 * math.cos(ang + 0.5), 1.1 * math.sin(ang + 0.5), 2.2),
            0.08,
            "#ffffff",
            subdivisions=1,
        )

    return (
        stone.to_object("fountain_stone"),
        water.to_object("fountain_water"),
        spray.to_object("fountain_spray"),
    )


# --------------------------------------------------------------------------
# Street light
# --------------------------------------------------------------------------
def build_streetlight():
    """Tapered pole with a curved arm and a lamp head reaching toward the road.

    The arm points along -Y in Blender (engine +Z), so the engine rotates the model
    to face the road. About 3.7 units tall, arm reach about 1.2.
    """
    metal = "#51607a"
    head_metal = "#3b4a60"

    pole = PartBuilder()
    # Base plate and collar
    pole.cylinder((0, 0, 0.07), 0.24, 0.14, "#6b7a90", segments=8)
    pole.cylinder((0, 0, 0.36), 0.15, 0.44, "#566680", segments=8, top_ratio=0.7)
    # Tapered pole
    pole.cylinder((0, 0, 1.95), 0.115, 3.2, metal, segments=8, top_ratio=0.62)
    # Decorative ring below the arm
    pole.cylinder((0, 0, 3.25), 0.12, 0.08, "#6b7a90", segments=8)
    # Curved arm: rises, bends, then runs out over the road
    pole.rod((0, 0, 3.5), (0, -0.2, 3.78), 0.07, metal, segments=6)
    pole.rod((0, -0.2, 3.78), (0, -0.62, 3.9), 0.065, metal, segments=6)
    pole.rod((0, -0.62, 3.9), (0, -1.05, 3.84), 0.06, metal, segments=6)
    # Lamp housing (tapered box) and cap
    pole.box((0, -1.2, 3.82), (0.34, 0.62, 0.12), head_metal, top_scale=(0.8, 0.85))
    pole.box((0, -1.2, 3.92), (0.22, 0.36, 0.05), "#6b7a90")

    bulb = PartBuilder()
    # Glowing lens under the housing
    bulb.box((0, -1.2, 3.74), (0.28, 0.5, 0.05), "#ffffff")

    return pole.to_object("streetlight_pole"), bulb.to_object("streetlight_bulb")


# --------------------------------------------------------------------------
# Clouds
# --------------------------------------------------------------------------
CLOUD_BOTTOM = "#e3ebf7"  # very light, barely cool underside
CLOUD_TOP = "#ffffff"


def _cloud(name, blobs, height):
    """Soft cluster of overlapping puffs with a flat base, light grey-blue to white."""
    part = PartBuilder()
    for x, y, z, r, sz in blobs:
        # Bigger puffs get more facets so the silhouette stays round and soft
        part.blob(
            (x, y, z), r, "#ffffff", scale=(1.0, 1.0, sz), subdivisions=3 if r > 3.6 else 2
        )
    part.flatten_floor(0.0)
    part.shade_by_height(0.0, height, CLOUD_BOTTOM, CLOUD_TOP)
    return part.to_object(name, smooth=True)


def build_clouds():
    """Three puffy shapes. About 32 units wide; the engine scales each instance."""
    long_cloud = _cloud(
        "cloud_long",
        [
            (-13.0, 0.4, 1.8, 3.4, 0.8),
            (-8.8, -0.8, 2.6, 4.4, 0.85),
            (-3.6, 0.6, 3.6, 5.4, 0.9),
            (2.0, -0.4, 4.4, 6.4, 0.9),
            (8.2, 0.6, 3.4, 5.2, 0.88),
            (13.2, -0.4, 2.2, 4.0, 0.82),
            (16.4, 0.2, 1.5, 2.6, 0.78),
            (-6.0, -4.2, 2.0, 3.8, 0.8),
            (0.5, -4.8, 2.4, 4.4, 0.8),
            (6.5, -4.0, 2.0, 3.6, 0.8),
            (-2.0, 4.4, 2.2, 4.0, 0.8),
            (5.0, 4.6, 2.3, 4.2, 0.8),
            (1.0, 0.2, 7.2, 3.8, 0.9),
        ],
        height=10.5,
    )
    tall_cloud = _cloud(
        "cloud_tall",
        [
            (0.0, 0.0, 4.8, 6.0, 0.92),
            (-5.6, 1.0, 3.2, 4.6, 0.88),
            (5.6, -1.0, 3.2, 4.8, 0.88),
            (-9.4, 0.4, 2.0, 3.2, 0.8),
            (9.6, 0.2, 2.1, 3.4, 0.8),
            (1.0, -4.6, 3.0, 4.2, 0.85),
            (-1.0, 4.6, 3.2, 4.0, 0.85),
            (0.6, 0.4, 8.8, 4.4, 0.92),
            (-3.0, -0.8, 7.4, 3.4, 0.9),
            (3.2, 0.8, 7.2, 3.2, 0.9),
            (0.2, 0.2, 11.4, 2.4, 0.95),
        ],
        height=13.0,
    )
    wisp = _cloud(
        "cloud_wisp",
        [
            (-7.0, 0.0, 1.6, 3.0, 0.72),
            (-2.6, 0.2, 2.4, 4.2, 0.78),
            (2.6, -0.2, 2.8, 4.6, 0.8),
            (7.6, 0.4, 1.8, 3.4, 0.74),
            (11.0, 0.0, 1.2, 2.2, 0.7),
            (0.2, -3.2, 1.6, 2.8, 0.72),
            (3.0, 3.2, 1.6, 2.6, 0.72),
        ],
        height=7.0,
    )
    return long_cloud, tall_cloud, wisp


def render_clouds_preview(clouds):
    scene = bpy.context.scene
    for o in bpy.data.objects:
        if o.type == "MESH" and o not in clouds:
            o.hide_render = True
    for o, x in zip(clouds, (-26.0, 26.0, 0.0)):
        o.location = (x, 0, 0)
    for o in bpy.data.objects:
        if o.type == "CAMERA":
            bpy.data.objects.remove(o)
    cam_data = bpy.data.cameras.new("cam3")
    cam = bpy.data.objects.new("cam3", cam_data)
    bpy.context.collection.objects.link(cam)
    scene.camera = cam
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 84
    scene.render.resolution_x = 1400
    scene.render.resolution_y = 800
    cam.location = (0.0, -40.0, 10.0)
    direction = Vector((0.0, 0.0, 5.0)) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.world.color = (0.35, 0.6, 0.85)
    scene.render.filepath = os.path.join(OUT_DIR, "clouds_preview.png")
    bpy.ops.render.render(write_still=True)


# --------------------------------------------------------------------------
def render_preview(objects_by_group):
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.light = "STUDIO"
    scene.display.shading.color_type = "VERTEX"
    scene.render.resolution_x = 1600
    scene.render.resolution_y = 700
    scene.world = bpy.data.worlds.new("w")
    scene.world.color = (0.55, 0.62, 0.7)

    # Lay the models out in a row: oak, pine, round, fountain
    xs = [-8.5, -4.2, -0.8, 5.8, -12.2]
    for objs, x in zip(objects_by_group, xs):
        for o in objs:
            o.location.x = x

    cam_data = bpy.data.cameras.new("cam")
    cam = bpy.data.objects.new("cam", cam_data)
    bpy.context.collection.objects.link(cam)
    scene.camera = cam
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 27
    cam.location = (0.0, -14.0, 9.0)
    direction = Vector((-1.2, 0.0, 1.6)) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()

    scene.render.filepath = os.path.join(OUT_DIR, "nature_preview.png")
    bpy.ops.render.render(write_still=True)


def render_streetlight_closeup(objs):
    """Side-on render with the lamp arm pointing left so the shape is easy to judge."""
    scene = bpy.context.scene
    for o in objs:
        o.location = (0, 0, 0)
    for o in bpy.data.objects:
        if o.type == "CAMERA":
            bpy.data.objects.remove(o)
    cam_data = bpy.data.cameras.new("cam2")
    cam = bpy.data.objects.new("cam2", cam_data)
    bpy.context.collection.objects.link(cam)
    scene.camera = cam
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 5.2
    scene.render.resolution_x = 700
    scene.render.resolution_y = 900
    cam.location = (9.0, -3.0, 6.0)
    direction = Vector((0.0, -0.55, 1.95)) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.join(OUT_DIR, "streetlight_preview.png")
    bpy.ops.render.render(write_still=True)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)

    oak = build_oak()
    pine = build_pine()
    rnd = build_round()
    fountain = build_fountain()
    streetlight = build_streetlight()
    clouds = build_clouds()

    data = {
        "trees": {
            "oak": {"trunk": mesh_to_dict(oak[0]), "foliage": mesh_to_dict(oak[1])},
            "pine": {"trunk": mesh_to_dict(pine[0]), "foliage": mesh_to_dict(pine[1])},
            "voxel": {"trunk": mesh_to_dict(rnd[0]), "foliage": mesh_to_dict(rnd[1])},
        },
        "clouds": {
            "long": mesh_to_dict(clouds[0]),
            "tall": mesh_to_dict(clouds[1]),
            "wisp": mesh_to_dict(clouds[2]),
        },
        "streetlight": {
            "pole": mesh_to_dict(streetlight[0]),
            "bulb": mesh_to_dict(streetlight[1]),
        },
        "fountain": {
            "stone": mesh_to_dict(fountain[0]),
            "water": mesh_to_dict(fountain[1]),
            "spray": mesh_to_dict(fountain[2]),
        },
    }
    with open(OUT_JSON, "w") as fh:
        json.dump(data, fh, separators=(",", ":"))

    export_glb([*oak, *pine, *rnd], "trees")
    export_glb(list(fountain), "fountain")
    export_glb(list(streetlight), "streetlight")
    render_preview([oak, pine, rnd, fountain, streetlight])
    render_streetlight_closeup(list(streetlight))
    export_glb(list(clouds), "clouds")
    render_clouds_preview(list(clouds))

    def tris(part):
        return len(part["positions"]) // 9

    print(
        "Triangles:",
        {k: {p: tris(v) for p, v in parts.items()} for k, parts in data["trees"].items()},
        {p: tris(v) for p, v in data["fountain"].items()},
        {p: tris(v) for p, v in data["streetlight"].items()},
        {p: tris(v) for p, v in data["clouds"].items()},
    )
    print("Wrote", OUT_JSON)


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print("BUILD FAILED:", exc, file=sys.stderr)
        raise

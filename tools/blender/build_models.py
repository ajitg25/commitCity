"""
Builds the low-poly car and pedestrian models used by the city.

Run headless:
    blender --background --python tools/blender/build_models.py

Outputs
    game/assets/trafficModels.json   flat-shaded geometry the engine loads synchronously
    tools/blender/out/*.glb          same models for previewing in any glTF viewer
    tools/blender/out/preview.png    rendered turntable-style preview

Cars have two parts so the engine can instance them cheaply:
    body     the tintable part (paint), coloured per instance at runtime
    details  fixed colours (wheels, glass, lights)

The person is split into torso, head, hair, legs and arms so each can be tinted
per instance (shirt, skin, hair, trousers) and so legs and arms can swing. Legs
and arms are authored hanging from their joint at the origin; the engine
positions and rotates them for the walk cycle.

Blender is Z-up with the model facing -Y. Export converts to the engine's
Y-up space with the model facing +Z.
"""

import json
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_JSON = os.path.join(ROOT, "game", "assets", "trafficModels.json")
OUT_DIR = os.path.join(ROOT, "tools", "blender", "out")


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_to_linear(hex_color):
    h = hex_color.lstrip("#")
    r, g, b = (int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4))
    return (srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b), 1.0)


class PartBuilder:
    """Collects boxes and cylinders into one bmesh with per-face colours."""

    def __init__(self):
        self.bm = bmesh.new()
        self.layer = self.bm.loops.layers.color.new("Col")

    def _paint(self, verts, color):
        faces = {f for v in verts for f in v.link_faces}
        rgba = hex_to_linear(color)
        for f in faces:
            for loop in f.loops:
                loop[self.layer] = rgba

    def box(self, center, size, color, top_scale=(1.0, 1.0), top_shift_y=0.0):
        """Axis-aligned box. top_scale shrinks the top face (x, y); top_shift_y slides it."""
        ret = bmesh.ops.create_cube(self.bm, size=1.0)
        verts = ret["verts"]
        for v in verts:
            v.co.x *= size[0]
            v.co.y *= size[1]
            v.co.z *= size[2]
            if v.co.z > 0:
                v.co.x *= top_scale[0]
                v.co.y = v.co.y * top_scale[1] + top_shift_y
            v.co += Vector(center)
        self._paint(verts, color)

    def wheel(self, center, radius, width, color, segments=10):
        """Cylinder whose axis runs along X."""
        ret = bmesh.ops.create_cone(
            self.bm,
            cap_ends=True,
            cap_tris=False,
            segments=segments,
            radius1=radius,
            radius2=radius,
            depth=width,
        )
        verts = ret["verts"]
        bmesh.ops.rotate(
            self.bm,
            verts=verts,
            cent=(0, 0, 0),
            matrix=Matrix.Rotation(math.pi / 2, 3, "Y"),
        )
        bmesh.ops.translate(self.bm, verts=verts, vec=Vector(center))
        self._paint(verts, color)

    def cylinder(
        self, center, radius, depth, color, segments=6, top_ratio=1.0, scale=(1.0, 1.0)
    ):
        """Vertical cylinder; top_ratio scales the top radius relative to the bottom."""
        ret = bmesh.ops.create_cone(
            self.bm,
            cap_ends=True,
            cap_tris=False,
            segments=segments,
            radius1=radius,
            radius2=radius * top_ratio,
            depth=depth,
        )
        verts = ret["verts"]
        for vert in verts:
            vert.co.x *= scale[0]
            vert.co.y *= scale[1]
        bmesh.ops.translate(self.bm, verts=verts, vec=Vector(center))
        self._paint(verts, color)

    def sphere(self, center, radius, color, scale=(1.0, 1.0, 1.0), u=8, v=6):
        ret = bmesh.ops.create_uvsphere(
            self.bm, u_segments=u, v_segments=v, radius=radius
        )
        verts = ret["verts"]
        for vert in verts:
            vert.co.x *= scale[0]
            vert.co.y *= scale[1]
            vert.co.z *= scale[2]
            vert.co += Vector(center)
        self._paint(verts, color)

    def to_object(self, name):
        bmesh.ops.triangulate(self.bm, faces=self.bm.faces[:])
        mesh = bpy.data.meshes.new(name)
        self.bm.to_mesh(mesh)
        self.bm.free()
        for poly in mesh.polygons:
            poly.use_smooth = False
        mesh.color_attributes.active_color = mesh.color_attributes["Col"]
        mesh.color_attributes.render_color_index = 0
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj


# --------------------------------------------------------------------------
# Car
# --------------------------------------------------------------------------
def build_car():
    body = PartBuilder()
    details = PartBuilder()
    paint = "#ffffff"

    # Lower body and hood/trunk
    body.box((0, 0, 0.34), (1.16, 2.3, 0.30), paint)
    # Raised hood and trunk lines
    body.box((0, -0.62, 0.52), (1.1, 0.8, 0.08), paint, top_scale=(0.96, 0.9))
    body.box((0, 0.78, 0.52), (1.1, 0.62, 0.08), paint, top_scale=(0.96, 0.9))
    # Roof
    body.box((0, 0.08, 0.84), (0.9, 0.78, 0.05), paint)
    # Wheel arches / side skirts
    for sx in (-1, 1):
        body.box((sx * 0.57, 0, 0.26), (0.06, 1.7, 0.1), paint)

    # Glass cabin (slanted pillars)
    details.box(
        (0, 0.1, 0.66),
        (1.0, 1.15, 0.32),
        "#1e293b",
        top_scale=(0.9, 0.68),
        top_shift_y=0.0,
    )
    # Bumpers
    details.box((0, -1.17, 0.24), (1.12, 0.1, 0.14), "#334155")
    details.box((0, 1.17, 0.24), (1.12, 0.1, 0.14), "#334155")
    # Headlights (front is -Y) and tail lights
    for sx in (-1, 1):
        details.box((sx * 0.4, -1.16, 0.4), (0.22, 0.05, 0.1), "#fef9c3")
        details.box((sx * 0.4, 1.16, 0.4), (0.22, 0.05, 0.1), "#ef4444")
    # Wheels with hubcaps
    for sx in (-1, 1):
        for sy in (-0.74, 0.74):
            details.wheel((sx * 0.56, sy, 0.2), 0.2, 0.18, "#0f172a")
            details.wheel((sx * 0.64, sy, 0.2), 0.11, 0.04, "#cbd5e1", segments=8)

    return body.to_object("car_body"), details.to_object("car_details")


# --------------------------------------------------------------------------
# Pedestrian
# --------------------------------------------------------------------------
# Joint heights shared with the engine (game/entities/Pedestrian.ts)
HIP_Z = 0.56
HIP_X = 0.095
SHOULDER_Z = 0.96
SHOULDER_X = 0.245


def build_person():
    """Returns dict of part name -> object. White vertex colour = tinted per instance."""
    white = "#ffffff"

    torso = PartBuilder()
    # Chest and hips, slightly broader at the shoulders
    torso.cylinder(
        (0, 0, 0.77), 0.19, 0.42, white, segments=8, top_ratio=1.12, scale=(1.0, 0.62)
    )
    # Rounded shoulder caps
    for sx in (-1, 1):
        torso.sphere((sx * 0.215, 0, 0.945), 0.07, white, scale=(1.0, 1.0, 0.9))

    head = PartBuilder()
    head.cylinder((0, 0, 1.03), 0.045, 0.1, white, segments=6)
    head.sphere((0, 0, 1.18), 0.15, white, scale=(1.0, 0.95, 1.05), u=10, v=7)
    # Eyes (fixed dark colour; skin tint does not affect them)
    for sx in (-1, 1):
        head.box((sx * 0.055, -0.138, 1.2), (0.035, 0.02, 0.05), "#111827")
    head.box((0, -0.148, 1.15), (0.03, 0.03, 0.035), "#d9a888")  # nose

    hair = PartBuilder()
    hair.sphere((0, 0.025, 1.225), 0.162, white, scale=(1.0, 1.02, 0.76), u=10, v=7)

    legs = PartBuilder()  # hangs from the hip joint at the origin
    legs.cylinder((0, 0, -0.27), 0.068, 0.5, white, segments=6, top_ratio=1.2)
    legs.box((0, -0.04, -0.52), (0.14, 0.26, 0.07), "#0f172a")

    arms = PartBuilder()  # hangs from the shoulder joint at the origin
    arms.cylinder((0, 0, -0.21), 0.05, 0.42, white, segments=6, top_ratio=1.15)
    arms.sphere((0, 0, -0.45), 0.055, white, u=6, v=5)

    return {
        "torso": torso.to_object("person_torso"),
        "head": head.to_object("person_head"),
        "hair": hair.to_object("person_hair"),
        "legs": legs.to_object("person_legs"),
        "arms": arms.to_object("person_arms"),
    }


def pose_person(parts):
    """Assemble a rest-pose copy (linked duplicates for left/right limbs) for GLB/preview."""
    assembled = [parts["torso"], parts["head"], parts["hair"]]
    for sx in (-1, 1):
        leg = parts["legs"].copy()
        leg.location = (sx * HIP_X, 0, HIP_Z)
        arm = parts["arms"].copy()
        arm.location = (sx * SHOULDER_X, 0, SHOULDER_Z)
        for o in (leg, arm):
            bpy.context.collection.objects.link(o)
            assembled.append(o)
    return assembled


# --------------------------------------------------------------------------
# Export
# --------------------------------------------------------------------------
def to_engine_space(co):
    """Blender (x, y, z-up, facing -y) -> engine (x, y-up, facing +z)."""
    return (co.x, co.z, -co.y)


def mesh_to_dict(obj):
    mesh = obj.data
    mesh.calc_loop_triangles()
    color_layer = mesh.color_attributes["Col"]
    positions, normals, colors = [], [], []
    for tri in mesh.loop_triangles:
        normal = to_engine_space(tri.normal)
        # Swap winding so faces stay outward after the axis conversion
        order = (0, 2, 1)
        for i in order:
            loop_index = tri.loops[i]
            vert = mesh.vertices[mesh.loops[loop_index].vertex_index].co
            positions.extend(round(c, 4) for c in to_engine_space(vert))
            normals.extend(round(c, 4) for c in normal)
            col = color_layer.data[loop_index].color
            colors.extend(round(c, 4) for c in col[:3])
    return {"positions": positions, "normals": normals, "colors": colors}


def export_glb(objects, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects:
        o.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(OUT_DIR, f"{name}.glb"),
        export_format="GLB",
        use_selection=True,
        export_vertex_color="ACTIVE",
        export_apply=True,
    )


def render_preview(groups):
    """Quick three-quarter render so the models can be eyeballed without the engine."""
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.light = "STUDIO"
    scene.display.shading.color_type = "VERTEX"
    scene.render.resolution_x = 1200
    scene.render.resolution_y = 600
    scene.world = bpy.data.worlds.new("w")
    scene.world.color = (0.55, 0.62, 0.7)

    cam_data = bpy.data.cameras.new("cam")
    cam = bpy.data.objects.new("cam", cam_data)
    bpy.context.collection.objects.link(cam)
    scene.camera = cam
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 4.4

    # Car on the left, person on the right
    car_objs, person_objs = groups
    for o in car_objs:
        o.location.x = -1.4
    for o in person_objs:
        o.location.x = 1.5

    # Look from front-left and above
    cam.location = (3.2, -5.2, 3.0)
    direction = Vector((0.0, 0.0, 0.7)) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()

    scene.render.filepath = os.path.join(OUT_DIR, "preview.png")
    bpy.ops.render.render(write_still=True)

    for o in car_objs:
        o.location.x = 0
    for o in person_objs:
        o.location.x = 0


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)

    bpy.ops.wm.read_factory_settings(use_empty=True)

    car_body, car_details = build_car()
    person_parts = build_person()

    data = {
        "car": {
            "body": mesh_to_dict(car_body),
            "details": mesh_to_dict(car_details),
        },
        "person": {name: mesh_to_dict(obj) for name, obj in person_parts.items()},
    }
    with open(OUT_JSON, "w") as fh:
        json.dump(data, fh, separators=(",", ":"))

    person_assembled = pose_person(person_parts)
    # Hide the bare joint-origin originals so only the posed copies are exported
    for key in ("legs", "arms"):
        person_parts[key].hide_set(True)
        person_parts[key].hide_viewport = True
        person_parts[key].hide_render = True

    export_glb([car_body, car_details], "car")
    export_glb([o for o in person_assembled if not o.hide_get()], "person")
    render_preview(([car_body, car_details], [o for o in person_assembled if o.name not in ("person_legs", "person_arms")]))

    def tris(part):
        return len(part["positions"]) // 9

    print("Car triangles:", {k: tris(v) for k, v in data["car"].items()})
    print("Person triangles:", {k: tris(v) for k, v in data["person"].items()})
    print("Wrote", OUT_JSON)


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:  # make failures obvious in headless runs
        print("BUILD FAILED:", exc, file=sys.stderr)
        raise

"""Shared helpers for the Blender asset scripts in this folder."""

import math
import os

import bmesh
import bpy
from mathutils import Matrix, Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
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

    def rod(self, start, end, radius, color, segments=6, end_radius=None):
        """Cylinder between two points (for pipes, arms and angled supports)."""
        p0, p1 = Vector(start), Vector(end)
        direction = p1 - p0
        length = direction.length
        ratio = 1.0 if end_radius is None else end_radius / radius
        ret = bmesh.ops.create_cone(
            self.bm,
            cap_ends=True,
            cap_tris=False,
            segments=segments,
            radius1=radius,
            radius2=radius * ratio,
            depth=length,
        )
        verts = ret["verts"]
        rotation = Vector((0, 0, 1)).rotation_difference(direction).to_matrix()
        bmesh.ops.rotate(self.bm, verts=verts, cent=(0, 0, 0), matrix=rotation)
        bmesh.ops.translate(self.bm, verts=verts, vec=(p0 + p1) / 2)
        self._paint(verts, color)

    def blob(self, center, radius, color, scale=(1.0, 1.0, 1.0), subdivisions=2):
        """Faceted low-poly ball (icosphere), good for foliage."""
        ret = bmesh.ops.create_icosphere(
            self.bm, subdivisions=subdivisions, radius=radius
        )
        verts = ret["verts"]
        for vert in verts:
            vert.co.x *= scale[0]
            vert.co.y *= scale[1]
            vert.co.z *= scale[2]
            vert.co += Vector(center)
        self._paint(verts, color)

    def ring(self, center, r_outer, r_inner, height, color, segments=8):
        """Hollow ring wall (outer wall, inner wall and flat top) around the Z axis."""
        cx, cy, cz = center
        z0, z1 = cz - height / 2, cz + height / 2

        def circle(radius, z):
            return [
                self.bm.verts.new(
                    (
                        cx + radius * math.cos(2 * math.pi * i / segments),
                        cy + radius * math.sin(2 * math.pi * i / segments),
                        z,
                    )
                )
                for i in range(segments)
            ]

        ob, ot = circle(r_outer, z0), circle(r_outer, z1)
        ib, it = circle(r_inner, z0), circle(r_inner, z1)
        faces = []
        for i in range(segments):
            j = (i + 1) % segments
            faces.append(self.bm.faces.new((ob[i], ob[j], ot[j], ot[i])))
            faces.append(self.bm.faces.new((ib[j], ib[i], it[i], it[j])))
            faces.append(self.bm.faces.new((ot[i], ot[j], it[j], it[i])))
            faces.append(self.bm.faces.new((ib[i], ib[j], ob[j], ob[i])))
        bmesh.ops.recalc_face_normals(self.bm, faces=faces)
        rgba = hex_to_linear(color)
        for f in faces:
            for loop in f.loops:
                loop[self.layer] = rgba

    def flatten_floor(self, z):
        """Clamp everything below z up to z, giving blob clusters a flat underside."""
        for v in self.bm.verts:
            if v.co.z < z:
                v.co.z = z

    def shade_by_height(self, z_min, z_max, bottom, top):
        """Overwrite vertex colours with a bottom-to-top gradient (soft baked shading)."""
        lo, hi = hex_to_linear(bottom), hex_to_linear(top)
        span = max(z_max - z_min, 1e-6)
        for f in self.bm.faces:
            for loop in f.loops:
                t = min(1.0, max(0.0, (loop.vert.co.z - z_min) / span))
                loop[self.layer] = tuple(a + (b - a) * t for a, b in zip(lo, hi))

    def to_object(self, name, smooth=False):
        # Every part is built from closed shapes, so make all normals face outward
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces[:])
        bmesh.ops.triangulate(self.bm, faces=self.bm.faces[:])
        mesh = bpy.data.meshes.new(name)
        self.bm.to_mesh(mesh)
        self.bm.free()
        for poly in mesh.polygons:
            poly.use_smooth = smooth
        mesh.color_attributes.active_color = mesh.color_attributes["Col"]
        mesh.color_attributes.render_color_index = 0
        obj = bpy.data.objects.new(name, mesh)
        obj["smooth"] = smooth
        bpy.context.collection.objects.link(obj)
        return obj




def to_engine_space(co):
    """Blender (x, y, z-up, facing -y) -> engine (x, y-up, facing +z)."""
    return (co.x, co.z, -co.y)


def mesh_to_dict(obj):
    mesh = obj.data
    mesh.calc_loop_triangles()
    color_layer = mesh.color_attributes["Col"]
    smooth = bool(obj.get("smooth", False))
    positions, normals, colors = [], [], []
    for tri in mesh.loop_triangles:
        flat_normal = to_engine_space(tri.normal)
        # (x, y, z) -> (x, z, -y) is a pure rotation, so winding is kept as is
        for i in (0, 1, 2):
            loop_index = tri.loops[i]
            vert = mesh.vertices[mesh.loops[loop_index].vertex_index].co
            positions.extend(round(c, 4) for c in to_engine_space(vert))
            if smooth:
                normal = to_engine_space(mesh.corner_normals[loop_index].vector)
            else:
                normal = flat_normal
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



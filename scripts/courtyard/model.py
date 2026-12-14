"""Orthographic stage builder. Coordinates are shared by the renderer and game."""

import os
import random
import sys
from math import cos, pi, sin, sqrt
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public/art/courtyard"
DATA = ROOT / "lib/world/courtyard"
OUT.mkdir(parents=True, exist_ok=True)
DATA.mkdir(parents=True, exist_ok=True)
scene_id = sys.argv[1]
W = int(sys.argv[2])
H = W * 9 // 16
random.seed(25)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
S.render.engine = "CYCLES"
S.render.threads_mode = "FIXED"
S.render.threads = 4
S.cycles.samples = int(os.getenv("SAMPLES", "8"))
S.cycles.use_denoising = True
S.cycles.max_bounces = 3
S.cycles.diffuse_bounces = 2
S.cycles.transparent_max_bounces = 4
S.render.resolution_x = W
S.render.resolution_y = H
S.render.resolution_percentage = 100
S.render.film_transparent = True
S.view_settings.view_transform = "Standard"
S.render.image_settings.file_format = "PNG"
S.render.image_settings.color_mode = "RGBA"
S.world = bpy.data.worlds.new("Skylight")
S.world.use_nodes = True
bg = S.world.node_tree.nodes["Background"]
bg.inputs[0].default_value = (0.57, 0.71, 1, 1)
bg.inputs[1].default_value = 0.77


def rgb(h):
    return tuple(
        ((int(h[i : i + 2], 16) / 255 + 0.055) / 1.055) ** 2.4 for i in (0, 2, 4)
    )


colors = {
    "cream": "ffe5b0",
    "ivory": "fff1ce",
    "shell": "ffe6c3",
    "sand": "dfad74",
    "peach": "ff996c",
    "red": "e94139",
    "rose": "ff7261",
    "wine": "972d47",
    "blue": "395678",
    "ink": "183851",
    "night": "122038",
    "aqua": "3ac9bb",
    "teal": "108c91",
    "jade": "096573",
    "mint": "83e7cc",
    "gold": "ffae30",
    "light": "fff099",
    "wood": "b76344",
    "water": "41d8dd",
    "plum": "683e65",
    "lilac": "a488b4",
    "slate": "53658c",
    "leaf": "118480",
    "pine": "105265",
    "snow": "fffbea",
    "amber": "ff752e",
}
mats = {}


def mat(c):
    if c not in mats:
        m = bpy.data.materials.new(c)
        m.use_nodes = True
        bs = m.node_tree.nodes["Principled BSDF"]
        col = (*rgb(colors.get(c, c)), 1)
        bs.inputs["Base Color"].default_value = col
        bs.inputs["Roughness"].default_value = 0.77
        if c == "gold":
            bs.inputs["Metallic"].default_value = 0.38
            bs.inputs["Roughness"].default_value = 0.33
        if c in ("light", "water"):
            bs.inputs["Emission Color"].default_value = col
            bs.inputs["Emission Strength"].default_value = 1.3 if c == "light" else 0.19
        mats[c] = m
    return mats[c]


def finish(o, c, b=0):
    o.data.materials.append(mat(c))
    if b:
        mod = o.modifiers.new("Rounded plaster edges", "BEVEL")
        mod.width = b
        mod.segments = 3
        mod.harden_normals = True
        o.modifiers.new("Flat faces", "WEIGHTED_NORMAL")
    return o


def mesh(v, f, c, b=0):
    m = bpy.data.meshes.new(c)
    m.from_pydata(v, [], f)
    m.update()
    o = bpy.data.objects.new(c, m)
    S.collection.objects.link(o)
    return finish(o, c, b)


def box(x, y, z, w, d, h, c, b=0.03, rot=0):
    v = [
        (
            x + i * w / 2 * cos(rot) - j * d / 2 * sin(rot),
            y + i * w / 2 * sin(rot) + j * d / 2 * cos(rot),
            z + k * h / 2,
        )
        for k in (-1, 1)
        for i, j in [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    ]
    return mesh(
        v,
        [
            (3, 2, 1, 0),
            (4, 5, 6, 7),
            (0, 1, 5, 4),
            (1, 2, 6, 5),
            (2, 3, 7, 6),
            (3, 0, 4, 7),
        ],
        c,
        min(b, w * 0.3, d * 0.3, h * 0.3),
    )


def cyl(x, y, z, r, h, c, r2=None, n=48, b=0.018, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cone_add(
        vertices=n,
        radius1=r,
        radius2=r if r2 is None else r2,
        depth=h,
        location=(x, y, z),
        rotation=rot,
    )
    return finish(bpy.context.object, c, b)


def ball(x, y, z, a, b, h, c, n=32):
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=n, ring_count=max(8, n // 2), location=(x, y, z)
    )
    o = bpy.context.object
    o.scale = (a, b, h)
    for p in o.data.polygons:
        p.use_smooth = True
    return finish(o, c)


def hoop(x, y, z, r, t, c, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=r,
        minor_radius=t,
        major_segments=64,
        minor_segments=10,
        location=(x, y, z),
        rotation=rot,
    )
    return finish(bpy.context.object, c)


def bar(a, b, r, c):
    v = Vector(b) - Vector(a)
    p = (Vector(a) + Vector(b)) / 2
    return cyl(*p, r, v.length, c, n=12, b=0, rot=v.to_track_quat("Z", "Y").to_euler())


def prism(points, depth, at, axis, c, b=0.015):
    def pos(u, v, t):
        return (u, t, v) if axis == "y" else (t, u, v)

    n = len(points)
    v = [pos(u, h, at + d * depth / 2) for d in (-1, 1) for u, h in points]
    f = [list(range(n)), list(reversed(range(n, 2 * n)))] + [
        (i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)
    ]
    if axis == "x":
        f = [tuple(reversed(q)) for q in f]
    return mesh(v, f, c, b)


def arch(u, at, z, w, d, h, r, spring, axis, c):
    # Single continuous plaster arch, open below the spring line.
    pts = (
        [(u - w / 2, z), (u - r, z)]
        + [
            (u + r * cos(t * pi / 32), z + spring + r * sin(t * pi / 32))
            for t in range(32, -1, -1)
        ]
        + [(u + r, z), (u + w / 2, z), (u + w / 2, z + h), (u - w / 2, z + h)]
    )
    prism(pts, d, at, axis, c, 0.025)


def panel(u, at, z, w, h, axis, c):
    r = w / 2
    pts = [(u - r, z), (u + r, z)] + [
        (u + r * cos(t * pi / 32), z + h - r + r * sin(t * pi / 32)) for t in range(33)
    ]
    prism(pts, 0.045, at, axis, c, 0.01)


def wall(x, y, z, w, d, h, c, axis):
    return box(x, y, z, w if axis == "y" else d, d if axis == "y" else w, h, c)


def portal(x, y, z, axis, w=1.5, h=2.45):
    # Inset arch with a gold reveal and one luminous diamond.
    u, at, sg = (x, y, -1) if axis == "y" else (y, x, 1)
    for off, dw, dh, c in [
        (0.01, 0.32, 0.19, "sand"),
        (0.047, 0.19, 0.11, "gold"),
        (0.085, 0, 0, "night"),
    ]:
        panel(u, at + sg * off, z, w + dw, h + dh, axis, c)
    pos = lambda v, t, k: (
        (u + v, at + sg * t, z + k) if axis == "y" else (at + sg * t, u + v, z + k)
    )
    cyl(*pos(0, 0.14, h * 0.66), 0.115, 0.19, "light", 0, 4, 0)
    cyl(*pos(0, 0.14, h * 0.66 - 0.19), 0, 0.19, "light", 0.115, 4, 0)
    wall(*pos(0, 0.18, 0.035), w + 0.34, 0.42, 0.07, "gold", axis)


def tree(x, y, z, s=1, c="rose"):
    cyl(x, y, z + 0.52 * s, 0.067 * s, 1.05 * s, "wood", 0.04 * s, 10, 0)
    for dx, dy, h, r in [
        (-0.21, 0, 1.11, 0.33),
        (0.2, 0.08, 1.22, 0.4),
        (0, 0.04, 1.51, 0.42),
        (0.12, -0.23, 1.35, 0.28),
    ]:
        ball(x + dx * s, y + dy * s, z + h * s, r * s, r * s, r * s, c, 16)


def spire(x, y, z, s=1, c="pine"):
    cyl(x, y, z + 0.2 * s, 0.055 * s, 0.4 * s, "wood", n=8)
    cyl(x, y, z + 1.07 * s, 0.25 * s, 1.85 * s, c, 0.015, 16)


def lamp(x, y, z, s=1):
    cyl(x, y, z + 0.3 * s, 0.08 * s, 0.6 * s, "gold")
    cyl(x, y, z + 0.09 * s, 0.14 * s, 0.18 * s, "sand")
    ball(x, y, z + 0.68 * s, 0.115 * s, 0.115 * s, 0.14 * s, "light")


def finial(x, y, z):
    cyl(x, y, z + 0.31, 0.07, 0.62, "gold", 0.025)
    ball(x, y, z + 0.62, 0.11, 0.11, 0.11, "gold")


def dome(x, y, z, r, c):
    cyl(x, y, z + 0.08, r + 0.06, 0.16, "gold")
    ball(x, y, z + 0.13, r, r, r * 0.78, c)
    finial(x, y, z + 0.13 + r * 0.78)


def orbit(x, y, z, r):
    cyl(x, y, z + 0.12, r * 0.53, 0.24, "sand")
    cyl(x, y, z + 0.29, r * 0.34, 0.15, "gold")
    cyl(x, y, z + 0.47, 0.10, 0.42, "ink")
    z += r + 0.45
    hoop(x, y, z, r, 0.043, "gold", (pi / 2, 0, 0.6))
    hoop(x, y, z, r * 0.9, 0.047, "gold", (0.45, 0.32, 0))
    hoop(x, y, z, r * 0.77, 0.036, "ivory", (0.24, 1.15, -0.38))
    ball(x, y, z, 0.29 * r, 0.29 * r, 0.29 * r, "amber")
    bar((x - 0.46 * r, y, z - 0.96 * r), (x + 0.46 * r, y, z + 0.96 * r), 0.026, "gold")
    ball(x + 0.46 * r, y, z + 0.96 * r, 0.09, 0.09, 0.09, "light")


def robot(x, y, z, s):
    # Sleeping guardian: two ivory shells, recessed visor, inset amber eye and ear discs.
    box(x, y, z + 0.37 * s, 2.48 * s, 2.1 * s, 0.74 * s, "cream", 0.21 * s)
    box(x, y, z + 0.87 * s, 2.36 * s, 2.03 * s, 0.41 * s, "ink", 0.17 * s)
    box(x, y, z + 1.43 * s, 2.54 * s, 2.15 * s, 0.87 * s, "ivory", 0.25 * s)
    box(
        x,
        y - 1.028 * s,
        z + 0.87 * s,
        0.62 * s,
        0.045 * s,
        0.074 * s,
        "light",
        0.02 * s,
    )
    for sign in [-1, 1]:
        for t, r, c in [
            (1.27, 0.45, "teal"),
            (1.4, 0.34, "gold"),
            (1.47, 0.23, "cream"),
        ]:
            cyl(
                x + sign * t * s,
                y,
                z + 0.91 * s,
                r * s,
                0.18 * s,
                c,
                rot=(0, pi / 2, 0),
            )


def book(x, y, z, s=1):
    for sign in [-1, 1]:
        for k, c in enumerate(["wine", "cream", "ivory"]):
            o = box(0, 0, 0, 0.55 * s, 0.76 * s, 0.055 * s, c, 0.012)
            o.rotation_euler[1] = -sign * 0.22
            o.location = (x + sign * 0.275 * s, y, z + (0.08 + k * 0.045) * s)


def setup(scale, ox, oy):
    global K, X, Y
    K, X, Y = scale, ox, oy
    bpy.ops.object.camera_add()
    cam = bpy.context.object
    S.camera = cam
    normal = Vector((1, -1, 0.90)).normalized()
    cam.rotation_euler = (-normal).to_track_quat("-Z", "Y").to_euler()
    cam.location = (
        normal * 90
        + Vector(((800 - X) / K, (Y - 450) / K, 0))
        @ cam.rotation_euler.to_matrix().transposed()
    )
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = 1600 / K
    cam.data.clip_end = 200
    bpy.ops.object.light_add(type="SUN", location=(-10, -6, 18))
    sun = bpy.context.object
    sun.rotation_euler = Vector((11, 5, -16)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy = 2.67
    sun.data.color = (1, 0.82, 0.63)
    sun.data.angle = 0.17


def pt(x, y, z):
    return [
        round(X + K * (x + y) / sqrt(2), 3),
        round(Y + K * ((x - y) * 0.9 / sqrt(2 * 2.81) - z * sqrt(2 / 2.81)), 3),
    ]


floor = []
obstacles = []
stairs = []
nodes = {}
spawn = {}
effects = []


def rect(x, y, z, w, d):
    return [
        pt(x + i * w / 2, y + j * d / 2, z)
        for i, j in [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    ]


def stand(name, pos, fx=None):
    nodes[name] = [pt(*pos), pt(*(fx or pos))]


def block(x, y, z, w, d):
    obstacles.append(rect(x, y, z, w, d))


def slab(x, y, z, w, d, c="cream", walk=True, deep=0):
    if walk:
        floor.append(rect(x, y, z, w + 0.035, d + 0.035))
    if deep:
        box(x, y, z - deep / 2 - 0.19, w - 0.18, d - 0.18, deep, c, 0.08)
    box(x, y, z - 0.21, w, d, 0.4, c, 0.045)
    box(x, y, z - 0.065, w + 0.06, d + 0.06, 0.13, "ivory", 0.03)
    if deep:
        box(x, y, z - 0.42, w - 0.12, d - 0.12, 0.065, "gold", 0.012)


def stair(x, y, z, axis, length, width, rise, n, c="cream"):
    # Positive Y or negative X leads away from the viewer. Shared surface for pathfinding.
    def pos(t, u, h):
        return (x - t, y + u, z + h) if axis == "x" else (x + u, y + t, z + h)

    poly = [
        pt(*pos(t, u, h))
        for t, u, h in [
            (-0.14, -width / 2, 0),
            (-0.14, width / 2, 0),
            (length + 0.14, width / 2, rise),
            (length + 0.14, -width / 2, rise),
        ]
    ]
    floor.append(poly)
    stairs.append({"outline": poly, "rise": rise, "run": length, "steps": n})
    for i in range(n):
        t = (i + 0.5) * length / n
        h = (i + 1) * rise / n
        wall(
            *pos(t, 0, h - 0.265),
            width,
            length / n - 0.001,
            0.416,
            c,
            "x" if axis == "x" else "y",
        )
        wall(
            *pos(t, 0, h - 0.024),
            width + 0.012,
            length / n - 0.001,
            0.048,
            "ivory",
            "x" if axis == "x" else "y",
        )


def bridge(x, y, z, axis, L, w, rise, n):
    stair(x, y, z, axis, L, w, rise, n)
    cx, cy = (x - L / 2, y) if axis == "x" else (x, y + L / 2)
    # Structural arch below the open stair.
    arch(
        cx if axis == "x" else cy,
        cy if axis == "x" else cx,
        z - 9,
        L + 0.14,
        w - 0.18,
        8.69,
        L * 0.39,
        8.35 - L * 0.4,
        "y" if axis == "x" else "x",
        "cream",
    )
    for i in range(n):
        h = (i + 1) * rise / n
        t = (i + 0.5) * L / n
        wall(
            x - t if axis == "x" else x,
            y if axis == "x" else y + t,
            z + h / 2 - 0.31,
            w - 0.18,
            L / n - 0.002,
            h + 0.08,
            "cream",
            "x" if axis == "x" else "y",
        )


def tower(x, y, z, w, d, c, axis):
    box(x, y, z + 1.59, w, d, 3.18, c, 0.065)
    box(x, y, z + 3.15, w + 0.16, d + 0.16, 0.17, "ivory")
    box(x, y, z + 3.28, w + 0.03, d + 0.03, 0.1, "gold")
    if axis == "x":
        portal(x + w / 2, y, z, "x")
    else:
        portal(x, y - d / 2, z, "y")
    block(x, y, z, w + 0.12, d + 0.12)


def pool(x, y, z, w, d):
    box(x, y, z + 0.035, w, d, 0.07, "teal")
    box(x, y, z + 0.078, w - 0.13, d - 0.13, 0.024, "water")
    block(x, y, z, w, d)


def fall(x, y, z, w, axis):
    wall(x, y, z - 5, w, 0.068, 10, "water", axis)
    for i in range(9):
        t = random.uniform(-w * 0.48, w * 0.48)
        h = random.uniform(0.3, 6)
        wall(
            x + t if axis == "y" else x,
            y + t if axis == "x" else y,
            z - h / 2,
            0.018,
            0.09,
            h,
            "mint",
            axis,
        )
    effects.append(["fall", *pt(x, y, z), w * K * 0.7, 1 if axis == "y" else -1])


def yard():
    setup(43, 800, 729)
    slab(0, 0, 0, 5, 5, deep=12)
    slab(-8.5, 0, 1.6, 5, 5, deep=13)
    slab(0, 9, 0.65, 5, 5, deep=12)
    slab(-8.5, 9, 1.8, 5, 5, deep=13)
    bridge(-2.5, 0, 0, "x", 3.5, 2.05, 1.6, 9)
    bridge(0, 2.5, 0, "y", 4, 2.05, 0.65, 5)
    bridge(-2.5, 9, 0.65, "x", 3.5, 1.95, 1.15, 8)
    bridge(-8.5, 2.5, 1.6, "y", 4, 1.95, 0.2, 1)
    tower(-9.8, 0, 1.6, 2.3, 3.15, "teal", "x")
    orbit(-9.8, 0, 4.95, 1.12)
    tower(0, 10.31, 0.65, 3.35, 2.28, "rose", "y")
    for x in [-1, 0, 1]:
        cyl(x, 10.31, 4.14, 0.34, 0.3, "wine")
        h = 1.25 - 0.35 * x
        cyl(x, 10.31, 4.27 + h / 2, 0.27, h, "rose", 0.29)
        cyl(x, 10.31, 4.27 + h, 0.34, 0.15, "gold")
        cyl(x, 10.31, 4.36 + h, 0.24, 0.025, "wine")
    tower(-9.73, 9.45, 1.8, 2.35, 3.25, "ivory", "x")
    from guardian import guardian

    guardian()
    for x, y, z in [
        (-10.7, -2.17, 1.6),
        (-6.5, 2.17, 1.6),
        (-2.13, 11, 0.65),
        (2.09, 9.8, 0.65),
        (-10.53, 11.1, 1.8),
    ]:
        spire(x, y, z, 1.08)
        spire(x + 0.32, y - 0.19, z, 0.64, "leaf")
    tree(-7.4, -2.04, 1.6, 1.05)
    tree(2.08, 8.55, 0.65, 0.94)
    pool(1.77, -1.68, 0, 1.45, 1.62)
    fall(1.77, -2.54, 0.08, 1.28, "y")
    tree(-1.64, 1.75, 0, 1.18)
    for x, y, z in [
        (-1.38, -2.13, 0),
        (2.12, 1.4, 0),
        (-6.24, -1.65, 1.6),
        (1.65, 6.78, 0.65),
        (-7, 11, 1.8),
    ]:
        lamp(x, y, z)
    for x, y, z in [(-7.4, -2.04, 1.6), (2.08, 8.55, 0.65), (-1.64, 1.75, 0)]:
        block(x, y, z, 0.65, 0.65)
    hoop(0, 0, 0.017, 0.85, 0.023, "gold")
    hoop(0, 0, 0.018, 0.94, 0.012, "gold")
    spawn.update(
        default=pt(0.32, -0.32, 0),
        cockpit=pt(-7.19, 0, 1.6),
        archive=pt(-7.15, 9.45, 1.8),
        workshop=pt(0, 7.84, 0.65),
    )
    stand("cockpit-door", (-8.24, 0, 1.6), (-8.51, 0, 3.217))
    stand("archive-door", (-8.14, 9.45, 1.8), (-8.415, 9.45, 3.417))
    stand("workshop-door", (0, 8.78, 0.65), (0, 9.03, 2.267))
    stand("hull-record", (-1.1, -1.6, 0), (-1.38, -2.13, 0.68))
    for x, y, z, c in [
        (-8.5, 0, 1.6, "teal"),
        (0, 9, 0.65, "rose"),
        (-8.5, 9, 1.8, "sand"),
        (0, 0, 0, "teal"),
    ]:
        # Recessed arcades and suspended banners on the visible faces.
        for axis in ["x", "y"]:
            u, at = (y, x + 2.413) if axis == "x" else (x, y - 2.413)
            for j in [-1, 1]:
                panel(u + 1.09 * j, at, z - 9, 1.44, 7.99, axis, c)
                panel(
                    u + 1.09 * j,
                    at + (0.035 if axis == "x" else -0.035),
                    z - 9,
                    1.22,
                    7.85,
                    axis,
                    "jade" if c == "teal" else "plum" if c == "rose" else "wood",
                )
            if x == 0 and y == 0 and axis == "y":
                continue
            wall(
                x + 2.48 if axis == "x" else x,
                y - 2.48 if axis == "y" else y,
                z - 1.91,
                0.6,
                0.065,
                2.83,
                c,
                axis,
            )
            wall(
                x + 2.52 if axis == "x" else x,
                y - 2.52 if axis == "y" else y,
                z - 3.14,
                0.6,
                0.032,
                0.08,
                "gold",
                axis,
            )
            ball(
                x + 2.525 if axis == "x" else x,
                y - 2.525 if axis == "y" else y,
                z - 2.35,
                0.105,
                0.105,
                0.105,
                "gold",
            )
    for u in [-10.32, -9.38]:
        panel(u, -1.59, 2.37, 0.26, 1.53, "y", "jade")
    for u in [9.75, 10.36, 10.97]:
        panel(u, 1.69, 1.37, 0.24, 1.41, "x", "wine")
    for u in [-10.21, -9.43]:
        panel(u, 7.81, 2.56, 0.25, 1.51, "y", "sand")
    # Separate small gardens float beyond the traversable circuit.
    for x, y, z, r in [
        (-16, -1.5, -0.9, 0.98),
        (2.3, 15, -2.3, 1.18),
        (-14, -3.8, -3.7, 0.48),
        (4.7, 14.6, -4, 0.53),
    ]:
        cyl(x, y, z - 1.35, 0.06, 2.7 * r, "sand", r, 8)
        cyl(x, y, z - 1.35 + 1.35 * r, r, 0.14, "ivory", n=8)
        spire(x, y, z - 1.26 + 1.35 * r, r * 1.2)
        spire(x + r * 0.46, y, z - 1.26 + 1.35 * r, r * 0.65, "leaf")

"""Navigation deck and workshop models, plus the common room dispatcher."""

from math import cos, pi, sin, sqrt

from archive import arcade, cove, face, lectern, return_mark, undergraduate, vault
from model import (
    arch,
    ball,
    bar,
    block,
    box,
    bridge,
    cyl,
    effects,
    fall,
    hoop,
    lamp,
    orbit,
    panel,
    pool,
    pt,
    robot,
    setup,
    slab,
    spawn,
    spire,
    stand,
    tree,
)


def build(name):
    {
        "life": life,
        "graduate": graduate,
        "undergraduate": undergraduate,
        "vault": vault,
    }[name]()


def life():
    setup(60, 785, 634)
    slab(0, 0, 0, 6, 6, "teal", deep=12)
    slab(-7.55, 0, 0.72, 5.1, 6, "jade", deep=12)
    slab(-1, 7.8, 1.6, 6.4, 4.8, "teal", deep=14)
    bridge(-3, 0, 0, "x", 2, 2.4, 0.72, 5)
    bridge(-0.85, 3, 0, "y", 2.4, 2.5, 1.6, 9)
    for a in [
        (0, 0, 0, 6, 6, "gold", "jade"),
        (-7.55, 0, 0.72, 5.1, 6, "mint", "pine"),
        (-1, 7.8, 1.6, 6.4, 4.8, "mint", "jade"),
    ]:
        arcade(*a)
    return_mark(2.18, -2.18, 0)
    spawn["default"] = pt(0.62, -0.7, 0)
    stand("life-exit", (2.13, -2.13, 0))
    # The star chart stands beside the pilot's navigation sphere.
    block(-8.99, 0, 0.72, 2.24, 5.9)
    block(-7.22, 1.59, 0.72, 1.3, 1.32)
    stand("cockpit-log", (-6.6, 0.64, 0.72), (-7.22, 1.59, 1.63))
    lectern(-7.22, 1.59, 0.72, 0.82)
    for y in (-1.92, 0, 1.92):
        arch(y, -8.95, 0.72, 1.92, 1.98, 3.46, 0.68, 2.35, "x", "teal")
        box(-8.95, y, 4.24, 2.12, 1.92, 0.16, "ivory")
        for u in [-0.89, 0.89]:
            box(-7.938, y + u, 1.83, 0.11, 0.08, 2.24, "gold")
        lamp(-8.3, y, 4.31, 0.87)
    # The armillary is mounted on a detached observatory drum.
    x, y, z = -6.66, 6.61, 0.61
    cyl(x, y, z - 6, 2.22, 11.86, "jade", n=32)
    for h, r, c in [
        (-0.44, 2.29, "gold"),
        (-0.25, 2.32, "teal"),
        (-0.09, 2.39, "ivory"),
        (0.08, 1.85, "gold"),
    ]:
        cyl(x, y, z + h, r, 0.18, c)
    orbit(x, y, z + 0.16, 2.19)
    effects.append(["orrery", *pt(x, y, z + 0.16 + 2.19 + 0.45), 118])
    for i in range(12):
        t = i * pi / 6
        lamp(x + 2.09 * cos(t), y + 2.09 * sin(t), z, 0.53)
    # Flight suit helmet on a display stand. Bright, readable golden rank marks.
    block(-1.24, 9.42, 1.6, 5.92, 1.55)
    block(-0.48, 7.94, 1.6, 2.16, 1.53)
    stand("profile-badge", (-0.48, 6.73, 1.6), (-0.48, 7.19, 2.35))
    box(-1.24, 9.43, 2.97, 5.85, 1.43, 2.74, "jade", 0.11)
    box(-1.24, 9.43, 4.36, 6.01, 1.59, 0.19, "ivory")
    for u in [-3.65, -2.87, -2.09, 0.75, 1.38]:
        panel(u, 8.69, 1.94, 0.43, 1.97, "y", "pine")
    for u in [-3.54, -2.8, 1.12]:
        spire(u, 9.45, 4.45, 0.86)
    box(-0.48, 7.94, 2.16, 2.11, 1.5, 1.12, "teal")
    box(-0.48, 7.94, 2.76, 2.19, 1.59, 0.13, "gold")
    robot(-0.48, 7.94, 2.84, 0.62)
    _pos, tile, disk = face(-0.48, 7.18, 1.6, "y")
    for i in range(3):
        tile((i - 1) * 0.21, 0.03, 0.65, 0.14, 0.06, 0.43, "gold")
    disk(0, 0.095, 0.42, 0.22, 0.12, "gold")
    disk(0, 0.16, 0.42, 0.12, 0.02, "light")
    # A short-wave set on the lower landing.
    block(-1.9, 1.84, 0, 1.51, 1.08)
    stand("sleeping-signal", (-0.93, 1.24, 0), (-1.91, 1.33, 1.09))
    box(-1.9, 1.84, 0.34, 1.51, 1.08, 0.68, "jade")
    box(-1.9, 1.84, 0.71, 1.57, 1.14, 0.08, "gold")
    box(-1.9, 1.84, 1.08, 1.3, 0.86, 0.68, "rose", 0.12)
    _pos, tile, disk = face(-1.9, 1.4, 0.75, "y")
    tile(0.24, 0.013, 0.36, 0.51, 0.05, 0.27, "ink")
    for i in range(3):
        disk(0.09 + i * 0.14, 0.068, 0.36, 0.035, 0.04, "light")
    for i in range(4):
        tile(-0.48 + i * 0.093, 0.018, 0.34, 0.052, 0.04, 0.35, "wine")
    bar((-2.38, 1.94, 1.41), (-2.72, 1.94, 2.31), 0.021, "gold")
    ball(-2.72, 1.94, 2.31, 0.071, 0.071, 0.071, "light")
    pool(2.21, 0.55, 0, 1.49, 3.59)
    fall(3.045, 0.56, 0.08, 3.44, "x")
    for a in [(-10.5, -3.5, -1, 1.12, "teal"), (4, 9, -2, 0.8, "jade")]:
        cove(*a)
    tree(-6.34, -2.48, 0.72, 0.88)
    block(-6.34, -2.48, 0.72, 0.52, 0.52)
    for a in [
        (-1.57, -2.53, 0),
        (-5.51, 2.45, 0.72),
        (1.78, 6.03, 1.6),
        (-3.8, 6, 1.6),
    ]:
        lamp(*a)


def graduate():
    setup(55, 792, 621)
    slab(0, 0, 0, 7, 7, "peach", deep=11)
    slab(-8.17, 0.33, 1.33, 4.94, 6.44, "rose", deep=12)
    slab(0.08, 8.6, 0.69, 6.84, 5.04, "peach", deep=12)
    bridge(-3.5, 0.33, 0, "x", 2.2, 2.35, 1.33, 8)
    bridge(0.5, 3.5, 0, "y", 2.58, 2.29, 0.69, 5)
    for a in [
        (0, 0, 0, 7, 7, "peach", "wine"),
        (-8.17, 0.33, 1.33, 4.94, 6.44, "gold", "wine"),
        (0.08, 8.6, 0.69, 6.84, 5.04, "rose", "plum"),
    ]:
        arcade(*a)
    spawn["default"] = pt(0.67, -0.72, 0)
    return_mark(2.65, -2.65, 0)
    stand("graduate-exit", (2.65, -2.65, 0))
    # Left bench and the tiny caretaker.
    block(-9.51, 0.33, 1.33, 2.22, 6.41)
    block(-7.82, 0.4, 1.33, 1.28, 4.85)
    stand("project-console", (-6.72, 0.29, 1.33), (-7.68, 0.34, 2.87))
    stand("tiny-repairer", (-6.67, 2.43, 1.33), (-7.8, 2.16, 2.83))
    box(-9.52, 0.33, 2.9, 2.15, 6.34, 3.14, "rose", 0.11)
    box(-9.52, 0.33, 4.52, 2.32, 6.45, 0.21, "ivory")
    box(-9.52, 0.33, 4.65, 2.18, 6.39, 0.085, "gold")
    for y in [-1.8, -0.69, 0.42]:
        cyl(-9.47, y, 4.82, 0.37, 0.33, "wine")
        h = 1.4 + (y + 1.8) * 0.47
        cyl(-9.47, y, 4.93 + h / 2, 0.29, h, "rose")
        cyl(-9.47, y, 4.94 + h, 0.38, 0.16, "gold")
        cyl(-9.47, y, 5.03 + h, 0.27, 0.01, "wine")
        effects.append(["steam", *pt(-9.47, y, 5.04 + h), 12])
    _pos, tile, disk = face(-8.42, 0.33, 1.33, "x")
    for u in [-2.4, -1.85, -1.3, 1.3, 1.85, 2.4]:
        tile(u, 0.01, 1.65, 0.24, 0.05, 2.18, "wine")
    box(-7.82, 0.4, 1.81, 1.28, 4.85, 0.96, "jade")
    box(-7.82, 0.4, 2.33, 1.35, 4.97, 0.16, "gold")
    tile(0, 0.54, 1.7, 1.82, 0.29, 1.31, "ink", 0.09)
    tile(0, 0.71, 1.7, 1.58, 0.08, 1.09, "teal")
    for i, w in enumerate([0.51, 0.87, 0.71, 1.08]):
        tile(-0.59 + w / 2, 0.774, 2.02 - 0.18 * i, w, 0.03, 0.057, "light")
    for i in range(3):
        tile(
            -1.68,
            0.69,
            1.12 + 0.1 * i,
            0.53,
            0.56,
            0.094,
            ["ivory", "wine", "peach"][i],
        )
    robot(-7.81, 2.16, 2.41, 0.33)
    # Clutch gear suspension in the open centre.
    crane_gantry()
    block(0.08, 10.21, 0.69, 6.79, 1.81)
    block(2.16, 8.64, 0.69, 1.8, 1.32)
    stand("workshop-notes", (2.08, 7.48, 0.69), (2.16, 8.64, 1.83))
    lectern(2.16, 8.64, 0.69)
    stand("circuit-console", (-1.7, 8.81, 0.69), (-1.7, 9.25, 2.41))
    box(0.08, 10.21, 2.14, 6.75, 1.77, 2.9, "teal")
    box(0.08, 10.21, 3.62, 6.86, 1.98, 0.19, "ivory")
    _pos, tile, disk = face(-1.7, 9.32, 0.69, "y")
    tile(0, 0.01, 1.61, 2.38, 0.18, 2.14, "gold")
    tile(0, 0.12, 1.61, 2.17, 0.1, 1.93, "jade")
    for i, u in enumerate([-0.81, 0, 0.81]):
        for j in [-1, 1]:
            disk(u, 0.2, 1.61 + j * 0.49, 0.15, 0.15, "light" if i == 1 else "gold")
            tile(u * 0.5, 0.2, 1.61 + j * 0.49, 0.8, 0.044, 0.04, "cream")
        tile(u, 0.21, 1.61, 0.036, 0.044, 0.96, "cream")
    for i in range(4):
        panel(0.23 + i * 0.8, 9.29, 1.13, 0.45, 1.75, "y", "jade")
    for i in [1.15, 2.6]:
        tree(i, 10.33, 3.72, 0.97)
    # Cabinet is solid at its actual 3D footprint; the visitor stands by the joystick.
    x, y = -1.92, 2.09
    block(x, y, 0, 1.85, 1.76)
    stand("arcade-terminal", (x, 0.73, 0), (x, y - 0.76, 1.69))
    _pos, tile, disk = face(x, y, 0, "y")
    tile(0, 0, 1.08, 1.81, 1.52, 2.16, "red", 0.13)
    tile(0, 0.78, 1.69, 1.51, 0.1, 0.96, "night")
    tile(0, 0.06, 2.32, 1.86, 1.73, 0.45, "rose", 0.11)
    tile(0, 0.95, 2.34, 1.42, 0.047, 0.21, "gold")
    tile(0, 0.78, 1.12, 1.84, 0.58, 0.18, "ink")
    tile(0, 0.79, 0.5, 1.26, 0.11, 0.74, "wine")
    for i in range(3):
        for j in range(3):
            if i == 1 or j == 1:
                tile(
                    (i - 1) * 0.14,
                    0.85,
                    1.68 + (j - 1) * 0.14,
                    0.145,
                    0.05,
                    0.145,
                    "light",
                )
    bar((x - 0.48, y - 0.91, 1.21), (x - 0.48, y - 0.91, 1.49), 0.042, "gold")
    ball(x - 0.48, y - 0.91, 1.49, 0.11, 0.11, 0.11, "amber")
    for i in [0.18, 0.44]:
        cyl(x + i, y - 0.92, 1.22, 0.105, 0.1, "mint")
    for a in [
        (-2.96, -2.67, 0),
        (3.04, 2.76, 0),
        (-6.12, -2.28, 1.33),
        (3.02, 6.63, 0.69),
    ]:
        lamp(*a)
    for a in [(-13, -3, -1, 0.84, "wine"), (3.4, 12.7, -1.74, 1.09, "peach")]:
        cove(*a)


def crane_gantry():
    x, y, z = -7.3, 7.3, -0.92
    cyl(x, y, z - 6.03, 2.34, 12, "wine", n=12)
    cyl(x, y, z, 2.46, 0.21, "gold", n=12)
    cyl(x, y, z + 0.12, 2.38, 0.13, "ivory", n=12)
    for s in [-1, 1]:
        box(
            x + 1.43 * s, y + 1.43 * s, z + 2.92, 0.48, 0.48, 5.57, "wine", 0.03, pi / 4
        )
        box(x + 1.43 * s, y + 1.43 * s, z + 0.46, 0.7, 0.7, 0.69, "gold", 0.03, pi / 4)
    box(x, y, z + 5.58, 4.79, 0.62, 0.52, "rose", 0.06, pi / 4)
    box(x, y, z + 5.9, 4.92, 0.67, 0.12, "gold", 0.04, pi / 4)
    for s in [-1, 1]:
        bar(
            (x + 0.66 * s, y + 0.66 * s, z + 5.36),
            (x + 0.66 * s, y + 0.66 * s, z + 3.73),
            0.047,
            "ink",
        )
    t = (pi / 2, 0, pi / 4)
    hoop(x, y, z + 2.85, 1.39, 0.265, "gold", t)
    for i in range(12):
        a = i * pi / 6
        box(
            x + 1.68 * cos(a) / sqrt(2),
            y + 1.68 * cos(a) / sqrt(2),
            z + 2.85 + 1.68 * sin(a),
            0.38,
            0.35,
            0.35,
            "gold",
            0.034,
            pi / 4,
        )
        if i % 2 == 0:
            bar(
                (x, y, z + 2.85),
                (
                    x + cos(a) / sqrt(2) * 1.33,
                    y + cos(a) / sqrt(2) * 1.33,
                    z + 2.85 + sin(a) * 1.33,
                ),
                0.117,
                "gold",
            )
    cyl(x, y, z + 2.85, 0.58, 0.5, "teal", rot=t)
    cyl(x + 0.2, y - 0.2, z + 2.85, 0.34, 0.16, "light", rot=t)
    effects.append(["eye", *pt(x + 0.26, y - 0.26, z + 2.85), 18])

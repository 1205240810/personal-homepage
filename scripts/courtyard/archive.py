"""The library and the keeper's treasury, modelled in shared stage units."""

import random
from math import cos, pi, sin, sqrt

from model import (
    S,
    arch,
    bar,
    bg,
    block,
    book,
    box,
    bridge,
    cyl,
    dome,
    effects,
    finial,
    hoop,
    lamp,
    mesh,
    panel,
    portal,
    pt,
    setup,
    slab,
    spawn,
    spire,
    stand,
    tree,
)


def reading_floor():
    setup(57, 789, 633)
    slab(0, 0, 0, 5.8, 5.8, "sand", deep=11)
    slab(-8.6, 0, 1.55, 5.2, 5.8, "peach", deep=12)
    slab(0, 8.25, 0.8, 5.8, 4.7, "sand", deep=11)
    bridge(-2.9, 0, 0, "x", 3.1, 2.2, 1.55, 9)
    bridge(0, 2.9, 0, "y", 3, 2.2, 0.8, 6)
    block(-1.46, 1.56, 0, 2.25, 1.69)
    block(-10.29, 0, 1.55, 1.9, 5.76)
    block(0, 9.99, 0.8, 5.78, 1.28)
    block(1.73, 8.63, 0.8, 1.44, 1.08)
    block(-1.8, 8.72, 0.8, 1.18, 0.94)
    spawn.update(default=pt(0.55, -0.55, 0))
    spawn["private-door"] = pt(-8.28, 0, 1.55)
    stand("undergraduate-exit", (2.08, -2.08, 0), (2.18, -2.18, 0.04))
    stand("all-articles", (0.16, 0.38, 0), (-1.46, 1.56, 1.33))
    stand("private-door", (-8.92, 0, 1.55), (-9.35, 0, 2.96))
    stand("competition-log", (1.55, 7.65, 0.8), (1.73, 8.63, 1.92))
    stand("folded-page", (-1.5, 7.89, 0.8), (-1.8, 8.72, 2.28))


def treasury_floor():
    setup(59, 782, 646)
    slab(0, 0, 0, 5, 5, "slate", deep=11)
    slab(-7.35, 0, 0.6, 4.9, 5, "blue", deep=12)
    slab(0, 8.3, 2.15, 5.6, 5.2, "plum", deep=13)
    bridge(-2.5, 0, 0, "x", 2.4, 2.05, 0.6, 4)
    bridge(0, 2.5, 0, "y", 3.2, 2.2, 2.15, 11)
    block(-8.95, 0, 0.6, 1.77, 5)
    block(-7.54, 1.28, 0.6, 1.7, 1.32)
    block(0, 9.95, 2.15, 5.55, 2.02)
    block(-1.64, 1.59, 0, 1.2, 1.3)
    spawn.update(default=pt(0.38, -0.38, 0))
    stand("vault-exit", (1.86, -1.86, 0), (2.02, -2.02, 0.04))
    stand("vault-notebook", (-7.04, 0.12, 0.6), (-7.52, 1.28, 1.61))
    stand("vault-archive", (0, 8.32, 2.15), (0, 8.93, 3.92))
    stand("vault-inscription", (1.76, 8.3, 2.15), (1.78, 8.91, 3.64))


def undergraduate():
    reading_floor()
    gallery()


def vault():
    treasury_floor()
    treasury()


# Most faces are built along one of the two outside walls. Keeping all
# inlays in a local frame prevents small offsets from drifting off the wall.
def face(x, y, z, axis):
    def pos(u, d, h):
        return (x + u, y - d, z + h) if axis == "y" else (x + d, y + u, z + h)

    def tile(u, d, h, w, t, H, c, b=0.012):
        return box(
            *pos(u, d, h), w if axis == "y" else t, t if axis == "y" else w, H, c, b
        )

    def disc(u, d, h, r, t, c, n=48):
        return cyl(
            *pos(u, d, h),
            r,
            t,
            c,
            n=n,
            rot=(pi / 2, 0, 0) if axis == "y" else (0, pi / 2, 0),
        )

    return pos, tile, disc


def shelf(x, y, z, w, h, axis, rows):
    _pos, tile, _disc = face(x, y, z, axis)
    tile(0, 0, h / 2, w, 0.15, h, "5a323e")
    tile(-w / 2, 0.06, h / 2, 0.09, 0.24, h + 0.07, "wood")
    tile(w / 2, 0.06, h / 2, 0.09, 0.24, h + 0.07, "wood")
    for j in range(rows + 1):
        tile(0, 0.07, j * h / rows, w, 0.28, 0.065, "sand")
    for j in range(rows):
        xx = -w / 2 + 0.06
        while xx < w / 2 - 0.13:
            width = random.uniform(0.089, 0.17)
            height = h / rows * random.uniform(0.54, 0.86)
            color = random.choice(
                ["rose", "wine", "peach", "teal", "gold", "slate", "cream", "jade"]
            )
            tile(
                xx + width / 2,
                0.111,
                j * h / rows + 0.04 + height / 2,
                width - 0.009,
                0.12,
                height,
                color,
                0.005,
            )
            if random.random() < 0.34:
                tile(
                    xx + width / 2,
                    0.175,
                    j * h / rows + 0.04 + height * 0.73,
                    width * 0.79,
                    0.008,
                    0.024,
                    "gold",
                    0,
                )
            xx += width
            if random.random() < 0.11:
                xx += 0.11


def return_mark(x, y, z):
    hoop(x, y, z + 0.019, 0.45, 0.021, "gold")
    hoop(x, y, z + 0.018, 0.51, 0.008, "gold")
    for dx, dy in [(-0.2, -0.025), (0.025, 0.2)]:
        bar((x + dx, y + dy, z + 0.025), (x + 0.19, y - 0.19, z + 0.025), 0.032, "gold")


def arcade(x, y, z, w, d, color, inner):
    for axis in ["x", "y"]:
        a = x + w / 2 - 0.087 if axis == "x" else y - d / 2 + 0.087
        mid = y if axis == "x" else x
        size = (d if axis == "x" else w) - 0.48
        sgn = 1 if axis == "x" else -1
        panel(mid, a, z - 11, size, 10.28, axis, color)
        panel(mid, a + sgn * 0.035, z - 11, size - 0.23, 10.1, axis, inner)
        for j in [-1, 1]:
            u = mid + j * size * 0.31
            panel(u, a + sgn * 0.065, z - 11, 0.38, 8.83, axis, color)
        _pos, tile, disc = face(
            x + w / 2 if axis == "x" else x, y if axis == "x" else y - d / 2, z, axis
        )
        tile(0, 0.00, -1.36, 0.44, 0.042, 1.8, color)
        tile(0, 0.03, -2.14, 0.44, 0.018, 0.046, "gold")
        disc(0, 0.036, -1.63, 0.095, 0.03, "gold")


def crane(x, y, z, s):
    pts = [
        (0, 0, 0.19),
        (0.08, 0.04, 0.4),
        (-0.54, 0, 0.39),
        (0.2, 0, 0.27),
        (0.37, 0, 0.65),
        (0.54, 0, 0.56),
        (-0.15, -0.6, 0.85),
        (-0.15, 0.6, 0.85),
        (-0.12, 0, 0.16),
    ]
    v = [
        (x + s * (a + b) / sqrt(2), y + s * (a - b) / sqrt(2), z + s * h)
        for a, b, h in pts
    ]
    for f, c in [
        ([0, 1, 2], "snow"),
        ([0, 3, 4], "snow"),
        ([3, 4, 5], "cream"),
        ([0, 6, 1], "snow"),
        ([0, 1, 7], "cream"),
        ([0, 6, 8], "cream"),
        ([1, 8, 7], "ivory"),
    ]:
        mesh(v, [f], c)


def lectern(x, y, z, s=1):
    box(x, y, z + 0.075 * s, 1.63 * s, 1.04 * s, 0.15 * s, "wine")
    box(x, y, z + 0.45 * s, 1.34 * s, 0.81 * s, 0.75 * s, "wood")
    box(x, y, z + 0.79 * s, 1.77 * s, 1.17 * s, 0.12 * s, "gold")
    box(x, y, z + 0.88 * s, 1.78 * s, 1.18 * s, 0.12 * s, "plum")
    book(x, y, z + 0.94 * s, 1.21 * s)
    for sign in [-1, 1]:
        for i in range(4):
            xx = x + sign * 0.335 * s
            o = box(
                0, 0, 0, (0.37 if i < 3 else 0.24) * s, 0.018 * s, 0.006 * s, "sand", 0
            )
            o.rotation_euler[1] = -sign * 0.22
            o.location = (xx, y + (0.27 - i * 0.108) * s, z + 1.186 * s)
    box(x + 0.016 * s, y - 0.34 * s, z + 1.12 * s, 0.067 * s, 0.5 * s, 0.021 * s, "red")
    box(
        x + 0.016 * s, y - 0.585 * s, z + 0.93 * s, 0.067 * s, 0.02 * s, 0.38 * s, "red"
    )


def cove(x, y, z, r, c):
    cyl(x, y, z - 1.22 * r, 0.03 * r, 2.4 * r, c, r, 8)
    cyl(x, y, z, r, 0.12, "ivory", n=8)
    spire(x, y, z + 0.04, r * 1.06, "pine")
    spire(x + 0.33 * r, y - 0.21 * r, z + 0.04, r * 0.6, "leaf")


def gallery():
    bg.inputs[0].default_value = (0.89, 0.67, 0.91, 1)
    S.objects["Sun"].data.color = (1, 0.74, 0.53)
    for args in [
        (0, 0, 0, 5.8, 5.8, "peach", "wine"),
        (-8.6, 0, 1.55, 5.2, 5.8, "wine", "plum"),
        (0, 8.25, 0.8, 5.8, 4.7, "wood", "wine"),
    ]:
        arcade(*args)
    return_mark(2.13, -2.13, 0)
    lectern(-1.46, 1.56, 0, 1.27)
    for x, y in [(-2.53, -1.5), (1.5, 2.52), (-0.9, -2.53), (2.54, 0.93)]:
        lamp(x, y, 0, 0.84)
    # Double-height revolving stacks hide a private arched doorway.
    x = -10.28
    box(x, 0, 3.83, 1.8, 5.74, 4.56, "wine", 0.08)
    box(x, 0, 6.14, 1.95, 5.88, 0.17, "peach")
    box(x, 0, 6.25, 1.87, 5.8, 0.06, "gold")
    for y in [-1.89, 1.89]:
        shelf(-9.365, y, 1.8, 1.31, 3.97, "x", 6)
    shelf(x, -2.88, 1.81, 1.38, 3.95, "y", 6)
    portal(-9.36, 0, 1.55, "x", 1.44, 2.57)
    _pos, tile, disc = face(-9.36, 0, 1.55, "x")
    disc(0, 0.06, 3.53, 0.53, 0.09, "gold")
    disc(0, 0.14, 3.53, 0.43, 0.09, "plum")
    disc(0, 0.21, 3.53, 0.17, 0.08, "light")
    for j in range(12):
        t = j * pi / 6
        tile(0.57 * cos(t), 0.07, 3.53 + 0.57 * sin(t), 0.115, 0.08, 0.115, "gold")
    for y, h in [
        (-2.44, 0.43),
        (-2.06, 0.83),
        (-1.69, 0.67),
        (1.38, 0.63),
        (1.81, 0.91),
        (2.25, 0.49),
    ]:
        box(
            x,
            y,
            6.26 + h / 2,
            0.92,
            0.29,
            h,
            random.choice(["rose", "teal", "cream", "wine"]),
        )
        box(x + 0.47, y, 6.26 + h * 0.74, 0.014, 0.27, 0.043, "gold")
    # Memorial moon window at the centre of the composition. Its bronze
    # annulus is suspended on the underside of the book vault.
    moon(-7.18, 7.18, 0.79)
    # The east terrace holds a competition album and a folded paper bird.
    box(0, 9.99, 2.03, 5.74, 1.15, 2.46, "peach")
    box(0, 9.99, 3.29, 5.9, 1.31, 0.13, "ivory")
    box(0, 9.99, 3.38, 5.86, 1.27, 0.056, "gold")
    for x in [-1.83, 0, 1.83]:
        shelf(x, 9.407, 1.02, 1.58, 1.96, "y", 3)
    for y in [9.7, 10.26]:
        spire(-2.49, y, 3.42, 0.96 if y < 10 else 0.66)
    tree(2.11, 10, 3.42, 1.14, "rose")
    lectern(1.73, 8.63, 0.8, 0.83)
    for x in [1.29, 2.17]:
        cyl(x, 8.99, 1.83, 0.126, 0.18, "gold", 0.21)
    cyl(-1.8, 8.72, 1.22, 0.43, 0.84, "plum")
    cyl(-1.8, 8.72, 1.68, 0.51, 0.09, "gold")
    book(-1.8, 8.72, 1.74, 0.76)
    crane(-1.8, 8.72, 1.91, 1.14)
    for args in [(-13, -2.4, -1, 0.94, "peach"), (2.8, 12.8, -1.65, 0.77, "plum")]:
        cove(*args)


def moon(x, y, z):
    effects.append(["moon", *pt(x, y, z + 2.34), 118])
    cyl(x, y, z - 6.2, 2.47, 10.12, "plum", 2.47, 12)
    cyl(x, y, z - 1.05, 2.56, 0.2, "gold", n=12)
    cyl(x, y, z - 0.91, 2.59, 0.12, "cream", n=12)
    cyl(x, y, z - 0.51, 0.49, 0.73, "wine")
    tilt = (pi / 2, 0, pi / 4)
    for r, t, c in [
        (2.56, 0.21, "peach"),
        (2.81, 0.038, "gold"),
        (2.31, 0.045, "gold"),
    ]:
        hoop(x, y, z + 2.34, r, t, c, tilt)
    for i in range(24):
        a = i * pi / 12
        bar(
            (
                x + 2.51 * cos(a) / sqrt(2),
                y + 2.51 * cos(a) / sqrt(2),
                z + 2.34 + 2.51 * sin(a),
            ),
            (
                x + 2.79 * cos(a) / sqrt(2),
                y + 2.79 * cos(a) / sqrt(2),
                z + 2.34 + 2.79 * sin(a),
            ),
            0.027,
            "gold",
        )
    # Carved crescent in the same vertical plane as the circular opening.
    v = []
    for i in range(49):
        a = 0.37 * pi + 1.26 * pi * i / 48
        u = 1.24 * cos(a)
        h = 1.24 * sin(a)
        v.append((x + u / sqrt(2), y + u / sqrt(2), z + 2.34 + h))
    for i in range(49):
        a = 1.5 * pi - 0.94 * pi * i / 48
        u = 0.45 + 1.14 * cos(a)
        h = 1.14 * sin(a)
        v.append((x + u / sqrt(2), y + u / sqrt(2), z + 2.34 + h))
    mesh(v, [list(range(len(v)))], "light")
    for i, (u, h) in enumerate([(1, 0.54), (0.42, -0.38), (1.43, -0.44), (-1.5, 1)]):
        px = x + u / sqrt(2)
        py = y + u / sqrt(2)
        cyl(px, py, z + 2.34 + h + 0.1, 0.094, 0.2, "light", 0, 4, 0)
        cyl(px, py, z + 2.34 + h - 0.1, 0, 0.2, "light", 0.094, 4, 0)


def treasury():
    bg.inputs[0].default_value = (0.37, 0.52, 0.91, 1)
    S.objects["Sun"].data.color = (0.91, 0.78, 0.91)
    for a in [
        (0, 0, 0, 5, 5, "gold", "blue"),
        (-7.35, 0, 0.6, 4.9, 5, "lilac", "night"),
        (0, 8.3, 2.15, 5.6, 5.2, "rose", "plum"),
    ]:
        arcade(*a)
    return_mark(2.02, -2.02, 0)
    # A sheltered chamber for the diary beneath a domed arcade.
    for u in [-1.19, 1.19]:
        arch(u, -8.96, 0.6, 2.38, 1.64, 3.77, 0.95, 2.14, "x", "blue")
        box(-8.96, u, 4.42, 1.81, 2.38, 0.17, "ivory")
        dome(-8.96, u, 4.53, 0.82, "teal")
        lamp(-8.41, u, 0.61, 1.1)
    lectern(-7.54, 1.28, 0.6, 0.87)
    tree(-5.51, -1.74, 0.6, 1.04, "lilac")
    block(-5.51, -1.74, 0.6, 0.56, 0.56)
    # Safe with a twelve-position lock and a brass name plate.
    box(0, 9.95, 4.2, 5.48, 1.96, 4.1, "plum", 0.14)
    box(0, 9.95, 6.3, 5.63, 2.07, 0.18, "gold")
    box(0, 9.95, 6.48, 5.72, 2.21, 0.19, "ivory")
    for x in [-2.3, 2.3]:
        finial(x, 9.95, 6.6)
    pos, tile, disk = face(0, 8.96, 2.15, "y")
    for d, r, c in [
        (0, 1.71, "gold"),
        (0.08, 1.58, "wine"),
        (0.16, 1.46, "blue"),
        (0.25, 1.22, "gold"),
        (0.34, 1.11, "jade"),
        (0.43, 0.48, "gold"),
        (0.55, 0.32, "light"),
    ]:
        disk(0, d, 2.04, r, 0.15, c)
    for i in range(12):
        t = i * pi / 6
        disk(1.34 * cos(t), 0.28, 2.04 + 1.34 * sin(t), 0.064, 0.055, "gold")
        if i % 2 == 0:
            bar(
                pos(0, 0.52, 2.04),
                pos(0.91 * cos(t), 0.52, 2.04 + 0.91 * sin(t)),
                0.047,
                "gold",
            )
    effects.append(["eye", *pt(*pos(0, 0.66, 2.04)), 17])
    tile(2.04, 0.07, 1.6, 0.7, 0.12, 0.64, "gold")
    for i in range(3):
        tile(2.04, 0.143, 1.77 - 0.14 * i, 0.43, 0.02, 0.032, "plum")
    for i in range(3):
        tile(-2.17, 0.05, 2.32 + i * 0.21, 0.55, 0.09, 0.08, "gold")
    for a in [
        (-2.02, -1.79, 0),
        (1.84, 1.96, 0),
        (-5.34, 2.06, 0.6),
        (-2.45, 6.04, 2.15),
        (2.49, 6.09, 2.15),
    ]:
        lamp(*a)
    cyl(-1.64, 1.59, 0.24, 0.62, 0.48, "slate")
    cyl(-1.64, 1.59, 0.51, 0.65, 0.08, "gold")
    tree(-1.64, 1.59, 0.54, 1.33, "rose")
    for a in [
        (-13.6, -1.08, -1, 0.78, "slate"),
        (3.4, 11.63, -2.89, 1.03, "plum"),
        (-6, 6, -2.49, 1.52, "blue"),
    ]:
        cove(*a)

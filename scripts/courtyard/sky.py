"""Layered mountain silhouettes and low cloud banks behind the rendered stage."""

import random

import numpy as np
from PIL import Image, ImageDraw


def backdrop(name, w, h, image):
    y = np.linspace(0, 1, h)[:, None, None]
    top, mid, low, rock = {
        "hub": ("#65bfce", "#ffeac5", "#f5b6a9", "#528d9b"),
        "life": ("#498cb7", "#ffebc8", "#93d6d2", "#447c9d"),
        "undergraduate": ("#6965a2", "#ffc9ab", "#d79dbd", "#765385"),
        "graduate": ("#e88975", "#ffe2ab", "#91c6bf", "#bc6757"),
        "vault": ("#172c51", "#8074aa", "#e5a4b6", "#292e5d"),
    }[name]

    def col(c):
        return np.array(list(bytes.fromhex(c[1:])), float)

    def blend(a, b, t):
        return a + (b - a) * np.clip(t, 0, 1)

    def gradient(a, b, c):
        return blend(blend(col(a), col(b), y / 0.69), col(c), (y - 0.69) / 0.31)

    def img(v):
        return Image.fromarray(np.broadcast_to(v, (h, w, 3)).astype("uint8")).convert(
            "RGBA"
        )

    def tint(a, b, t):
        return tuple(int(v) for v in blend(col(a), col(b), t))

    sky = img(gradient(top, mid, low))
    d = ImageDraw.Draw(sky)
    rng = random.Random(17)

    def circle(x, v, r, color):
        d.ellipse([(x - r) * w, v * h - r * w, (x + r) * w, v * h + r * w], fill=color)

    if name in ["undergraduate", "vault", "life"]:
        for _ in range(96):
            circle(
                rng.random(),
                rng.random() * 0.43,
                rng.uniform(0.00038, 0.0011),
                "#fff6da",
            )
    if name in ["hub", "graduate", "vault"]:
        x = 0.79 if name != "graduate" else 0.2
        circle(x, 0.21, 0.045, "#fff5cb")
        if name == "vault":
            circle(x - 0.014, 0.183, 0.041, tint(top, mid, 0.24))
    for j in range(3):
        x = -0.16
        while x < 1.2:
            v = rng.uniform(0.38, 0.64) + j * 0.135
            r = rng.uniform(0.075, 0.22)
            foot = v + rng.uniform(0.24, 0.45)
            pts = [
                (x - r, v + 0.53),
                (x - r * 0.46, v + 0.13),
                (x - r * 0.29, v + 0.15),
                (x, v),
                (x + 0.29 * r, v + 0.17),
                (x + 0.39 * r, v + 0.13),
                (x + r, foot),
                (x + r, 1.4),
                (x - r, 1.4),
            ]
            d.polygon(
                [(a * w, b * h) for a, b in pts], fill=tint(mid, rock, 0.22 + j * 0.19)
            )
            d.polygon(
                [
                    (a * w, b * h)
                    for a, b in (
                        pts[3:8]
                        + [
                            (x + r * 0.27, 1.4),
                            (x + r * 0.12, v + 0.19),
                            (x + 0.025 * r, v + 0.12),
                        ]
                    )
                ],
                fill=tint(mid, rock, 0.32 + j * 0.19),
            )
            x += rng.uniform(0.095, 0.22)
    for i in range(29):
        x = rng.uniform(-0.08, 1.08)
        v = rng.uniform(0.29, 0.95)
        r = rng.uniform(0.02, 0.119)
        color = tint(mid, "#fffcdb", 0.44)
        for dx, dy, k in [(0, 0, 1), (0.35, -0.06, 0.36), (-0.51, 0.07, 0.19)]:
            a = x + r * dx
            b = v + r * dy
            d.rounded_rectangle(
                ((a - r * k) * w, b * h, (a + r * k) * w, (b + 0.003 + r * 0.028) * h),
                radius=w * 0.003,
                fill=color,
            )
    haze = img(gradient(top, mid, low))
    mask = np.clip((y - 0.28) * 1.07 + 0.08, 0, 0.94)

    def alpha(f):
        return Image.fromarray(
            np.broadcast_to(f[:, :, 0] * 255, (h, w)).astype("uint8")
        )

    sky = Image.composite(haze, sky, alpha(mask))
    sky.alpha_composite(image)
    fog = np.clip((y - 0.79) / 0.225, 0, 1) ** 1.55
    return Image.composite(haze, sky, alpha(fog))

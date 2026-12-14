"""The archive is set into the chest of a resting automaton."""

from math import cos, pi, sin, sqrt

from model import bar, box, cyl, effects, hoop, pt


def guardian():
    # Local coordinates across the shoulders, toward the plaza, and up.
    def p(u, v, z):
        return (-11.8 + (u + v) / sqrt(2), 11.57 + (u - v) / sqrt(2), z)

    def plate(u, v, z, w, d, h, c, b=0.08):
        return box(*p(u, v, z), w, d, h, c, b, pi / 4)

    def disk(u, v, z, r, h, c):
        return cyl(*p(u, v, z), r, h, c, rot=(pi / 2, 0, pi / 4))

    def link(a, b, r, c):
        bar(p(*a), p(*b), r, c)

    def seam(u, v, z, w, h, c):
        plate(u, v, z, w, 0.04, h, c, 0.018)

    # Bronze astrolabe behind the helmet.
    hoop(*p(0, -1.65, 5.68), 2.48, 0.048, "gold", (pi / 2, 0, pi / 4))
    for i in range(25):
        t = i * pi / 24
        r = 2.48
        q = r + (0.24 if i % 4 == 0 else 0.09)
        link(
            (r * cos(t), -1.65, 5.68 + r * sin(t)),
            (q * cos(t), -1.65, 5.68 + q * sin(t)),
            0.026,
            "gold",
        )
    plate(0, 0, 2.4, 4.5, 2.7, 5, "jade", 0.52)
    plate(0, 0.28, 4.18, 4.7, 2.85, 1.87, "ivory", 0.54)
    plate(0, 0.25, 5.03, 2.12, 1.99, 0.56, "ink", 0.2)
    cyl(*p(0, 0.26, 5.28), 1.05, 0.17, "gold")
    # A single amber optical lens behind a deep visor.
    plate(0, 0.32, 6.36, 3.06, 2.55, 2.18, "ivory", 0.68)
    plate(0, 1.37, 6.35, 2.85, 0.73, 1.18, "ink", 0.32)
    plate(0, 1.73, 6.34, 2.36, 0.13, 0.85, "night", 0.08)
    for v, r, c in [(1.78, 0.53, "jade"), (1.86, 0.43, "gold"), (1.94, 0.315, "light")]:
        disk(0, v, 6.36, r, 0.13, c)
    effects.append(["eye", *pt(*p(0, 2.02, 6.36)), 15])
    plate(0, 0.27, 7.38, 0.42, 1.56, 0.19, "teal", 0.08)
    for s in (-1, 1):
        plate(s * 1.26, 1.27, 5.98, 0.44, 0.69, 0.93, "cream", 0.16)
        for j in range(3):
            seam(s * (0.73 + 0.14 * j), 1.615, 5.78, 0.064, 0.175, "jade")
        for u, r, c in [
            (1.48, 0.68, "jade"),
            (1.69, 0.5, "gold"),
            (1.82, 0.38, "ivory"),
        ]:
            cyl(*p(s * u, 0.34, 6.34), r, 0.23, c, rot=(0, pi / 2, pi / 4))
        plate(s * 1.63, -0.03, 7.11, 0.15, 0.24, 1.35 if s < 0 else 0.92, "gold")
        # Segmented shoulders and forearms. The knuckles rest on separate stone piers.
        link((s * 1.87, 0, 4), (s * 3.31, 0.12, 4), 0.61, "ink")
        plate(s * 3.1, 0, 4.17, 1.86, 2.13, 1.98, "ivory", 0.46)
        plate(s * 3.1, 0.02, 3.62, 1.9, 2.17, 0.27, "teal", 0.12)
        disk(s * 3.08, 1.03, 4.34, 0.38, 0.13, "sand")
        disk(s * 3.08, 1.13, 4.34, 0.23, 0.12, "gold")
        link((s * 3.2, 0.06, 3.53), (s * 3.94, 0.48, 2.43), 0.57, "ink")
        disk(s * 3.94, 0.5, 2.43, 0.69, 0.46, "jade")
        link((s * 3.94, 0.57, 2.43), (s * 4.05, 2.32, 2.28), 0.68, "cream")
        disk(s * 4.05, 2.14, 2.28, 0.7, 0.22, "gold")
        plate(s * 4.04, 2.67, 2.03, 1.6, 1, 1.03, "ivory", 0.24)
        plate(s * 4.04, 2.53, -3.83, 1.85, 1.48, 10.8, "sand", 0.09)
        plate(s * 4.04, 2.53, 1.52, 2, 1.59, 0.23, "ivory")
        for j in [-1, 0, 1]:
            u = s * 4.04 + j * 0.46
            plate(u, 3.12, 1.96, 0.43, 0.66, 0.75, "cream", 0.12)
            plate(u, 3.28, 1.55, 0.4, 0.4, 0.33, "ivory", 0.09)
        plate(s * 3.3, 2.76, 1.94, 0.36, 0.67, 0.48, "cream", 0.1)
        # Fine ballast cables between torso and upper arm.
        link((s * 1.87, 0.36, 3.29), (s * 2.88, 0.37, 2.64), 0.06, "gold")

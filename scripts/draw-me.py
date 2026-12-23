"""Draws the portrait at the chess board: python3 scripts/draw-me.py
Everything is painted from shapes and colours here; no photo goes in. It writes one sheet of
128 px layers, public/images/me/sheet.png, that src/components/Me.tsx stacks and moves."""
import sys
import cv2
import numpy as np
S, N = 832, 128          # painted large, then shrunk to pixels
rng = np.random.default_rng(7)
K = S / 820
hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)

def spline(p, closed=True, n=14):
    p = np.array(p, float); m = len(p); out = []
    g = (lambda i: p[i % m]) if closed else (lambda i: p[min(max(i, 0), m - 1)])
    for i in range(m if closed else m - 1):
        a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not closed: out.append(p[-1])
    return np.array(out) * K
def fill(p, blur=0, closed=True):
    m = np.zeros((S, S), np.uint8); cv2.fillPoly(m, [np.round(spline(p) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
    m = m.astype(np.float32) / 255
    return cv2.GaussianBlur(m, (0, 0), blur) if blur else m
def line(p, w, blur=0, taper=True):
    m = np.zeros((S, S), np.uint8); q = spline(p, False); n = len(q)
    for i in range(n - 1):
        t = i / (n - 1); k = w * K * ((0.35 + 0.65 * np.sin(np.pi * min(1, t * 1.02))) if taper else 1)
        cv2.line(m, tuple(int(v) for v in np.round(q[i] * 16)), tuple(int(v) for v in np.round(q[i + 1] * 16)), 255, max(1, round(k)), cv2.LINE_AA, 4)
    m = m.astype(np.float32) / 255
    return cv2.GaussianBlur(m, (0, 0), blur) if blur else m
def spot(x, y, rx, ry, rot=0):
    Y, X = np.mgrid[0:S, 0:S].astype(np.float32); X = X / K - x; Y = Y / K - y; c, s = np.cos(rot), np.sin(rot)
    return np.exp(-(((X * c + Y * s) / rx) ** 2 + ((-X * s + Y * c) / ry) ** 2))
class Layer:
    def __init__(s): s.c = np.zeros((S, S, 3), np.float32); s.a = np.zeros((S, S), np.float32)
    def put(s, m, col, k=1.0, clip=None):
        """Paint colour through mask m; with clip, only where clip allows and without adding coverage."""
        m = np.clip(m * k, 0, 1) * (1 if clip is None else clip); na = m + s.a * (1 - m)
        s.c = (hexc(col) * m[..., None] + s.c * (s.a * (1 - m))[..., None]) / np.maximum(na, 1e-6)[..., None]; s.a = na; return s

SKIN, WARM, DEEP, LIT = "#dca384", "#c9785f", "#8a5340", "#f3cbae"
# ---------------------------------------------------------------- body
def body():
    L = Layer()
    neck = fill([(322, 420), (306, 470), (290, 540), (330, 610), (420, 640), (500, 600), (528, 530), (502, 475), (486, 420)])
    L.put(neck, "#c98f72"); L.put(fill([(290, 400), (300, 470), (360, 525), (420, 540), (470, 510), (520, 440), (520, 380)], 12), "#7d4a38", .85, neck)
    L.put(line([(480, 470), (468, 540), (430, 600)], 16, 8), "#a56e55", .7, neck); L.put(spot(335, 565, 32, 38), LIT, .4, neck); L.put(spot(410, 600, 14, 12), "#9c6650", .6, neck)
    sh = fill([(286, 516), (180, 566), (84, 636), (34, 720), (0, 850), (0, 900), (840, 900), (840, 770), (800, 690), (735, 610), (640, 552), (545, 508), (520, 560), (480, 605), (415, 622), (350, 600), (305, 560)])
    L.put(sh, "#5f7569"); g = Layer
    L.put(fill([(180, 560), (90, 640), (60, 760), (200, 700), (320, 640), (300, 560)], 26), "#7c9486", .75, sh)
    L.put(fill([(560, 560), (700, 610), (780, 700), (840, 840), (640, 840), (600, 700)], 34), "#41544b", .75, sh)
    for p, w, k in [([(95, 640), (120, 720), (118, 830)], 9, .8), ([(745, 630), (712, 720), (715, 830)], 10, .8), ([(300, 640), (250, 720), (238, 830)], 18, .3), ([(520, 640), (600, 700), (640, 800)], 20, .35), ([(450, 700), (470, 770), (462, 830)], 14, .2)]: L.put(line(p, w, 5), "#33443c", k, sh)
    for p, w in [([(112, 660), (136, 740), (134, 830)], 7), ([(320, 650), (276, 730), (262, 830)], 10), ([(500, 650), (580, 715), (612, 810)], 10)]: L.put(line(p, w, 5), "#8ba394", .5, sh)
    band = [(292, 524), (318, 575), (360, 612), (415, 628), (478, 612), (522, 570), (545, 516)]
    L.put(line(band, 25, 0, False), "#566b60"); L.put(line([(x, y - 9) for x, y in band], 5, 1, False), "#7f978a", .8); L.put(line([(x, y + 13) for x, y in band], 5, 1.5, False), "#34453d", .8)
    return L
# ---------------------------------------------------------------- face without eyes or mouth
FACE = [(262, 215), (268, 330), (284, 375), (298, 418), (318, 455), (352, 484), (392, 497), (432, 494), (468, 472), (495, 436), (513, 392), (527, 340), (535, 280), (530, 215), (400, 170)]
def face():
    L = Layer()
    for e, c in ([(528, 300), (546, 288), (554, 312), (547, 348), (530, 368), (518, 350)], 1), ([(272, 305), (258, 300), (252, 325), (262, 362), (280, 372)], 0):
        m = fill(e); L.put(m, "#cf8d72"); L.put(spot(538 if c else 266, 330, 9, 20), "#9a5a46", .7, m)
    f = fill(FACE); L.put(f, SKIN)
    # Broad planes first, then colour, then light.
    L.put(fill([(500, 230), (545, 230), (545, 360), (505, 450), (450, 505), (400, 510), (450, 470), (482, 420), (498, 350)], 15), "#a5664f", .85, f)
    L.put(fill([(255, 260), (276, 280), (292, 380), (330, 455), (390, 500), (330, 500), (270, 420)], 13), "#b0705a", .7, f)
    L.put(fill([(262, 200), (262, 285), (330, 292), (400, 300), (470, 292), (540, 285), (540, 200)], 13), "#a3654a", .7, f)
    for x, w in (356, 1), (467, .95): L.put(spot(x, 291, 38, 17), "#a3654f", .75 * w, f)
    L.put(spot(322, 372, 36, 30), WARM, .45, f); L.put(spot(488, 372, 28, 30), WARM, .45, f)
    L.put(spot(328, 345, 30, 17, .15), LIT, .75, f); L.put(spot(478, 343, 20, 13, -.2), LIT, .45, f); L.put(spot(404, 474, 26, 12), LIT, .4, f); L.put(spot(410, 449, 34, 8), "#9c5f4a", .5, f)
    # Nose
    L.put(line([(432, 290), (430, 330), (440, 362)], 15, 6), "#a9684f", .75, f); L.put(line([(390, 298), (390, 335), (381, 360)], 9, 5), "#bb7b61", .5, f)
    L.put(line([(409, 285), (409, 325), (408, 352)], 13, 4), "#fbdcc3", .85, f); L.put(spot(408, 360, 15, 11), "#ffe2cc", .8, f)
    L.put(line([(376, 358), (373, 371), (382, 379)], 6, 2.5), "#96543f", .7, f); L.put(line([(444, 357), (448, 370), (438, 379)], 6, 2.5), "#8a4a37", .8, f)
    L.put(line([(383, 380), (396, 384), (411, 386), (426, 384), (438, 379)], 9, 4), "#8f4f3c", .7, f); L.put(spot(392, 378, 7, 3.6), "#4d231b", .95, f); L.put(spot(428, 377, 7, 3.6), "#4d231b", .95, f)
    L.put(line([(410, 390), (410, 402)], 9, 4), "#b4745d", .5, f)
    # A trace of stubble along the jaw
    n = cv2.GaussianBlur(rng.normal(0, 1, (S, S)).astype(np.float32), (0, 0), 2.2) * 5; jaw = np.clip((spot(405, 480, 95, 38) - spot(408, 425, 52, 26) * .9), 0, 1)
    L.put(np.clip(.32 + n * .16, 0, 1) * jaw, "#7d5645", .55, f)
    return L
# ---------------------------------------------------------------- eyes and brows
def eyes(gx=0, gy=0, lid=.36, brow=0, sad=0, squint=0):
    L = Layer()
    for x, y, sd in (354, 306, 1), (466, 304, -1):
        w = 30; ang = lambda dx: sd * dx          # sd points towards the nose
        if lid < 1:
            top = 16 * (1 - lid * .55); eye = [(x - w, y + 2), (x - w * .5, y - top * .8), (x, y - top), (x + w * .5, y - top * .75), (x + w, y + 2), (x + w * .5, y + 8 - squint * 4), (x, y + 10 - squint * 5), (x - w * .5, y + 8 - squint * 4)]
            m = fill(eye); L.put(m, "#e6dcd6"); ix, iy = x + gx * 9, y - 1 + gy * 5
            L.put(spot(ix, iy, 15, 15) > .4, "#3a4f57", 1, m); L.put((spot(ix, iy, 11, 11) > .4), "#6f8b90", 1, m); L.put(spot(ix, iy, 6.6, 6.6) > .4, "#10161a", 1, m)
            L.put(line([(x - w, y - 3), (x, y - top + 5), (x + w, y - 3)], 8, 3), "#2b1a15", .6, m); L.put(spot(ix - 5, iy - 5, 4.6, 4.6) > .4, "#ffffff", 1, m)
            L.put(line([(x - w - 2, y + 2), (x - w * .5, y - top * .85), (x, y - top - 1), (x + w * .5, y - top * .8), (x + w + 2, y + 2)], 7, .8), "#3b2018", 1)
            L.put(line([(x - w * .8, y + 6), (x, y + 12 - squint * 5), (x + w * .8, y + 6)], 4, 1.5), "#8f5140", .8)
            L.put(line([(x - w, y - 9), (x, y - top - 10), (x + w, y - 9)], 4, 1.8), "#7f4837", .75); L.put(line([(x - w * .7, y + 21), (x, y + 25), (x + w * .7, y + 20)], 5, 3), "#b0705a", .5 + squint * .4)
        else:                                      # shut
            up = 7 * squint; L.put(spot(x, y - 3, 30, 14), "#c98a6d", .95); L.put(line([(x - w, y + 3 + up * .5), (x, y + 7 - up * 1.6), (x + w, y + 3 + up * .5)], 7, .8), "#3b2018", 1); L.put(line([(x - w * .7, y + 20), (x, y + 23), (x + w * .7, y + 19)], 5, 3), "#a9684f", .6)
        a = sad * 9; b = -brow * 9; inn, out = (x + 31, x - 36) if sd > 0 else (x - 31, x + 36)
        L.put(line([(inn, y - 26 + b - a), (x, y - 33 + b), (out, y - 24 + b + a * .6)], 12, 1.6), "#4a2d1f", .95)
    return L
# ---------------------------------------------------------------- mouths
def mouth(kind):
    L = Layer(); cx, y = 409, 416
    def lips(p, up, lo): L.put(fill(up, .8), "#b4665a"); L.put(fill(lo, .8), "#c97b6b"); L.put(line(p, 5, .7), "#6d302a", 1)
    def folds(k, d=0):
        for s in -1, 1: L.put(line([(cx + s * 40, 372), (cx + s * (62 + d), 395), (cx + s * (66 + d), 422)], 9, 4), "#99593f", k); L.put(spot(cx + s * (75 + d), 372, 26, 20), "#f0b99c", k * .8)
    if kind in ("calm", "worried"):
        d = 9 if kind == "worried" else 0; p = [(cx - 47, y - 7 + d), (cx - 22, y), (cx, y + 2), (cx + 22, y), (cx + 47, y - 8 + d)]
        lips(p, [(cx - 47, y - 7 + d), (cx - 18, y - 10), (cx, y - 6), (cx + 18, y - 10), (cx + 47, y - 8 + d), (cx, y + 4)], [(cx - 40, y + 2 + d), (cx, y + 2), (cx + 40, y + 2 + d), (cx + 20, y + 19), (cx - 20, y + 19)]); L.put(spot(cx - 6, y + 10, 18, 4), "#e6a596", .8)
    elif kind == "smile":
        folds(.6); p = [(cx - 57, y - 7), (cx - 30, y + 5), (cx, y + 8), (cx + 30, y + 5), (cx + 57, y - 9)]
        lips(p, [(cx - 57, y - 8), (cx - 20, y - 5), (cx, y - 2), (cx + 20, y - 5), (cx + 57, y - 10), (cx + 28, y + 6), (cx, y + 9), (cx - 28, y + 6)], [(cx - 42, y + 2), (cx, y + 8), (cx + 42, y + 1), (cx + 20, y + 21), (cx - 20, y + 21)]); L.put(spot(cx - 6, y + 14, 20, 3.5), "#e6a596", .8)
        for s in -1, 1: L.put(spot(cx + s * 62, y - 7, 7, 6), "#8a4a38", .8)
    else:
        big = {"grin": (62, 24, .85), "laugh": (64, 48, .95), "talk": (38, 24, .15)}[kind]; w, h, k = big; t = y - 9 if kind != "talk" else y - 5
        if k > .3: folds(k, 5)
        out = [(cx - w, t - 4), (cx - w * .4, t - 5), (cx, t - 2), (cx + w * .4, t - 5), (cx + w, t - 5), (cx + w * .72, t + h * .72), (cx, t + h + 5), (cx - w * .72, t + h * .72)]
        inn = [(cx - w + 7, t), (cx, t + 4), (cx + w - 7, t - 1), (cx + w * .66, t + h * .6), (cx, t + h - 3), (cx - w * .66, t + h * .6)]
        L.put(fill(out, .8), "#bd6d60"); m = fill(inn); L.put(m, "#4a1b1b")
        if kind == "laugh": L.put(fill([(cx - 30, t + 32), (cx, t + 27), (cx + 30, t + 32), (cx + 22, t + 50), (cx - 22, t + 50)], 2), "#b5585a", 1, m)
        teeth = fill([(cx - w, t - 9), (cx + w, t - 9), (cx + w * .8, t + (17 if kind != "talk" else 8)), (cx, t + (22 if kind != "talk" else 11)), (cx - w * .8, t + (17 if kind != "talk" else 8))]); L.put(teeth, "#f4ece3", 1, m)
        for s in -1, 1: L.put(spot(cx + s * (w - 8), t + 6, 13, 16), "#6b3a32", .6, m)
        L.put(spot(cx - 6, t + h + 1, 20, 3), "#e6a596", .8)
        for s in -1, 1: L.put(spot(cx + s * (w + 4), t - 3, 7, 7), "#8a4a38", .7 if k > .3 else .2)
    return L
# ---------------------------------------------------------------- hair
TOP = [(240, 290), (218, 252), (208, 212), (212, 172), (234, 132), (272, 101), (324, 80), (384, 69), (440, 70), (494, 82), (538, 108), (568, 146), (584, 190), (588, 230), (578, 268), (556, 292)]
def lock(L, a, b, bend, w, tone, clip=None, n=9):
    """A tapering lock: a dark edge, a body, then single strands that catch the light half way down."""
    a, b = np.array(a, float), np.array(b, float); d = b - a; nrm = np.array([-d[1], d[0]]) / (np.hypot(*d) + 1e-6)
    pts = lambda o, k=1: [a + nrm * o * .55, a + d * .35 + nrm * (bend * .8 * k + o), a + d * .72 + nrm * (bend * k + o * .8), b + nrm * (o * .15)]
    L.put(line(pts(0), w * 1.35, 2), "#2a180f", .8, clip); L.put(line(pts(0), w, 1), tone[0], .95, clip)
    for i in range(n):
        o = rng.uniform(-.42, .42) * w; c = tone[1] if rng.random() < .5 else tone[2] if rng.random() < .55 else "#3a2417"; p = pts(o, rng.uniform(.9, 1.1)); L.put(line(p, rng.uniform(2.2, 4.2), .5), c, rng.uniform(.45, .85), clip)
TONES = [("#4d3120", "#6d4930", "#8a6242"), ("#5a3a26", "#7c5638", "#a27a54"), ("#432a1b", "#5f3f29", "#7d5839")]
def back():
    L = Layer(); L.put(fill(TOP + [(545, 330), (520, 300), (400, 260), (290, 300), (288, 392), (262, 352)]), "#2e1b12"); return L
def hair():
    L = Layer(); L.put(fill(TOP + [(528, 268), (470, 262), (410, 268), (350, 262), (290, 262), (268, 292)], 1), "#3b2518")
    # Locks may stray a little past the skull at the sides and tips, not on top.
    dome = np.maximum(fill(TOP, 1.5), fill([(216, 160), (203, 215), (207, 262), (228, 330), (258, 410), (330, 410), (330, 330), (540, 330), (560, 366), (584, 300), (596, 255), (594, 210), (580, 160)], 3))
    crown = lambda x: (400 + (x - 400) * .42, 92 + abs(x - 400) * .06)
    for x, y, bend, w in [(214, 236, 46, 40), (210, 200, 40, 40), (226, 286, 50, 36), (270, 380, 54, 24), (248, 336, 56, 30), (590, 216, -46, 40), (596, 258, -52, 36), (574, 292, -50, 30), (549, 330, -44, 20)]: lock(L, crown(x), (x, y), bend, w, TONES[rng.integers(3)], dome, 13)
    for i in range(16):                             # over the top
        x = 236 + i * 23 + rng.uniform(-8, 8); lock(L, crown(x), (x + rng.uniform(-10, 10), 190 + rng.uniform(-20, 34)), (400 - x) * -.13 + rng.uniform(-10, 10), rng.uniform(26, 36), TONES[rng.integers(2)], dome, 13)
    ends = [(274, 306), (294, 276), (316, 288), (340, 262), (362, 274), (386, 256), (408, 280), (430, 258), (452, 268), (478, 252), (502, 266), (526, 258), (546, 292)]
    for i in rng.permutation(len(ends)):            # the fringe, swept a little to one side
        x, y = ends[i]; lock(L, (crown(x)[0] + rng.uniform(-14, 14), 120 + rng.uniform(-6, 26)), (x, y), rng.choice([-1, 1], p=[.4, .6]) * rng.uniform(12, 26), rng.uniform(22, 31), TONES[rng.integers(3)], dome, 12)
    a = L.a.copy(); L.put(spot(350, 118, 105, 34, -.25), "#d0a676", .42, a); L.put(spot(395, 170, 130, 16, .05), "#c39868", .3, a); L.put(spot(590, 235, 48, 80), "#1d110b", .5, a); L.put(spot(215, 262, 30, 60), "#1d110b", .35, a)
    for _ in range(26):                             # flyaways
        x = rng.uniform(230, 575); t = np.interp(x, [207, 262, 385, 510, 592], [200, 106, 69, 88, 215]); L.put(line([(x, t + 14), (x + rng.uniform(-14, 14), t - 2), (x + rng.uniform(-30, 30), t - rng.uniform(1, 9))], 2.4, .4), "#6d4930", .5)
    return L

SHEET = [("body", body), ("back", back), ("face", face), ("hair", hair), ("e0", eyes), ("eL", lambda: eyes(-1)), ("eR", lambda: eyes(1)), ("eD", lambda: eyes(-.5, 1, .75)), ("eE", lambda: eyes(.6, 1, .75)),
         ("eB", lambda: eyes(lid=1)), ("eH", lambda: eyes(lid=.5, brow=.6, squint=1)), ("eJ", lambda: eyes(lid=1, brow=.7, squint=1)), ("eS", lambda: eyes(lid=.1, brow=.4, sad=1)), *[("m" + k, (lambda k=k: mouth(k))) for k in ("calm", "smile", "grin", "laugh", "talk", "worried")]]
if __name__ == "__main__":
    tiles = []
    for name, fn in SHEET:
        L = fn(); a = cv2.resize(L.a, (N, N), interpolation=cv2.INTER_AREA); c = cv2.resize(L.c * L.a[..., None], (N, N), interpolation=cv2.INTER_AREA) / np.maximum(a, 1e-4)[..., None]
        hard = name in ("body", "back", "face", "hair"); a = np.where(a > .5, 1, 0) if hard else np.round(np.clip(a, 0, 1) * 8) / 8
        c = np.round(np.clip(c, 0, 255) / 9) * 9; tiles.append(np.dstack([c, a * 255]).clip(0, 255).astype(np.uint8))
    out = sys.argv[1] if len(sys.argv) > 1 else "public/images/me/sheet.png"
    cv2.imwrite(out, cv2.cvtColor(np.hstack(tiles), cv2.COLOR_RGBA2BGRA)); print(out, [n for n, _ in SHEET])

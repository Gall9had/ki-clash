"""Build fighter2d.html: slices the atlases, works out anchors, and inlines everything.

Run from the repo root:  python3 2d/tools/build.py
"""
import base64, io, json, os
from collections import deque
from PIL import Image
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, 'assets')
REPO = os.path.dirname(ROOT)

LABELS = {
    'Fighting stance (after attacking)': 'stance', 'Walk': 'walk', 'Run': 'run', 'Top speed': 'topspeed',
    'Duck': 'duck', 'Flying (Ki Control wings)': 'fly', 'Melee combo (tap left-click)': 'combo',
    'Standing (idle)': 'idle', 'Hold right: beam wind-up': 'beamWind', 'Hold right: charging loop': 'beamLoop',
    'Beam: fire start': 'beamStart', 'Beam: firing (held)': 'beamFire', 'Beam: end': 'beamEnd',
    'Beam in the air: fire start': 'airBeamStart', 'Beam in the air: firing': 'airBeamFire',
    'Beam in the air: end': 'airBeamEnd', 'Full charge: power-up': 'fullPower',
    'Full charge beam: firing': 'fullBeamFire', 'Full charge beam: end': 'fullBeamEnd',
    'Full Final Flash: fire start': 'ffStart', 'Full Final Flash: firing': 'ffFire', 'Full Final Flash: end': 'ffEnd',
    'Ki blast (tap right): wind-up': 'blastWind', 'Ki blast: fire': 'blastFire', 'Ki blast: recover': 'blastRecover',
    'Getting hit': 'hit', 'Spam ki blasts: hand A wind-up': 'spamAWind', 'Spam ki blasts: hand A fire': 'spamAFire',
    'Spam ki blasts: hand B wind-up': 'spamBWind', 'Spam ki blasts: hand B fire': 'spamBFire',
    'Spam ki blasts: recover': 'spamRecover', 'Hold left-click: rush / barrage': 'barrage',
    'Hold left-click in the air: rapid kicks': 'airKicks', 'Knocked down: launched': 'launched',
    'Knocked down: flying back': 'flyback', 'Knocked down: falling': 'falling',
    'Knocked down: on the ground, getting up': 'getup', 'Jump: rising': 'jumpRise', 'Jump: peak': 'jumpPeak',
    'Jump: coming down': 'jumpDown', 'Jump: falling': 'jumpFall', 'Jump: landing': 'land',
    'Both buttons (sphere): wind-up': 'sphereWind', 'Both buttons (sphere): charging': 'sphereCharge',
    'Both buttons (sphere): throw': 'sphereThrow', 'Both buttons (sphere): recover': 'sphereRecover',
    'Transformation': 'transform', 'Base full charge: Super Saiyan flash': 'ssjFlash',
    'Powering down': 'powerDown', 'Charge (unused for now)': 'charge',
    'Combo hit 1 (B)': 'combo1', 'Combo hit 2 (Forward+B)': 'combo2', 'Combo hit 3 (Up+B)': 'combo3',
    'Combo hit 4, finisher (Down+B)': 'combo4', 'Air combo hit 1': 'air1', 'Air combo hit 2': 'air2',
    'Air combo hit 3': 'air3',
}


def segments(alpha):
    col = alpha.any(0)
    segs, s = [], None
    for x, v in enumerate(col):
        if v and s is None:
            s = x
        if not v and s is not None:
            segs.append((s, x)); s = None
    if s is not None:
        segs.append((s, len(col)))
    return segs


def largest_component(mask):
    h, w = mask.shape
    seen = np.zeros_like(mask)
    best = None
    for y0, x0 in zip(*np.nonzero(mask)):
        if seen[y0, x0]:
            continue
        q = deque([(y0, x0)]); seen[y0, x0] = True; pts = []
        while q:
            y, x = q.popleft(); pts.append((y, x))
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    ny, nx = y + dy, x + dx
                    if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True; q.append((ny, nx))
        if best is None or len(pts) > len(best):
            best = pts
    return np.array(best)


def frame_info(rgba, with_anchor):
    """[x, w, anchorX, top, bottom, frontX, frontY] relative to the frame's own left edge."""
    a = rgba[:, :, 3] > 0
    ys, xs = np.nonzero(a)
    top, bottom = int(ys.min()), int(ys.max()) + 1
    if with_anchor:
        pts = largest_component(a)
        # Anchor on the body: the centroid of the lower two thirds of the biggest blob
        # (hair and outstretched limbs pull a plain centroid around).
        py, px = pts[:, 0], pts[:, 1]
        cut = py.min() + (py.max() - py.min()) * 0.3
        sel = px[py >= cut] if (py >= cut).sum() > 10 else px
        ax = float(np.median(sel))
    else:
        ax = a.shape[1] / 2
    # front point: rightmost opaque column of the main body, mean y there
    fx = int(xs.max())
    fy = float(ys[xs >= fx - 1].mean())
    return [round(ax, 1), top, bottom, fx, round(fy, 1)]


def load_sheet(path, with_anchor, image=None):
    im = image if image is not None else Image.open(path).convert('RGBA')
    arr = np.array(im)
    frames = []
    for x0, x1 in segments(arr[:, :, 3] > 0):
        frames.append([x0, x1 - x0] + frame_info(arr[:, x0:x1], with_anchor))
    if image is not None:
        buf = io.BytesIO(); im.save(buf, 'PNG', optimize=True); raw = buf.getvalue()
    else:
        with open(path, 'rb') as f:
            raw = f.read()
    return {'img': 'data:image/png;base64,' + base64.b64encode(raw).decode(), 'h': im.height, 'frames': frames}


def load_palette(path, skip=()):
    pal = json.load(open(path))
    out = {}
    for group, m in pal.items():
        if group.startswith('_') or group in skip:
            continue
        for k, v in m.items():
            out[tuple(map(int, k.split(',')))] = tuple(map(int, v.split(',')))
    return out


def recolor(arr, mapping):
    out = arr.copy()
    rgb = arr[:, :, :3]
    for src, dst in mapping.items():
        m = (rgb[:, :, 0] == src[0]) & (rgb[:, :, 1] == src[1]) & (rgb[:, :, 2] == src[2]) & (arr[:, :, 3] > 0)
        out[m, :3] = dst
    return out


def ssj_hair_to_base(arr, body_map):
    """Recolour Super Saiyan frames for Base: body colours through the Base palette, the gold hair
    onto the Base hair ramp by brightness."""
    ramp = [(6, 6, 6), (6, 6, 6), (6, 6, 6), (35, 35, 35), (53, 53, 44)]
    out = recolor(arr, body_map)
    rgb = arr[:, :, :3].astype(int)
    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    keys = np.array([k for k in body_map]) if body_map else np.zeros((0, 3))
    is_body = np.zeros(r.shape, bool)
    for k in body_map:
        is_body |= (r == k[0]) & (g == k[1]) & (b == k[2])
    # SSJ hair: yellows and oranges (red >= green > blue, clearly saturated)
    hair = (arr[:, :, 3] > 0) & ~is_body & (r >= g) & (g > b + 25) & (r > 110)
    lum = 0.3 * r + 0.59 * g + 0.11 * b
    idx = np.clip(((lum - 60) / 200 * len(ramp)).astype(int), 0, len(ramp) - 1)
    for i, c in enumerate(ramp):
        out[hair & (idx == i), :3] = c
    return out


def main():
    raw = json.load(open(os.path.join(ROOT, 'tools', 'anims_raw.json')))
    data = {'sheets': {}, 'fx': {}}
    vpal = os.path.join(ROOT, 'tools', 'vegeta_base_palette.json')
    base_pal = load_palette(vpal, skip=('hair_ssj', 'hair_blue'))
    form_pal = {'vegeta_ssj': load_palette(vpal, skip=('hair', 'hair_blue')),
                'vegeta_blue': load_palette(vpal, skip=('hair', 'hair_ssj'))}
    for name, v in raw.items():
        path = os.path.join(ASSETS, f'{name}_atlas.png')
        image = None
        if name == 'vegeta_base':
            # Recolour Base Vegeta, and add a guard: he has none in Base, so take his Super Saiyan
            # guard (frames 145 and 146 of that sheet) with the hair recoloured to his Base hair.
            arr = recolor(np.array(Image.open(path).convert('RGBA')), base_pal)
            ssj = np.array(Image.open(os.path.join(ASSETS, 'vegeta_ssj_atlas.png')).convert('RGBA'))
            ssegs = segments(ssj[:, :, 3] > 0)
            parts = [arr]
            for i in (145, 146):
                x0, x1 = ssegs[i]
                gap = np.zeros((arr.shape[0], 3, 4), np.uint8)
                parts += [gap, ssj_hair_to_base(ssj[:, x0:x1], base_pal)]
            image = Image.fromarray(np.concatenate(parts, axis=1))
        elif name in ('vegeta_ssj', 'vegeta_blue'):
            # Same suit, armour, gold and skin as Base, and hair on Goku's colours for this form.
            arr = recolor(np.array(Image.open(path).convert('RGBA')), form_pal[name])
            image = Image.fromarray(arr)
        sheet = load_sheet(path, True, image)
        n_extra = len(sheet['frames']) - len(v['segs'])
        assert n_extra == (2 if name == 'vegeta_base' else 0), name
        anims, labels = {}, {}
        for row in v['rows']:
            anims[LABELS[row['label']]] = row['frames']
            labels[LABELS[row['label']]] = row['label']
        if name == 'vegeta_base':
            anims['guard'] = [len(v['segs']), len(v['segs']) + 1]
            labels['guard'] = 'Super Saiyan guard (#145, #146) with Base hair, added at build time'
        sheet['anims'] = anims
        sheet['labels'] = labels
        data['sheets'][name] = sheet
        print(name, len(sheet['frames']), 'frames', len(anims), 'anims')
    for fx in ['auras', 'ki_blasts', 'kamehameha_beams', 'galick_final_flash_beams', 'spirit_bomb_big_bang']:
        data['fx'][fx] = load_sheet(os.path.join(ASSETS, f'effects_{fx}.png'), False)
    tpl = open(os.path.join(ROOT, 'game.html'), encoding='utf-8').read()
    tpl = tpl.replace('/*__SPRITE_DATA__*/null', json.dumps(data, separators=(',', ':')))
    # fighter2d.html is the game; sprites2d.html is the same code opened as the sprite reference
    for name, ref in (('fighter2d.html', 'false'), ('sprites2d.html', 'true')):
        dst = os.path.join(REPO, name)
        out = tpl.replace('/*__SPRITE_REF__*/false', ref)
        if ref == 'true':
            out = out.replace('<title>KI CLASH 2D</title>', '<title>KI CLASH 2D Sprites</title>')
        open(dst, 'w', encoding='utf-8').write(out)
        print('wrote', dst, os.path.getsize(dst) // 1024, 'KB')


if __name__ == '__main__':
    main()

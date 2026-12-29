"""Fit illustrative ligament bundles between the two moving public surfaces.

Endpoints and cross-sections approximate the public scan in model coordinates.
No length, stress or clinical measurements are inferred. Rebuild after changing
either mesh input. Requires the same dependencies as mesh_build.
"""
import argparse
import base64
import json
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter, gaussian_filter1d, map_coordinates
from trimesh.triangles import closest_point
from mesh_build import ROOT, solid
from mesh_motion import FIXED as STATIC, SHANK as LOWER, CAP, samples, STEPS_PER_DEGREE

MESH = ROOT / 'assets/mesh.json'
OUTPUT = ROOT / 'assets/ligaments.json'
# Tibial and femoral ends, midpoint bow at rest, radii, long direction
DISTAL = {'lcl': 'fibula', 'mcl': 'tibia', 'acl': 'tibia', 'pcl': 'tibia'}
SHAPES = {
    'acl': ([1.5, -.7, 12.0], [5.6, 23.2, -3.8], [-.7, -.8, -1.5], 2.6, 4.1, [1, 0, 0]),
    'pcl': ([-2.2, -6.2, -14.6], [-4.5, 14.2, 5.8], [-.8, .8, -2.1], 2.45, 3.1, [1, 0, 0]),
    'mcl': ([-30.9, -24.0, -.6], [-38.1, 21.8, -3.2], [-2.9, 0, .7], 1.65, 7.2, [-1, 0, 0]),
    'lcl': ([43.4, -29.0, -11.2], [36.7, 19.6, -2.7], [1.2, 0, -.8], 1.8, 2.6, [1, 0, 0])
}
NY, NU, STEP = 26, 20, 2
MINIMUM = np.array([-56., -47., -44.])
MAXIMUM = np.array([56., 55., 49.])
SPACING = 0.55


def rotation(angle):
    c, s = np.cos(np.radians(angle)), np.sin(np.radians(angle))
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


def fields(group, src, origin=MINIMUM, end_at=MAXIMUM, spacing=SPACING):
    # Voxelize closed surfaces by vertical parity using non-axis-aligned samples.
    sizes = np.ceil((end_at - origin) / spacing).astype(int)
    vox = np.zeros(sizes, bool)
    for k in group:
        mesh = src[k]
        bounds = np.array(mesh.bounding_box()).reshape(2, 3)
        lo = np.maximum(0, np.floor((bounds[0] - origin) / spacing).astype(int))
        hi = np.minimum(sizes, np.ceil((bounds[1] - origin) / spacing).astype(int))
        for i in range(lo[0], hi[0]):
            x = origin[0] + i * spacing + 1e-5
            for j in range(lo[2], hi[2]):
                z = origin[2] + j * spacing + 2e-5
                hits = mesh.ray_cast((x, -145., z), (x, 145., z))
                edges = [int(np.ceil((hit.position[1] - origin[1]) / spacing)) for hit in hits]
                for start, end in zip(edges[::2], edges[1::2]):
                    vox[i, max(start, 0):max(end, 0), j] = True
    d = distance_transform_edt(~vox) - distance_transform_edt(vox)
    return gaussian_filter((d * spacing).astype('f'), .94)


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1.e-7)


def distance(field, pos):
    return map_coordinates(field, ((pos - MINIMUM) / SPACING).T, order=1, mode='constant', cval=20.)


def move_out(field, pos, clearance):
    d = distance(field, pos)
    basis = np.eye(3) * SPACING
    normal = np.stack([distance(field, pos + b) - distance(field, pos - b) for b in basis], axis=1)
    return unit(normal) * np.maximum(clearance - d, 0)[:, None]


def surface_indices():
    rows = []
    for i in range(NY - 1):
        for j in range(NU):
            a, b = i * NU + j, i * NU + (j + 1) % NU
            rows.extend([[a, b, a + NU], [b, b + NU, a + NU]])
    tail = (NY - 1) * NU
    for j in range(1, NU - 1):
        rows.extend([[0, j + 1, j], [tail, tail + j, tail + j + 1]])
    return np.array(rows)


def pose(deg, table, fixed, moving):
    rot, off = rotation(deg), np.array(table['translations'][deg])
    h = np.linspace(0, 1, NY)
    bulge = np.sin(np.pi * h)[:, None]
    theta = np.arange(NU) * (2 * np.pi / NU)
    path, radius = {}, {}
    for key, (bot, top, bow, a, b, orientation) in SHAPES.items():
        end = rot @ bot + off
        curve = np.array(bow, dtype=float)
        if key == 'pcl':
            curve += [1.3 * deg / 100, -6 * deg / 100, 0]
        if key == 'acl':
            curve += [.5 * deg / 100, 1.6 * deg / 100, 1.8 * deg / 100]
        path[key] = np.outer(1 - h, end) + np.outer(h, top) + bulge * curve
        radius[key] = a * (.52 + .48 * np.minimum(1, bulge[:, 0] * 3))
    # Keep the two cruciates apart while avoiding the rigid surfaces.
    for _ in range(12):
        sep = path['acl'][:, None] - path['pcl'][None]
        gap = np.linalg.norm(sep, axis=2) - radius['acl'][:, None] - radius['pcl'][None] - .9
        push = unit(sep) * np.maximum(-gap, 0)[:, :, None] * .16
        path['acl'] += np.sum(push, axis=1)
        path['pcl'] -= np.sum(push, axis=0)
        for key, pts in path.items():
            desired = radius[key] + .68
            delta = move_out(fixed, pts, desired)
            delta += move_out(moving, (pts - off) @ rot, desired) @ rot.T
            pts += gaussian_filter1d(delta, 1.3, axis=0) * .77
            pts[1:-1] += .29 * (pts[:-2]+pts[2:]-2*pts[1:-1])
    bundles = {}
    for key, pts in path.items():
        a, b, orientation = SHAPES[key][-3:]
        normal = unit(np.gradient(pts, axis=0))
        side = unit(np.cross(normal, orientation))
        right = unit(np.cross(side, normal))
        thickness = np.minimum(1., .15 + np.sqrt(np.minimum(h, 1-h) * 10))
        if key == 'mcl':
            thickness *= 1 - .25 * np.abs(h * 2 - 1)
        x = a * thickness[:, None] * np.cos(theta)
        y = b * thickness[:, None] * np.sin(theta)
        rays = x[:, :, None] * right[:, None] + y[:, :, None] * side[:, None]
        # Contract the cross-sections only where other surfaces approach.
        factor = np.ones((NY, NU))
        for iteration in range(6):
            vertices = (pts[:, None] + rays * factor[:, :, None]).reshape(-1, 3)
            space = np.minimum(distance(fixed, vertices), distance(moving, (vertices-off) @ rot))
            if key == 'pcl':
                other = np.linalg.norm(vertices[:, None] - path['acl'][None], axis=-1)
                space = np.minimum(space, (other - 4.25 * thickness).min(1))
            change = np.maximum(.85-space, 0).reshape(NY, NU) / np.maximum(1., np.hypot(x, y))
            factor = np.maximum(.18, factor - gaussian_filter(change, (.75,.65), mode=['nearest','wrap']))
        rings = pts[:, None] + rays * factor[:, :, None]
        if key == 'pcl':
            # The inner side of the tight tibial bend can fold into the next
            # rings. Taper locally while keeping the centre line in place.
            centres = rings.mean(axis=1, keepdims=True)
            scale = np.interp(np.arange(NY), [0, 2, 3, 5, 8, NY - 1], [1, 1, .77, .77, 1, 1])
            rings = centres + (rings - centres) * scale[:, None, None]
        bundles[key] = rings.reshape(-1, 3)
    return bundles


def anchor_ends(frames, table, src):
    """Place terminal rings near fixed points on their respective bone surfaces."""
    for key in SHAPES:
        for ring, name in ((0, DISTAL[key]), (-1, 'femur')):
            mesh = src[name].to_mesh64()
            triangles = mesh.vert_properties[mesh.tri_verts]
            center = frames[0][key].reshape(NY, NU, 3)[ring].mean(0)
            # Project the rest tip once. Keep that anchor in the bone's local
            # frame so the attachment does not jump between facets in motion.
            target = closest_point(triangles, np.broadcast_to(center, (len(triangles), 3)))
            anchor = target[np.linalg.norm(target - center, axis=1).argmin()]
            normal = unit(center - anchor)
            for j, frame in enumerate(frames):
                b, n = anchor, normal
                if ring == 0:
                    rot = rotation(j * STEP)
                    b = rot @ anchor + table['translations'][j * STEP]
                    n = rot @ normal
                tip = frame[key].reshape(NY, NU, 3)[ring]
                c = tip.mean(0)
                # Offset the innermost point, not the centre. The cut plane
                # changes with bending, and a centre-only fit can pierce bone.
                tip += b + n * (.085 - np.min((tip - c) @ n)) - c


def edge_crosses(a, b):
    """Vectorised open-segment vs. triangle interior (Möller–Trumbore)."""
    def dot(x, y):
        return np.einsum('ij,ij->i', x, y)

    p, q, r = b.transpose(1, 0, 2)
    e1, e2 = q - p, r - p
    for k in range(3):
        d = a[:, (k + 1) % 3] - a[:, k]
        h = np.cross(d, e2)
        det = dot(e1, h)
        valid = abs(det) > 1e-11
        det[~valid] = 1
        s = a[:, k] - p
        f = np.cross(s, e1)
        u, v, t = dot(s, h) / det, dot(d, f) / det, dot(e2, f) / det
        eps = 1e-7
        if np.any(valid & (t > eps) & (t < 1 - eps) &
                  (u > eps) & (v > eps) & (u + v < 1 - eps)):
            return True
    return False


def self_crosses(vertices, faces):
    """Find transverse crossings, excluding pairs with a shared vertex."""
    tri = vertices[faces]
    lo, hi = tri.min(1), tri.max(1)
    mask = lo[:, 0, None] <= hi[:, 0]
    for k in (1, 2):
        mask &= lo[:, k, None] <= hi[:, k]
    i, j = np.nonzero(np.triu(mask & mask.T, 1))
    keep = ~(faces[i, :, None] == faces[j, None, :]).any((1, 2))
    a, b = tri[i[keep]], tri[j[keep]]
    return edge_crosses(a, b) or edge_crosses(b, a)


def unpack(data):
    if data['step'] != STEP or not np.array_equal(data['indices'], surface_indices().ravel()):
        raise ValueError('Unexpected bundle step or triangle topology')
    return {k: np.frombuffer(base64.b64decode(data['frames'][k], validate=True),
                             dtype='<i2').reshape(100//STEP+1, NY*NU, 3) / 100
            for k in SHAPES}


def audit(data, table, src, stride=1):
    frames = unpack(data)
    faces = np.array(data['indices']).reshape(-1, 3)
    failures = {}
    checks = 0
    nearest = 1.
    bone_gaps = []
    for angle, delta, pat in samples(table, stride):
        rigid = {k: src[k] for k in STATIC}
        rigid.update({k: src[k].rotate([angle, 0, 0]).translate(delta) for k in LOWER})
        rigid.update({k: src[k].rotate([pat[0], 0, 0]).translate(pat[1:]) for k in CAP})
        j = min(int(angle // STEP), 100//STEP-1)
        t = angle / STEP - j
        for k in SHAPES:
            v = frames[k][j] * (1 - t) + frames[k][j+1] * t
            v = v.astype('f').astype('d')
            body = solid(v, faces)
            if body.num_tri() != len(faces) or self_crosses(v, faces):
                failures.setdefault(k+'-self', []).append(angle)
            for name, obstacle in rigid.items():
                checks += 1
                gap = body.min_gap(obstacle, .25)
                nearest = min(nearest, gap)
                if name in (DISTAL[k], 'femur'):
                    bone_gaps.append(gap)
                    if gap >= .25:
                        failures.setdefault(k+'-'+name+'-detached', []).append(angle)
                if gap < .02 or (body ^ obstacle).num_tri():
                    failures.setdefault(k+'-'+name, []).append(angle)
            rigid[k] = body
    for k, angles in failures.items():
        print(k, len(angles), angles[:8], '...', angles[-1])
    if failures:
        raise ValueError('Invalid bundle geometry, intersection or clearance')
    print(f'PASS {checks} bundle pairs, step {stride/STEPS_PER_DEGREE} degrees')
    print(f'Closest pair: {nearest:.5f} mm. Bundle/bone minima: '
          f'{min(bone_gaps):.5f} to {max(bone_gaps):.5f} mm.')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--verify-only', action='store_true')
    args = ap.parse_args()
    src = {k: solid(np.array(p['positions'], dtype='f').reshape(-1, 3), np.reshape(p['indices'], (-1, 3)))
           for k,p in json.loads(MESH.read_bytes())['parts'].items()}
    table = json.loads((ROOT / 'assets/mesh-motion.json').read_bytes())
    if args.verify_only:
        return audit(json.loads(OUTPUT.read_bytes()), table, src)
    fixed, moving = fields(STATIC, src), fields(LOWER, src)
    frames = [pose(n, table, fixed, moving) for n in range(0, 101, STEP)]
    anchor_ends(frames, table, src)
    data = {'step': STEP, 'indices': surface_indices().ravel().tolist(), 'frames': {
        k: base64.b64encode(np.rint([f[k] * 100 for f in frames]).astype('<i2').tobytes()).decode('ascii')
        for k in SHAPES}}
    audit(data, table, src)
    OUTPUT.write_bytes(json.dumps(data, separators=(',', ':')).encode()+b'\n')


if __name__ == '__main__':
    main()

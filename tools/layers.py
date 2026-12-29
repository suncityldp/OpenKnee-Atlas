"""Fit the supplementary SPL surface and paired posterior teaching patches.

All dimensions are in atlas mm. The annotations refer to a limited posterior
region in SPL, not to a complete membrane or a clinical thickness measurement.
"""
import argparse
import base64
import json
from pathlib import Path

import manifold3d as md
import numpy as np
from scipy.ndimage import gaussian_filter, minimum_filter, distance_transform_edt, map_coordinates
from scipy.interpolate import RectBivariateSpline
from scipy.spatial import cKDTree

import ligaments as lg
from mesh_build import ROOT, solid
from mesh_motion import FIXED, SHANK, CAP, samples, SPREAD

OUT = ROOT / "assets/layers.json"
STEP = lg.STEP
ORIGIN = np.array([-52., -56., -40.])
GRID = .65
CENTER = np.array([0., 20., 0.])
OFFSETS = {"fat": SPREAD["patella"], "capsule": [0, 0, -59], "synovium": [0, 0, -36]}
ROT = lg.rotation


def read(name):
    return json.loads((ROOT / "assets" / (name + ".json")).read_bytes())


def distance(grid, points):
    return map_coordinates(grid, ((points - ORIGIN) / GRID).T, order=1, mode="constant", cval=20.)


def blend(xyz, angle, delta, pat):
    # The distal portion follows the shank more closely than the superior edge.
    lower = np.clip((15 - xyz[:, 1:2]) / 47., 0, 1)
    return ((xyz @ ROT(pat[0]).T + pat[1:]) * (1 - lower) +
            (xyz @ ROT(angle).T + delta) * lower)


def fat_surface(fields, table):
    fat, femur, lower, cap, bands = fields
    ijk = np.argwhere(fat < 2.)
    xyz = ORIGIN + ijk * GRID
    gap = distance(bands, xyz)
    # Work back in rest coordinates to retain a common topology during motion.
    for a, shift, pat in samples(table, 50):
        moved = blend(xyz, a, shift, pat)
        gap = np.minimum.reduce([gap, distance(femur, moved),
                                 distance(lower, (moved-shift) @ ROT(a)),
                                 distance(cap, (moved-pat[1:]) @ ROT(pat[0]))])
    clipped = -fat.copy()
    clipped[tuple(ijk.T)] = np.minimum(-fat[tuple(ijk.T)], gap - 1.12)
    sdf = gaussian_filter(clipped, 1.13)
    # Trilinear interpolation on the clearance grid, with coordinates in voxels.
    def sample(x, y, z):
        i, j, k = int(x), int(y), int(z)
        x, y, z = x-i, y-j, z-k
        u = (1-z)*sdf[i:i+2, j:j+2, k] + z*sdf[i:i+2, j:j+2, k+1]
        return (1-x)*((1-y)*u[0, 0]+y*u[0, 1]) + x*((1-y)*u[1, 0]+y*u[1, 1])

    surface = md.Manifold.level_set(sample, [*ijk.min(0), *ijk.max(0)], 1.95)
    surface = max(surface.decompose(), key=lambda m: m.volume()).scale((GRID,)*3).translate(ORIGIN)
    mesh = surface.simplify(.32).to_mesh64()
    return np.asarray(mesh.vert_properties[:, :3]), np.asarray(mesh.tri_verts, dtype=int)


# Approximate posterior capsular corridor traced in reformatted SPL axial MRI.
# Rows y=-9,-3,...,33. Columns x=-34,-30,...,-6,0,6,10,...,34.
# These points locate the band region. They do not separate its two layers.
AXIAL = np.array([
    [16,21,23,23,23,22,21,20,17,18,18,17,16,14,12,10,8],
    [16,21,24,25,25,23,21,18,16,16,16,17,17,16,14,11,8],
    [15,19,20,20,19,17,15,13,13,15,16,17,16,14,13,12,9],
    [16,19,21,21,20,18,15,12,11,13,15,16,17,17,16,14,10],
    [17,22,24,24,23,20,17,13,11,13,15,16,17,17,16,13,9],
    [19,24,26,26,25,22,18,14,11,13,15,16,16,16,14,12,8],
    [19,24,26,26,25,22,18,14,10,11,13,14,14,14,13,11,7],
    [17,21,23,22,20,18,14,10,9,9,10,11,11,11,10,9,6],
])
TRACE = RectBivariateSpline(np.arange(-9, 34, 6), np.r_[np.arange(-34, -5, 4), 0, np.arange(6, 35, 4)], -AXIAL)
NX, NY = 37, 17


def patch_faces():
    q = np.arange(NY * NX).reshape(NY, NX)
    a, b = q[:-1, :-1].ravel(), q[:-1, 1:].ravel()
    sheet = np.vstack((np.c_[a,b,b+NX], np.c_[a,b+NX,a+NX]))
    rim = np.r_[q[0, :-1], q[:-1, -1], q[-1, :0:-1], q[:0:-1, 0]]
    a, b = rim, np.roll(rim, -1)
    n = q.size
    return np.vstack((sheet, sheet[:, ::-1]+n, np.c_[b,a,a+n], np.c_[b,a+n,b+n]))


def posterior(a, shift, obs):
    # Project a conservative posterior envelope in a co-rotating view.
    turn = ROT(a*.55)
    points = (obs - CENTER) @ turn
    cells = np.rint(points[:, :2]).astype(int) + [50, 55]
    ok = ((cells > 0) & (cells < [100, 96])).all(axis=1)
    depth = np.full((101, 97), 150.)
    np.minimum.at(depth, tuple(cells[ok].T), points[ok, 2])
    ids = distance_transform_edt(depth == 150., return_indices=True, return_distances=False)
    depth = gaussian_filter(minimum_filter(depth[tuple(ids)], 4), 1.15)
    high = (([0., 33., -17.] - CENTER) @ turn)[1]
    low = ((np.array([0., -9., -16.]) @ ROT(a).T + shift - CENTER) @ turn)[1]
    low = min(low, high - 13.)
    t, u = np.mgrid[0:1:complex(NY), -1:1:complex(NX)]
    # Taper the sampled area at both margins and cut back at the notch,
    # where axial MRI does not isolate a continuous capsular contour.
    x = u * (33.7 - 3.7 * (2*t-1)**2)
    notch = np.exp(-((x+1.5)/9.)**2)
    start = .03 + .08 * notch + .105*u**6 - .018*np.sin(x*.24)
    end = .98 - .25 * notch - .20*u**6 - .03*u
    v = start + (end - start) * t
    y = low + v * (high-low)
    measured = TRACE.ev(-9 + v * 42, x)
    wall = map_coordinates(depth, [x+50, y+55], order=1)
    # The two layers share their parameterization, preventing local inversion.
    edge = np.minimum(wall - 1.1, measured - .075*a)
    edge = gaussian_filter(edge, .67)
    ripple = .27*np.sin(.85*x+.21*y) + .21*np.cos(.58*y+.3*x)
    result = {}
    for name, offset, width in [("synovium", 0., .53), ("capsule", .92, 1.14)]:
        z = edge - offset + ripple
        faces = [np.stack([x, y, z-h], -1).reshape(-1,3) for h in (0, width)]
        result[name] = np.vstack(faces) @ turn.T + CENTER
    return result


def posed(vertices, bands, a, delta, pat):
    result = {k: vertices[k] for k in FIXED}
    result.update({k: vertices[k] @ ROT(a).T + delta for k in SHANK})
    result.update({k: vertices[k] @ ROT(pat[0]).T + pat[1:] for k in CAP})
    for k, frames in bands.items():
        result[k] = interpolate(frames, a)
    return result


def interpolate(track, angle):
    j = min(int(angle // STEP), len(track)-2)
    t = angle / STEP - j
    return (track[j] * (1-t) + track[j+1] * t).astype('f').astype('d')


def generate(fat, faces, vertices, bands, table):
    tracks = {k: [] for k in OFFSETS}
    for a, delta, pat in samples(table, STEP*10):
        obs = posed(vertices, bands, a, delta, pat)
        if a == 0:  # The neutral pose must clear BOTH segmented and animated ligaments.
            obs.update({"rest_" + k: vertices[k] for k in bands})
        v = posterior(a, delta, np.vstack(list(obs.values())))
        v["fat"] = blend(fat, a, delta, pat)
        for key in tracks:
            tracks[key].append(v[key])
    parts = {}
    for key, track in tracks.items():
        f = faces if key == 'fat' else patch_faces()
        short = np.rint(np.asarray(track)*100).astype('<i2')
        parts[key] = dict(indices=f.ravel().tolist(), frames=base64.b64encode(short.tobytes()).decode(),
                          spread=OFFSETS[key])
    return dict(step=STEP, parts=parts)


def source():
    p = read("mesh")["parts"]
    v = {k: np.reshape(row["positions"], (-1,3)) for k, row in p.items()}
    f = {k: np.reshape(row["indices"], (-1,3)) for k, row in p.items()}
    return v, f, lg.unpack(read("ligaments")), read("mesh-motion")


def decode(data):
    if data["step"] != STEP or set(data["parts"]) != set(OFFSETS):
        raise ValueError("Unrecognized coverage or timebase")
    surface, tracks = {}, {}
    for k, v in data["parts"].items():
        surface[k] = np.reshape(v["indices"], (-1,3))
        track = np.frombuffer(base64.b64decode(v["frames"], validate=True), "<i2").reshape(51,-1,3)/100.
        if v["spread"] != OFFSETS[k] or surface[k].min() < 0 or surface[k].max() != track.shape[1]-1:
            raise ValueError(f"Invalid indices or displacement for {k}")
        tracks[k] = track
    return surface, tracks


def audit(data, stride=1, internal=True):
    vertices, faces, bands, table = source()
    surface, tracks = decode(data)
    raw = {k: solid(v, faces[k]) for k,v in vertices.items()}
    extra = {k: solid(v[0], surface[k]) for k,v in tracks.items()}
    failures, checks = {}, {}
    nearest = {}
    def check(mode, bodies, additions, pose):
        for k, item in additions.items():
            for j, body in bodies.items():
                pair = f"{mode}-{k}-{j}"
                gap = item.min_gap(body, .25)
                checks[mode] = checks.get(mode, 0) + 1
                nearest[pair] = min(nearest.get(pair, 1.), gap)
                if gap < .005:
                    failures.setdefault(pair, []).append(pose)
            bodies[k] = item

    for i in range(0, 101):
        moved = {k: body.translate(np.array(SPREAD[k])*i/100) for k,body in raw.items()}
        check("spread", moved, {k: body.translate(np.array(OFFSETS[k])*i/100)
                               for k,body in extra.items()}, i)
    for a, shift, pat in samples(table, stride):
        obs = {k: raw[k] for k in FIXED}
        obs.update({k: raw[k].rotate([a,0,0]).translate(shift) for k in SHANK})
        obs.update({k: raw[k].rotate([pat[0],0,0]).translate(pat[1:]) for k in CAP})
        for k, track in bands.items():
            obs[k] = solid(interpolate(track, a), lg.surface_indices())
        more = {}
        for k, track in tracks.items():
            v = interpolate(track, a)
            body = solid(v, surface[k])
            if body.num_tri() != len(surface[k]) or len(body.decompose()) != 1:
                failures.setdefault(k+"-topology", []).append(a)
            if internal and crosses(v, surface[k]):
                failures.setdefault(k+"-self", []).append(a)
            more[k] = body
        check("motion", obs, more, a)
    print(checks, "smallest clearances", sorted(nearest.items(), key=lambda kv: kv[1])[:8])
    if failures:
        raise ValueError({k: (min(x), max(x), len(x)) for k,x in failures.items()})
    print("PASS supplemental clearance and topology", "including internal checks" if internal else "")


def crosses(v, faces):
    tri = v[faces]
    lo, hi = tri.min(1), tri.max(1)
    center = (lo + hi)/2
    radius = (hi-lo).max()/2
    pairs = cKDTree(center).query_pairs(radius*2 + .001, p=np.inf, output_type='ndarray')
    i, j = pairs.T
    for axis in range(3):
        sel = (lo[i,axis] <= hi[j,axis]) & (lo[j,axis] <= hi[i,axis])
        i, j = i[sel], j[sel]
    keep = ~(faces[i,:,None] == faces[j,None,:]).any((1,2))
    x, y = tri[i[keep]], tri[j[keep]]
    return lg.edge_crosses(x,y) or lg.edge_crosses(y,x)


def rebuild(path):
    v, f, bands, table = source()
    src = {k: solid(v[k], f[k]) for k in v}
    with np.load(path, allow_pickle=False) as spl:
        src["fat"] = solid(spl["fat"], spl["fatFaces"])
    fields = [lg.fields(group, src, ORIGIN, np.array([52.,65.,70.]), GRID)
              for group in (["fat"], FIXED, SHANK, CAP, tuple(bands))]
    fat, faces = fat_surface(fields, table)
    print("fat pad volume (source-aligned, displayed)", src["fat"].volume(), solid(fat, faces).volume())
    return generate(fat, faces, v, bands, table)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--verify-only", action="store_true")
    group.add_argument("--aligned", type=Path, help="NPZ produced by register_spl.py")
    args = parser.parse_args()
    result = read("layers") if args.verify_only else rebuild(args.aligned)
    audit(result)
    if not args.verify_only:
        OUT.write_bytes((json.dumps(result, separators=(",", ":")) + "\n").encode("ascii"))

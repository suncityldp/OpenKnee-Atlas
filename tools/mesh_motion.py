"""Build or audit the atlas's illustrative tibiofemoral and patellar motion."""
import argparse
import hashlib
from itertools import combinations
import json
from math import cos, sin, radians

import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d

from mesh_build import ROOT, solid

OUT = ROOT / "assets" / "mesh-motion.json"
# Quantize the displayed internal angle to this audited grid. Whole-model
# rotation, playback time and camera navigation remain continuous.
STEPS_PER_DEGREE = 10
FIXED = ("femur", "cartFemur")
CAP = ("patella", "cartPatella")
SHANK = ("tibia", "fibula", "cartMed", "cartLat", "mm", "ml")
# Maximum displacements for the integer separation slider. A wrapped surface
# travels with its host bone so the shell cannot slide through it.
SPREAD = {
    "femur": [0, 47, -1],
    "cartFemur": [0, 47, -1],
    "patella": [0, 20, 52],
    "cartPatella": [0, 20, 52],
    "fibula": [0, -53, 0],
    "tibia": [0, -53, 0],
    "cartMed": [-12, -23, 0],
    "cartLat": [12, -23, 0],
    "mm": [-20, -6, 0],
    "ml": [23, -6, 0],
    "acl": [0, 47, -1],
    "pcl": [0, 47, -1],
    "mcl": [-60, -6, 0],
    "lcl": [37, 0, 0],
}
# Visual glide control points in mm along the moving plateau, not clinical measurements.
GLIDE = PchipInterpolator([0, 20, 32, 50, 60, 80, 100], [0, 1.9, 4.1, 7.1, 7.0, 4.5, 6.0])


def load_groups():
    parts = json.loads((ROOT / "assets" / "mesh.json").read_bytes())["parts"]
    groups = []
    for names in (FIXED, SHANK, CAP):
        vertices, faces = [], []
        count = 0
        for name in names:
            xyz = np.array(parts[name]["positions"], dtype=np.float32).reshape(-1, 3)
            faces.append(np.reshape(parts[name]["indices"], (-1, 3)) + count)
            vertices.append(xyz)
            count += len(xyz)
        # Preserve every original triangle, including the narrow internal gaps.
        group = solid(np.vstack(vertices), np.vstack(faces))
        if group.num_tri() != sum(map(len, faces)) or len(group.decompose()) != len(names):
            raise ValueError(f"Changed geometry in {names}")
        groups.append(group)
    return groups


def rotate(angle, y, z):
    c, s = cos(radians(angle)), sin(radians(angle))
    return np.array([0, c * y - s * z, s * y + c * z])


def pivot(angle, y, z):
    return np.array([0, y, z]) - rotate(angle, y, z)


def fit_offset(moving, fixed, angle, origin, direction, target, lo, hi):
    """Move along an outward ray to clear the fixed surface by the requested gap."""
    pose = moving.rotate((angle, 0, 0)).translate(origin)

    def clear(distance):
        return pose.translate(distance * direction).min_gap(fixed, target) >= target

    if clear(lo) or not clear(hi):
        raise ValueError(f"Clearance search not bracketed at {angle} degrees")
    for _ in range(11):
        mid = (lo + hi) / 2
        if clear(mid):
            hi = mid
        else:
            lo = mid
    return hi


def build(groups):
    fixed, lower, patella = groups
    poses = []
    offsets = [(0, 0)]
    for angle in range(101):
        # Knee flexion is about +X. Allow the plateau to glide and separate along
        # its moving normal to accommodate both rigid, non-deforming menisci.
        tib_origin = pivot(angle, 24.5, -1.0) + rotate(angle, 0, float(GLIDE(angle)))
        tib_axis = rotate(angle, -1, 0)
        pat_angle = round(2 * angle / 3, 6)
        pat_origin = pivot(pat_angle, 24, 7)
        pat_axis = rotate(pat_angle, 0, 1)
        poses.append((tib_origin, tib_axis, pat_angle, pat_origin, pat_axis))
        if angle:
            tib = fit_offset(lower, fixed, angle, tib_origin, tib_axis, 0.16, -9, 16)
            pat = fit_offset(patella, fixed, pat_angle, pat_origin, pat_axis, 0.16, -20, 16)
            offsets.append((tib, pat))

    # Smooth scalar offsets, then audit the rounded, interpolated transforms.
    smooth = gaussian_filter1d(np.array(offsets), sigma=1.5, axis=0, mode="nearest")
    smooth[0] = 0
    tx, kneecap = [], []
    for (t0, tn, angle, p0, pn), (dt, dp) in zip(poses, smooth):
        tx.append((t0 + dt * tn).round(5).tolist())
        kneecap.append([angle, *(p0 + dp * pn).round(5).tolist()])
    return {"stepsPerDegree": STEPS_PER_DEGREE, "translations": tx, "patella": kneecap, "spread": SPREAD,
            "groups": {"fixed": list(FIXED), "tibial": list(SHANK), "patellar": list(CAP)}}


def verify_separation(vectors):
    parts = json.loads((ROOT / "assets" / "mesh.json").read_bytes())["parts"]
    if set(vectors) != set(parts) or vectors != SPREAD:
        raise ValueError("Invalid or stale separation table")
    meshes = {k: solid(np.array(p["positions"], dtype=np.float32).reshape(-1, 3),
                       np.reshape(p["indices"], (-1, 3))) for k, p in parts.items()}
    checks = 0
    for percent in range(101):
        shifted = {k: m.translate(np.asarray(vectors[k]) * (percent / 100)) for k, m in meshes.items()}
        for a, b in combinations(parts, 2):
            if (shifted[a] ^ shifted[b]).num_tri():
                raise ValueError(f"Overlap in separated view at {percent}%: {a}/{b}")
            checks += 1
    print(f"PASS {checks} separated-view pairs including the original 0% pose")


def samples(motion, stride=1):
    if motion["stepsPerDegree"] != STEPS_PER_DEGREE:
        raise ValueError("Unexpected angular resolution")
    tx = np.asarray(motion["translations"])
    patella = np.asarray(motion["patella"])
    for i in range(0, 100 * STEPS_PER_DEGREE + 1, stride):
        angle = i / STEPS_PER_DEGREE
        lo, hi = int(angle), min(int(angle) + 1, 100)
        w = angle - lo
        yield (angle, tx[lo] + (tx[hi]-tx[lo])*w, patella[lo]*(1-w) + patella[hi]*w)


def verify(motion, groups):
    if motion["groups"] != {"fixed": list(FIXED), "tibial": list(SHANK), "patellar": list(CAP)}:
        raise ValueError("Unexpected motion grouping")
    verify_separation(motion["spread"])
    fixed, lower, patella = groups
    for name, columns in (("translations", 3), ("patella", 4)):
        rows = np.array(motion[name], dtype=float)
        if rows.shape != (101, columns) or not np.isfinite(rows).all() or np.any(rows[0]):
            raise ValueError(f"Invalid {name} table")
        if np.any(rows[:, -3]):
            raise ValueError(f"Unexpected lateral shift in {name}")

    # Intra-group relationships are invariant, so check each once.
    for group in groups:
        for a, b in combinations(group.decompose(), 2):
            if (a ^ b).num_tri():
                raise ValueError("Internal group overlap")

    samples_checked = []
    previous_y = float("inf")
    for angle, tib, pat in samples(motion):
        if abs(pat[0] - 2 * angle / 3) > 1e-6:
            raise ValueError(f"Unexpected patellar rotation at {angle} degrees")
        shank = lower.rotate((angle, 0, 0)).translate(tib)
        cap = patella.rotate((pat[0], 0, 0)).translate(pat[1:])
        y = cap.to_mesh64().vert_properties[:, 1].mean()
        if y >= previous_y:
            raise ValueError(f"Patellar descent reversed at {angle} degrees")
        previous_y = y
        gaps = []
        for pair, a, b, low, high in (
            ("femur/shank", fixed, shank, 0.015 if angle == 0 else 0.025, 0.45),
            ("femur/patella", fixed, cap, 0.025, 0.46),
            ("shank/patella", shank, cap, 1.0, None),
        ):
            gap = a.min_gap(b, high or low)
            if gap < low or (high and gap >= high) or (a ^ b).num_tri():
                raise ValueError(f"{pair} collision or invalid gap at {angle} degrees ({gap} mm)")
            gaps.append(gap)
        samples_checked.append(gaps)
    between = sum(len(a)*len(b) for a,b in combinations((FIXED, SHANK, CAP), 2))
    inside = sum(len(g)*(len(g)-1)//2 for g in (FIXED, SHANK, CAP))
    print(f"{len(samples_checked)} poses, {between} cross-group pairs per pose, {inside} invariant pairs passed.")
    for name, gaps in zip(("Femur/shank", "Femur/patella"), np.array(samples_checked).T):
        print(f"{name} sampled minimum gaps: {min(gaps):.4f} to {max(gaps):.4f} mm")
    print("Shank/patella sampled gap >= 1 mm.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verify-only", action="store_true")
    args = parser.parse_args()
    groups = load_groups()
    motion = json.loads(OUT.read_bytes()) if args.verify_only else build(groups)
    verify(motion, groups)
    if not args.verify_only:
        OUT.write_bytes(json.dumps(motion, separators=(",", ":"), allow_nan=False).encode() + b"\n")
    print("SHA256", hashlib.sha256(OUT.read_bytes()).hexdigest())


if __name__ == "__main__":
    main()

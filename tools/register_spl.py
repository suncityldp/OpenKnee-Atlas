"""Register the public SPL Knee Atlas fat body to the OKS003 viewer coordinates.

Usage: python tools/register_spl.py /path/to/knee-2016-09/Data aligned.npz
The intermediate surfaces still need clearance against the moving model.
See docs/REGISTRATION.md and docs/SPL-LICENSE.txt.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import re

import numpy as np
from scipy.spatial import cKDTree
import trimesh

from mesh_build import center, solid

TARGET = Path(__file__).resolve().parents[1] / "assets" / "mesh.json"
BONES = ("femur", "tibia", "fibula", "patella")
SPL = {
    "femur": ("Model_95_femur.vtk", "d099e5a6717369846badbb753ae690566fd3451b1ce91dde92817d03d7abd32f"),
    "tibia": ("Model_96_tibia.vtk", "f37da13f3a5bf4165647358be9f1418fc3a2b4bc6742ceaea57ea5f934b24283"),
    "fibula": ("Model_97_fibula.vtk", "5ad311858fd4ed44999328d0c3d2fca8b1a8aa9ff8390788ca05dee13e6abc49"),
    "patella": ("Model_98_patella.vtk", "592fdfbb7dda4b1a9fe89a5c2d3cc1b5eacfed12490eceda92c3d1d0958ede76"),
    "ml": ("Model_81_lateral_meniscus.vtk", "c161104052b12ef8ad84e2634d0bc75d3d2fd31b87bf10fd40a9fb1f4452b96a"),
    "mm": ("Model_82_medial_meniscus.vtk", "5d347c130656a21af2c9fc5066a55b45df4129a8c415bd4cc8bc39949100ba29"),
    "fat": ("Model_9_infrapatellar_fat_body.vtk", "68b27ab4daea14a7049573926c3330c6d1e28dff6ad6192904b29bf2ad0ee1d3"),
}


def decode(folder, key):
    """Read only the pinned legacy VTK binary triangle strips in the atlas."""
    filename, digest = SPL[key]
    raw = (folder / filename).read_bytes()
    if hashlib.sha256(raw).hexdigest() != digest:
        raise ValueError(f"Expected SPL Knee Atlas release in docs/REGISTRATION.md: {filename}")
    header = re.search(rb"POINTS (\d+) float\n", raw)
    points = np.frombuffer(raw, ">f4", int(header[1]) * 3, header.end()).reshape(-1, 3)
    header = re.search(rb"TRIANGLE_STRIPS (\d+) (\d+)\n", raw)
    stream = np.frombuffer(raw, ">i4", int(header[2]), header.end()).astype(np.int32)
    starts = np.empty(int(header[1]), dtype=np.int64)
    cursor = 0
    for k in range(len(starts)):
        starts[k] = cursor
        cursor += int(stream[cursor]) + 1
    if cursor != stream.size or np.any(stream[starts] < 3):
        raise ValueError(f"Unexpected strip lengths in {filename}")
    # Each n-point strip has n-2 alternating triangles and one length prefix.
    sizes = stream[starts] - 2
    i = np.arange(sizes.sum()) + np.repeat(3 * np.arange(len(starts)) + 1, sizes)
    odd = (i - np.repeat(starts, sizes) - 1) % 2
    faces = np.stack([stream[i + odd], stream[i + 1 - odd], stream[i + 2]], axis=1)
    unique, remap = np.unique(points.astype(np.float64), axis=0, return_inverse=True)
    return unique, remap[faces]


def fit(x, y, w):
    """Weighted orientation-preserving similarity, using row vectors."""
    a = np.average(x, axis=0, weights=w)
    b = np.average(y, axis=0, weights=w)
    u, d, vt = np.linalg.svd(((x - a) * w[:, None]).T @ (y - b))
    if np.linalg.det(u @ vt) < 0:
        u[:, -1] *= -1
        d[-1] *= -1
    scale = d.sum() / ((x - a)**2 * w[:, None]).sum()
    mat = (u @ vt) * scale
    return mat, b - a @ mat


def register(src, tgt):
    lateral, medial = [center(src[k]) for k in ("ml", "mm")]
    x = lateral - medial
    scale = np.linalg.norm(tgt["ml"].mean(0) - tgt["mm"].mean(0)) / np.linalg.norm(x)
    x /= np.linalg.norm(x)
    z = np.cross(x, [0, 0, 1])
    z /= np.linalg.norm(z)
    mat = np.stack([x, np.cross(z, x), z], axis=1) * scale
    off = -((lateral + medial) / 2) @ mat

    # Avoid scan end caps. Equalize each bone's total influence even though
    # a long bone has many more points than the patella or fibula.
    clouds = []
    for k in BONES:
        x = src[k][0]
        x = x[np.abs(x[:, 2]) < 56]
        clouds.append((x[::max(1, len(x) // 4000)], cKDTree(tgt[k])))
    for _ in range(90):
        x_points, y_points, weights = [], [], []
        for x, tree in clouds:
            d, j = tree.query(x @ mat + off)
            w = (1 + (d / 3)**2)**(-1)
            x_points.append(x)
            y_points.append(tree.data[j])
            weights.append(w / w.sum())
        old, prev = mat, off
        mat, off = fit(np.concatenate(x_points), np.concatenate(y_points), np.concatenate(weights))
        if np.linalg.norm(mat - old) < 1e-6 and np.linalg.norm(off - prev) < 1e-5:
            break
    else:
        raise ValueError("SPL registration failed to converge")
    return mat, off


def fat_surface(v, f):
    # This release contains 15 duplicate triangle pairs and five tiny
    # disconnected shells. Keep the largest closed component of unique faces.
    _, inverse, counts = np.unique(np.sort(f, axis=1), axis=0, return_inverse=True, return_counts=True)
    mesh = trimesh.Trimesh(v, f[counts[inverse] == 1], process=False)
    mesh.remove_unreferenced_vertices()
    main = max(mesh.split(only_watertight=False, repair=False), key=lambda part: len(part.vertices))
    if not main.is_volume or main.euler_number != 2 or len(main.vertices) != 74245:
        raise ValueError("Unexpected infrapatellar fat body topology")
    shape = solid(main.vertices, main.faces)
    reduced = shape.simplify(0.15)
    if abs(reduced.volume() / shape.volume() - 1) > 0.001:
        raise ValueError("Unexpected change in fat body volume after simplification")
    mesh = reduced.to_mesh64()
    print(f"Fat body {reduced.num_tri()} triangles, volume {reduced.volume():.2f} mm^3 before clearance")
    return mesh.vert_properties, mesh.tri_verts


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    source = {k: decode(args.folder, k) for k in SPL}
    parts = json.loads(TARGET.read_text(encoding="utf-8"))["parts"]
    target = {k: np.array(parts[k]["positions"]).reshape(-1, 3) for k in (*BONES, "ml", "mm")}
    mat, off = register(source, target)
    if not 0.96 < np.linalg.det(mat)**(1/3) < 1.01:
        raise ValueError("Unexpected SPL scale or reflection")
    matrix = np.eye(4)
    matrix[:3, :3], matrix[:3, 3] = mat.T, off
    print("Transform from SPL VTK to OKS003 viewer, homogeneous column vectors:\n", matrix)
    data = {"matrix": matrix}
    for name, (points, faces) in source.items():
        aligned = points @ mat + off
        if name == "fat":
            aligned, faces = fat_surface(aligned, faces)
        else:
            d = cKDTree(target[name]).query(aligned[np.abs(points[:, 2]) < 56])[0]
            median, p95 = np.percentile(d, [50, 95])
            print(f"{name:8} vertex distances (mm) median {median:.2f}, p95 {p95:.2f}")
            if median > 2.2 or p95 > 7.0:
                raise ValueError(f"Unexpected SPL residuals for {name}")
        data[name] = aligned
        data[name + "Faces"] = faces
    if not (data["fibula"][:, 0].mean() > 0 and data["patella"][:, 2].mean() > 0
            and data["fat"][:, 1].mean() < data["patella"][:, 1].mean()):
        raise ValueError("Unexpected side or anterior direction")
    np.savez(args.output, **data)


if __name__ == "__main__":
    main()

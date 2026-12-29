"""Build the public WebGL surfaces from Open Knee(s) OKS003, CC BY-SA 3.0.

Usage: python tools/mesh_build.py /path/to/Geometry
No network, private discovery, or external executable is used here.
"""
from __future__ import annotations

import argparse
import hashlib
from itertools import combinations
import json
from pathlib import Path

import manifold3d as md
import numpy as np
import trimesh

ROOT = Path(__file__).resolve().parents[1]
# Preserve hard tissue first. Never mix specimens or revisions.
OBJECTS = {
    "femur": ("oks003_FMB_AGS_LVTIT.stl", "fab64705d9e780f3fd7e0c0a1835d0f8096592f3a27d583b7566baa3b1cef122"),
    "tibia": ("oks003_TBB_AGS_LVTIT.stl", "90e2a2de0853637a1af8829bff924e265df2d37ecb5ee81cc9f9173020f66cca"),
    "fibula": ("oks003_FBB_AGS_LVTIT.stl", "2243d0afe287c20cd49cfd044356c7c75b38464c598cbc4de1a6bb97e56db712"),
    "patella": ("oks003_PTB_AGS_LVTIT.stl", "3a60216d6af40c44306487763cc25176ddfe9f467497a4f64cbaa36df7e246f9"),
    "cartFemur": ("oks003_FMC_AGS_03_LVTIT.stl", "8b8f848310eccb40da8b40ab581cd5283799bc0753635f04ffd795690961a0b5"),
    "cartMed": ("oks003_TBC-M_AGS_LVTIT_02.stl", "cb45845df56e1d0c22db6eaf780282b904fdbcb65e1e2e5fe57e0235f1800b4d"),
    "cartLat": ("oks003_TBC-L_AGS_LVTTIT_02.stl", "298f2bf3c8225a3125ed2fee2226d837b578deb3f1385c49eaf9319ac58e864e"),
    "cartPatella": ("oks003_PTC_AGS_LVTIT.stl", "c3f3c0e4b05a8a9d90677e8ab82b31be3b97346172ca4dcef40dd9f1d84f737f"),
    "mm": ("oks003_MNS-M_AGS_02_LVTIT.stl", "a3be9d2fef8cde2078b19637fd5a3bdc7f9f8b3ad4de4d871b7ac8b227a4b975"),
    "ml": ("oks003_MNS-L_AGS_02_LVTIT.stl", "5b2771eb28f28b5e614e05449e48d7209970b9f70ebee20878df3c28132638a0"),
    "acl": ("oks003_ACL_AGS_LVTIT.stl", "a9baece1f90e73a8fed3fb2c3cbca0fbea0ea242bdb94805d93af318a04e70e8"),
    "pcl": ("oks003_PCL_AGS_LVTIT.stl", "8c0c1cb4f6b3af56cc95b4d6e2faf9bca8e73b5572fb178cb6682a6c846bf4f4"),
    "mcl": ("oks003_MCL_AGS_02_LVIT.stl", "5ba0807e7b269ee30b612e052e7a0b27c46437fea98aef0f319afbec5f6c5afc"),
    "lcl": ("oks003_LCL_AGS_LIT.stl", "2d664c17fb4c0f377ef203854b0c8b24f54657107ec782ad3067508c9a43cc02"),
}


def decode(directory: Path, name: str) -> tuple[np.ndarray, np.ndarray]:
    filename, digest = OBJECTS[name]
    raw = (directory / filename).read_bytes()
    if hashlib.sha256(raw).hexdigest() != digest:
        raise ValueError(f"Expected OKS003 release in docs/MODEL.md: {filename}")
    count = int.from_bytes(raw[80:84], "little")
    if not count or len(raw) != count * 50 + 84:
        raise ValueError(f"Malformed STL for {name}")
    triangles = np.ndarray((count, 3, 3), dtype="<f4", buffer=raw, offset=96, strides=(50, 12, 4))
    points, indices = np.unique(triangles.reshape(-1, 3), axis=0, return_inverse=True)
    return points.astype(float), indices.reshape(-1, 3)


def center(part):
    vertices, faces = part
    a, b, c = vertices[faces].transpose(1, 0, 2)
    weights = np.linalg.norm(np.cross(b - a, c - a), axis=1)
    return np.average((a + b + c) / 3, axis=0, weights=weights)


def unit(axis):
    return axis / np.linalg.norm(axis)


def frame(parts):
    lateral, medial = center(parts["ml"]), center(parts["mm"])
    x = unit(lateral - medial)
    z = unit(np.cross(x, [0, 0, 1]))
    y = np.cross(z, x)
    return (lateral + medial) / 2, np.stack([x, y, z], axis=1)


def solid(vertices, faces):
    item = md.Manifold(md.Mesh64(np.ascontiguousarray(vertices, dtype=np.float64),
                                 np.ascontiguousarray(faces, dtype=np.uint64)))
    if item.status() != md.Error.NoError or item.is_empty() or item.volume() <= 0:
        raise ValueError(f"Invalid solid ({item.status()})")
    return item


def expand(item):
    mesh = item.to_mesh64()
    tri = trimesh.Trimesh(mesh.vert_properties, mesh.tri_verts, process=False)
    return solid(tri.vertices + 0.04 * tri.vertex_normals, tri.faces)


def export(parts):
    origin, basis = frame(parts)
    result, shapes = {}, {}
    for key, (position, index) in parts.items():
        shape = solid((position - origin) @ basis, index)
        if key in ("tibia", "fibula", "femur"):
            inward = -1 if key == "femur" else 1
            shape = shape.trim_by_plane((0, inward, 0), -110)
        shape = shape.simplify(0.035)
        initial = shape.volume()
        touches = []
        for other, obstacle in shapes.items():
            if (shape ^ obstacle).num_tri():
                shape = shape - expand(obstacle)
                touches.append(other)
        if touches:
            shape = shape.simplify(0.006)
        if shape.volume() < initial * 0.88:
            raise ValueError(f"{key} lost too much volume")
        mesh = shape.to_mesh64()
        result[key] = {
            "positions": mesh.vert_properties.round(4).ravel().tolist(),
            "indices": mesh.tri_verts.ravel().tolist(),
        }
        shapes[key] = shape
        print(f"{key:10} {shape.num_tri():6} faces. Clipped volume "
              f"{100 * (1 - shape.volume()/initial):5.2f}%. Against {', '.join(touches) or '-'}")
    return {"parts": result}


def verify(data):
    """Audit the float32 positions as uploaded to a WebGL buffer."""
    if set(data["parts"]) != set(OBJECTS):
        raise ValueError("Missing or unknown part")
    shapes, centers = {}, {}
    for key, part in data["parts"].items():
        xyz = np.array(part["positions"], dtype=np.float32).reshape(-1, 3)
        faces = np.array(part["indices"], dtype=np.int64).reshape(-1, 3)
        if not np.isfinite(xyz).all() or faces.min() < 0 or faces.max() >= len(xyz):
            raise ValueError(f"Bad buffer data in {key}")
        obj = trimesh.Trimesh(xyz, faces, process=False)
        if not (obj.is_volume and obj.is_winding_consistent and obj.is_watertight
                and obj.body_count == 1 and obj.euler_number == 2):
            raise ValueError(f"Invalid topology or winding in {key}")
        if obj.area_faces.min() <= 0 or not np.isfinite(obj.vertex_normals).all():
            raise ValueError(f"Degenerate face or invalid normals in {key}")
        shapes[key] = solid(xyz, faces)
        centers[key] = obj.centroid
    if not (centers["ml"][0] > 0 > centers["mm"][0]
            and centers["patella"][2] > 0
            and centers["femur"][1] > 0 > centers["tibia"][1]):
        raise ValueError("Incorrect anatomical axes")
    pairs = 0
    for (a, left), (b, right) in combinations(shapes.items(), 2):
        shared = left ^ right
        if shared.status() != md.Error.NoError or shared.num_tri():
            raise ValueError(f"Overlap after quantization: {a} / {b}")
        pairs += 1
    print(f"{len(shapes)} closed outward-facing parts. {pairs} static pair tests passed.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path, nargs="?")
    parser.add_argument("--output", type=Path, default=ROOT / "assets" / "mesh.json")
    parser.add_argument("--verify-only", action="store_true")
    args = parser.parse_args()
    if args.verify_only:
        verify(json.loads(args.output.read_bytes()))
    else:
        if not args.directory:
            parser.error("Provide the OKS003 Geometry directory or use --verify-only")
        data = export({key: decode(args.directory, key) for key in OBJECTS})
        verify(data)
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_bytes(json.dumps(data, allow_nan=False, separators=(",", ":")).encode() + b"\n")
    print("SHA256", hashlib.sha256(args.output.read_bytes()).hexdigest())


if __name__ == "__main__":
    main()

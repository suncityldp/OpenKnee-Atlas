"""Deterministic per-vertex ambient accessibility and curvature for mesh.json.

Run from the project root with Python, NumPy, SciPy and Numba. See docs/SHADING.md.
No external mesh or ray tracing service is used.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
from pathlib import Path

import numpy as np
from numba import njit, prange
from scipy.sparse import csr_matrix

ROOT = Path(__file__).resolve().parents[1]
MESH = ROOT / "assets" / "mesh.json"
OUT = ROOT / "assets" / "shading.json"
RAYS = 512
SELF_RADIUS = 18.0
CONTACT_RADIUS = 12.0


def unit(rows):
    lengths = np.linalg.norm(rows, axis=1, keepdims=True)
    if not np.all(np.isfinite(lengths) & (lengths > 0)):
        raise ValueError("Invalid triangle, edge or vertex normal")
    return rows / lengths


def prepare(mesh):
    v = np.asarray(mesh["positions"], dtype=np.float64).reshape(-1, 3)
    f = np.asarray(mesh["indices"], dtype=np.int64).reshape(-1, 3)
    if f.min() < 0 or f.max() >= len(v):
        raise ValueError("Triangle index out of range")
    a, b, c = v[f].transpose(1, 0, 2)
    fn = unit(np.cross(b - a, c - a))
    # Weight by incident angle, so skinny triangles at tissue interfaces
    # neither dominate the normals nor get as much weight as large angles.
    normals = np.zeros_like(v)
    for k in range(3):
        i, j, l = np.roll(f, -k, axis=1).T
        u, w = v[j] - v[i], v[l] - v[i]
        angles = np.arctan2(np.linalg.norm(np.cross(u, w), axis=1), (u * w).sum(axis=1))
        np.add.at(normals, i, fn * angles[:, None])
    normals = unit(normals)

    # Each directed edge occurs once in a consistently wound closed mesh.
    # Smooth on connected edges only, never across narrow gaps or other parts.
    i = f.ravel()
    j = np.roll(f, -1, axis=1).ravel()
    delta = v[j] - v[i]
    d2 = (delta * delta).sum(axis=1)
    weights = 1 / (1 + d2 / 2.25)
    weights /= np.bincount(i, weights=weights, minlength=len(v))[i]
    near = csr_matrix((weights, (i, j)), shape=(len(v), len(v)))
    if np.any(near.getnnz(axis=1) == 0):
        raise ValueError("Isolated vertex")
    # Signed normal variation per unit length. A sphere has positive
    # curvature on its outside. Bound short-edge noise before averaging.
    n = unit(0.65 * normals + 0.35 * (near @ normals))
    k = ((n[j] - n[i]) * delta).sum(axis=1) / np.maximum(d2, 0.04)
    k = np.bincount(i, weights=weights * k.clip(-0.6, 0.6), minlength=len(v))
    return v, f, normals, near, k


def hierarchy(parts):
    """Stackless, depth-first AABB tree for each part. Only faces are permuted."""
    bounds, nodes, order = [], [], []
    offset = 0
    for owner, (v, f, *_) in enumerate(parts):
        tris = v[f]
        lo, hi = tris.min(axis=1), tris.max(axis=1)
        centres = tris.mean(axis=1)

        def split(ids):
            index = len(nodes)
            nodes.append(None)
            lower = lo[ids].min(axis=0)
            upper = hi[ids].max(axis=0)
            bounds.append(np.r_[lower - 1e-8, upper + 1e-8])
            begin = end = len(order)
            if len(ids) <= 6:
                order.extend(f[ids] + offset)
                end = len(order)
            else:
                axis = np.argmax(np.ptp(centres[ids], axis=0))
                ids = ids[np.argsort(centres[ids, axis], kind="stable")]
                mid = len(ids) // 2
                split(ids[:mid])
                split(ids[mid:])
            nodes[index] = owner, begin, end, len(nodes)

        split(np.arange(len(f)))
        offset += len(v)
    faces = np.asarray(order)
    vertices = np.vstack([p[0] for p in parts])
    a, b, c = vertices[faces].transpose(1, 0, 2)
    return np.asarray(bounds), np.asarray(nodes), faces, np.column_stack((a, b - a, c - a))


@njit(inline="always")
def distance(tri, x, y, z, dx, dy, dz):
    """Two-sided Möller–Trumbore intersection. Ignore hits at the ray origin."""
    ax, ay, az, bx, by, bz, cx, cy, cz = tri
    px, py, pz = dy * cz - dz * cy, dz * cx - dx * cz, dx * cy - dy * cx
    det = bx * px + by * py + bz * pz
    if abs(det) < 1e-12:
        return math.inf
    tx, ty, tz = x - ax, y - ay, z - az
    u = (tx * px + ty * py + tz * pz) / det
    if u < 0 or u > 1:
        return math.inf
    qx, qy, qz = ty * bz - tz * by, tz * bx - tx * bz, tx * by - ty * bx
    v = (dx * qx + dy * qy + dz * qz) / det
    if v < 0 or u + v > 1:
        return math.inf
    t = (cx * qx + cy * qy + cz * qz) / det
    return t if t > 1e-6 else math.inf


@njit
def trace(tree, vertex, part, x, y, z, dx, dy, dz):
    boxes, nodes, faces, triangles = tree
    rx = 1.0 / dx if dx else 1e30
    ry = 1.0 / dy if dy else 1e30
    rz = 1.0 / dz if dz else 1e30
    own, other = SELF_RADIUS, CONTACT_RADIUS
    node = 0
    while node < len(nodes):
        owner, begin, end, escape = nodes[node]
        xmin, ymin, zmin, xmax, ymax, zmax = boxes[node]
        tx, ux = (xmin - x) * rx, (xmax - x) * rx
        ty, uy = (ymin - y) * ry, (ymax - y) * ry
        tz, uz = (zmin - z) * rz, (zmax - z) * rz
        far = own if owner == part else other
        enter = max(0.0, min(tx, ux), min(ty, uy), min(tz, uz))
        leave = min(far, max(tx, ux), max(ty, uy), max(tz, uz))
        if enter > leave:
            node = escape
            continue
        for index in range(begin, end):
            if owner == part and (faces[index, 0] == vertex or faces[index, 1] == vertex
                                  or faces[index, 2] == vertex):
                continue
            hit = distance(triangles[index], x, y, z, dx, dy, dz)
            if owner == part:
                own = min(own, hit)
            else:
                other = min(other, hit)
        node += 1
    return own / SELF_RADIUS, other / CONTACT_RADIUS


@njit(parallel=True)
def integrate(tree, vertices, normals, owners, samples):
    result = np.empty((len(vertices), 2))
    for vertex in prange(len(vertices)):
        x, y, z = vertices[vertex]
        nx, ny, nz = normals[vertex]
        # Stable tangent basis, including the poles. Rotate the sampling
        # pattern per vertex to prevent coherent bands on near-flat faces.
        sign = 1 if nz >= 0 else -1
        a = -1 / (sign + nz)
        b = nx * ny * a
        phase = 2 * math.pi * ((vertex * 0.4142135623730951) % 1)
        co, si = math.cos(phase), math.sin(phase)
        own, other = 0.0, 0.0
        for sx, sy, w in samples:
            u, v = co * sx - si * sy, si * sx + co * sy
            dx = u * (1 + sign * nx * nx * a) + v * b + w * nx
            dy = u * sign * b + v * (sign + ny * ny * a) + w * ny
            dz = -u * sign * nx - v * ny + w * nz
            p, q = trace(tree, vertex, owners[vertex], x, y, z, dx, dy, dz)
            own += p * p * (3 - 2 * p)
            other += q * q * (3 - 2 * q)
        result[vertex, 0] = own / len(samples)
        result[vertex, 1] = other / len(samples)
    return result


def bake(mesh):
    parts = [prepare(m) for m in mesh.values()]
    owners = np.repeat(np.arange(len(parts)), [len(p[0]) for p in parts])
    index = np.arange(RAYS)
    r2 = (index + 0.5) / RAYS
    theta = index * (math.pi * (3 - math.sqrt(5)))
    samples = np.column_stack((np.sqrt(r2) * np.cos(theta),
                               np.sqrt(r2) * np.sin(theta), np.sqrt(1 - r2)))
    exposure = integrate(hierarchy(parts), np.vstack([p[0] for p in parts]),
                         np.vstack([p[2] for p in parts]), owners, samples)
    result = {}
    start = 0
    for key, (v, _, _, near, k) in zip(mesh, parts):
        stop = start + len(v)
        channels = np.column_stack((exposure[start:stop], k))
        for weight in (0.45, 0.32):
            channels += weight * ((near @ channels) - channels)
        channels[:, 2] = 0.5 + 0.5 * np.tanh(3.5 * channels[:, 2])
        if not np.isfinite(channels).all():
            raise ValueError(f"Non-finite shading for {key}")
        values = np.rint(255 * channels.clip(0, 1)).astype(np.uint8)
        result[key] = dict(zip(("self", "contact", "curve"), values.T.tolist()))
        start = stop
    return result


def validate(mesh, result):
    if set(mesh) != set(result):
        raise ValueError("Missing or extra mesh part")
    print("Part         vertices    self/contact/curve: mean [5th,95th]")
    for name, model in mesh.items():
        channels = result[name]
        if set(channels) != {"self", "contact", "curve"}:
            raise ValueError(f"Incorrect shading channels for {name}")
        n = len(model["positions"]) // 3
        stats = []
        for key in ("self", "contact", "curve"):
            arr = np.asarray(channels[key])
            if arr.shape != (n,) or arr.dtype.kind not in "iu" or arr.min() < 0 or arr.max() > 255:
                raise ValueError(f"Invalid shading bytes for {name}.{key}")
            if arr.min() == arr.max():
                raise ValueError(f"Constant shading channel for {name}.{key}")
            low, high = np.percentile(arr, [5, 95])
            stats.append(f"{arr.mean():5.1f} [{low:3.0f},{high:3.0f}]")
        print(f"{name:12s} {n:6d}     " + "  ".join(stats))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    options = parser.add_mutually_exclusive_group()
    options.add_argument("--check", action="store_true", help="Rebake and compare without writing")
    options.add_argument("--verify-only", action="store_true", help="Validate byte ranges and counts")
    args = parser.parse_args()
    mesh = json.loads(MESH.read_bytes())["parts"]
    result = json.loads(OUT.read_bytes()) if args.verify_only else bake(mesh)
    validate(mesh, result)
    encoded = json.dumps(result, separators=(",", ":"), allow_nan=False).encode() + b"\n"
    if args.check and OUT.read_bytes() != encoded:
        raise ValueError("Shading does not match this mesh and bake")
    if not args.check and not args.verify_only:
        OUT.write_bytes(encoded)
    print("SHA256", hashlib.sha256(OUT.read_bytes()).hexdigest())


if __name__ == "__main__":
    main()

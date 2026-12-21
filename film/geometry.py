"""Turns public structures into geometry for film/render.py.
Protein and bound drug: PDB 8STG, chain A. Drifting drugs: PubChem 3D conformers.
Usage: geometry.py <8STG.pdb> <folder of .sdf> <out.npz>"""
import sys, glob, os
import numpy as np
from scipy.ndimage import gaussian_filter
from skimage.measure import marching_cubes

pdb, sdfs, out = sys.argv[1:4]
RADIUS = {"H": 1.1, "C": 1.7, "N": 1.55, "O": 1.52, "F": 1.47, "S": 1.8, "Cl": 1.75, "P": 1.8, "Br": 1.85, "B": 1.7}
COVALENT = {"H": 0.31, "C": 0.76, "N": 0.71, "O": 0.66, "F": 0.57, "S": 1.05, "Cl": 1.02, "P": 1.07, "Br": 1.2, "B": 0.84}

protein, drug = [], []
for line in open(pdb):
    if line[:6] not in ("ATOM  ", "HETATM") or line[21] != "A": continue
    el = line[76:78].strip().capitalize()
    xyz = [float(line[i:i + 8]) for i in (30, 38, 46)]
    if line[17:20] == "WCJ": drug.append((el, xyz))
    elif line[:4] == "ATOM" and el != "H": protein.append((el, xyz))

pocket = np.mean([x for _, x in drug], axis=0)
P = np.array([x for _, x in protein]) - pocket
D = np.array([x for _, x in drug]) - pocket

# The way out of the pocket: the direction with the fewest protein atoms in front of the drug.
rng = np.random.default_rng(1)
dirs = rng.normal(size=(4000, 3)); dirs /= np.linalg.norm(dirs, axis=1)[:, None]
near = P[np.linalg.norm(P, axis=1) < 30]
unit = near / np.linalg.norm(near, axis=1)[:, None]
crowd = np.exp((unit @ dirs.T - 1) * 9).sum(0)
exit_ = dirs[crowd.argmin()]
print("atoms", len(P), "drug", len(D), "exit crowding", crowd.min().round(1), "median", np.median(crowd).round(1))

# Turn everything so the way out is -Y (towards the camera) and the protein's long axis is vertical.
y = -exit_
long = np.linalg.svd(P - P.mean(0), full_matrices=False)[2][0]
z = long - (long @ y) * y; z /= np.linalg.norm(z)
R = np.stack([np.cross(y, z), y, z])
P, D = P @ R.T, D @ R.T

step, pad = 0.45, 7
lo = P.min(0) - pad
grid = np.zeros(np.ceil((P.max(0) + pad - lo) / step).astype(int), np.float32)
np.add.at(grid, tuple(((P - lo) / step).round().astype(int).T), 1)
field = gaussian_filter(grid, 1.05 / step)
v, f, *_ = marching_cubes(field, level=field.max() * 0.14)
print("surface", v.shape, f.shape)

def bonds(atoms, X):
    d = np.linalg.norm(X[:, None] - X[None], axis=-1)
    c = np.array([COVALENT.get(e, 0.8) for e in atoms])
    i, j = np.where(np.triu(d < c[:, None] + c[None] + 0.35, 1))
    return np.stack([i, j], 1)

save = {"surface_v": v * step + lo, "surface_f": f, "drug_x": D, "drug_e": [e for e, _ in drug]}
save["drug_b"] = bonds(save["drug_e"], D)
names = []
for path in sorted(glob.glob(os.path.join(sdfs, "*.sdf"))):
    L = open(path).read().split("\n"); n = int(L[3][:3])
    rows = [l.split() for l in L[4:4 + n]]
    X = np.array([[float(q) for q in r[:3]] for r in rows]); e = [r[3] for r in rows]
    if np.ptp(X[:, 2]) < 0.5: continue  # a flat drawing, not a 3D structure
    k = len(names); names.append(os.path.basename(path)[:-4])
    save |= {f"m{k}_x": X - X.mean(0), f"m{k}_e": e, f"m{k}_b": bonds(e, X)}
save["names"] = names
np.savez_compressed(out, **save)
print(len(names), "drifting drugs:", ", ".join(names))

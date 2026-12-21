"""Renders the opening film from film/geometry.py's output.
Usage: blender -b -P film/render.py -- <geo.npz> <outdir> <width> <height> <samples> <frames> [i,j,k | start:end:step] [matte]
With "matte" it renders the mask of what floats in front of the titles: black in front, white behind."""
import bpy, sys, os
import numpy as np
from mathutils import Matrix, Vector, Quaternion

geo, out, W, H, SPP, N = sys.argv[sys.argv.index("--") + 1:][:6]
pick = sys.argv[sys.argv.index("--") + 7] if len(sys.argv) > sys.argv.index("--") + 7 else f"0:{N}:1"
MATTE = sys.argv[-1] == "matte"
if pick == "matte": pick = f"0:{N}:1"
W, H, SPP, N = int(W), int(H), int(SPP), int(N)
frames = range(*map(int, pick.split(":"))) if ":" in pick else [int(x) for x in pick.split(",")]
G = np.load(geo)
A = 0.1  # one Blender unit is ten angstroms
rng = np.random.default_rng(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
S.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
prefs.compute_device_type = "METAL"; prefs.get_devices()
for d in prefs.devices: d.use = d.type == "METAL"
S.cycles.device = "GPU"; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.cycles.denoiser = "OPENIMAGEDENOISE"
S.cycles.max_bounces = 5; S.cycles.caustics_reflective = S.cycles.caustics_refractive = False
S.render.use_persistent_data = True
S.render.resolution_x, S.render.resolution_y = W, H
S.render.image_settings.file_format = "PNG"
S.view_settings.view_transform = "AgX"; S.view_settings.look = "AgX - Medium High Contrast"

def rgb(h): c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); return (*np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4), 1)
FOG = "#123746"

def fog_color(nt):
    """Same soft gradient for the background and for whatever fades into it, so distance has no edge."""
    win = nt.nodes.new("ShaderNodeTexCoord"); sep = nt.nodes.new("ShaderNodeSeparateXYZ"); ramp = nt.nodes.new("ShaderNodeValToRGB")
    nt.links.new(win.outputs["Window"], sep.inputs[0]); nt.links.new(sep.outputs["Y"], ramp.inputs[0])
    e = ramp.color_ramp.elements
    ramp.color_ramp.interpolation = "B_SPLINE"
    e[0].position, e[0].color = -0.0, rgb("#071a26"); e[1].position, e[1].color = 1.0, rgb("#4f7f86")
    m = e.new(0.45); m.color = rgb(FOG); m = e.new(0.75); m.color = rgb("#275563")
    return ramp.outputs[0]

def material(name, color, rough=0.35, sss=0.0, glow=0.0, fog=(9, 34), spec=0.5, bump=0.0, edge=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; n = nt.nodes
    b, o = n["Principled BSDF"], n["Material Output"]
    b.inputs["Base Color"].default_value = rgb(color); b.inputs["Roughness"].default_value = rough
    b.inputs["Specular IOR Level"].default_value = spec
    if sss:
        b.inputs["Subsurface Weight"].default_value = sss; b.inputs["Subsurface Scale"].default_value = 0.35
        b.inputs["Subsurface Radius"].default_value = (1.0, 0.7, 0.55)
    if glow: b.inputs["Emission Color"].default_value = rgb(color); b.inputs["Emission Strength"].default_value = glow
    if edge:
        lw = n.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = 0.35; mc = n.new("ShaderNodeMix"); mc.data_type = "RGBA"
        nt.links.new(lw.outputs["Facing"], mc.inputs[0]); mc.inputs[6].default_value = rgb(color); mc.inputs[7].default_value = rgb(edge)
        nt.links.new(mc.outputs[2], b.inputs["Base Color"])
    if bump:
        tx = n.new("ShaderNodeTexNoise"); tx.inputs["Scale"].default_value = 9; tx.inputs["Detail"].default_value = 5
        bp = n.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump; bp.inputs["Distance"].default_value = 0.05
        co = n.new("ShaderNodeTexCoord"); nt.links.new(co.outputs["Object"], tx.inputs["Vector"])
        nt.links.new(tx.outputs[0], bp.inputs["Height"]); nt.links.new(bp.outputs[0], b.inputs["Normal"])
    cam, mr, mix, em = n.new("ShaderNodeCameraData"), n.new("ShaderNodeMapRange"), n.new("ShaderNodeMixShader"), n.new("ShaderNodeEmission")
    mr.interpolation_type = "SMOOTHSTEP"; mr.inputs[1].default_value, mr.inputs[2].default_value = fog
    nt.links.new(cam.outputs["View Distance"], mr.inputs[0]); nt.links.new(mr.outputs[0], mix.inputs[0])
    nt.links.new(fog_color(nt), em.inputs[0]); nt.links.new(b.outputs[0], mix.inputs[1]); nt.links.new(em.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], o.inputs[0])
    return m

def flat(color):
    """For the mask: one unlit value, or a fade from black to white around the distance the titles stand at."""
    m = bpy.data.materials.new("flat"); m.use_nodes = True; nt = m.node_tree; em = nt.nodes.new("ShaderNodeEmission")
    em.inputs[0].default_value = (1, 1, 1, 1); em.inputs[1].default_value = color or 0
    if color is None:
        cam_, mr = nt.nodes.new("ShaderNodeCameraData"), nt.nodes.new("ShaderNodeMapRange")
        nt.links.new(cam_.outputs["View Distance"], mr.inputs[0]); nt.links.new(mr.outputs[0], em.inputs[1]); PLANE.append(mr)
    nt.links.new(em.outputs[0], nt.nodes["Material Output"].inputs[0]); return m
PLANE = []

w = bpy.data.worlds.new("w"); S.world = w; w.use_nodes = True; nt = w.node_tree
bg, bg2, lp, mx = nt.nodes["Background"], nt.nodes.new("ShaderNodeBackground"), nt.nodes.new("ShaderNodeLightPath"), nt.nodes.new("ShaderNodeMixShader")
bg.inputs[0].default_value = rgb("#5f8fae"); bg.inputs[1].default_value = 0.35  # ambient light
nt.links.new(fog_color(nt), bg2.inputs[0]); nt.links.new(lp.outputs["Is Camera Ray"], mx.inputs[0])
nt.links.new(bg.outputs[0], mx.inputs[1]); nt.links.new(bg2.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], nt.nodes["World Output"].inputs[0])

BLUE = {"C": material("C", "#3987e5"), "N": material("N", "#1c5cab"), "O": material("O", "#bcd8f7"), "H": material("H", "#86b6ef"), "*": material("X", "#dbe9f8")}
WARM = {"C": material("aC", "#e8500c", glow=.25, fog=(30, 90)), "N": material("aN", "#ffb070", glow=.25, fog=(30, 90)), "O": material("aO", "#ffe0c2", glow=.2, fog=(30, 90)), "H": material("aH", "#ff8a4a", glow=.25, fog=(30, 90)), "*": material("aX", "#fff0df", glow=.2, fog=(30, 90))}
SKIN = material("protein", "#3f7486", rough=0.62, sss=0.3, fog=(10, 33), spec=0.3, bump=0.5, edge="#c9dcd6")
DUST = material("dust", "#a9cfe6", glow=0.5, fog=(6, 24))

if MATTE:
    BLUE = dict.fromkeys(BLUE, flat(None)); WARM = dict.fromkeys(WARM, flat(0)); SKIN = DUST = flat(1)
    for l in list(nt.links): nt.links.remove(l)
    nt.links.new(bg.outputs[0], nt.nodes["World Output"].inputs[0]); bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1
    S.view_settings.view_transform = "Standard"; S.view_settings.look = "None"; S.cycles.max_bounces = 0

def mesh(name, V, F, mats, idx=None):
    me = bpy.data.meshes.new(name); me.from_pydata(V.tolist(), [], F.tolist())
    for m in mats: me.materials.append(m)
    me.polygons.foreach_set("use_smooth", np.ones(len(F), bool))
    if idx is not None: me.polygons.foreach_set("material_index", np.asarray(idx, np.int32))
    me.update(); return me

bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3); o = bpy.context.object
SV = np.array([v.co for v in o.data.vertices]); SF = np.array([p.vertices for p in o.data.polygons]); bpy.data.objects.remove(o)
VDW = {"H": 1.1, "C": 1.7, "N": 1.55, "O": 1.52, "F": 1.47, "S": 1.8, "Cl": 1.75, "P": 1.8}
def molecule(name, X, E, B, palette):
    keys = list(palette); V, F, I, n = [], [], [], 0
    def add(v, f, k):
        nonlocal n
        V.append(v); F.append(f + n); I.extend([keys.index(k)] * len(f)); n += len(v)
    for x, e in zip(X, E): add(SV * VDW.get(e, 1.7) * (0.36 if e != "H" else 0.27) + x, SF, e if e in palette else "*")
    a = np.linspace(0, 2 * np.pi, 14, endpoint=False)
    q = np.array([[i, (i + 1) % 14, 14 + (i + 1) % 14, 14 + i] for i in range(14)])
    tri = np.concatenate([q[:, :3], q[:, [0, 2, 3]]])
    for i, j in B:
        d = X[j] - X[i]; u = np.cross(d, [0.3, 0.5, 0.8]); u /= np.linalg.norm(u); v = np.cross(d, u); v /= np.linalg.norm(v)
        ring = 0.2 * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * v); mid = (X[i] + X[j]) / 2
        for p, r, e in ((X[i], mid, E[i]), (mid, X[j], E[j])): add(np.concatenate([p + ring, r + ring]), tri, e if e in palette else "*")
    return mesh(name, np.concatenate(V) * A, np.concatenate(F), list(palette.values()), I)

def place(name, data): ob = bpy.data.objects.new(name, data); S.collection.objects.link(ob); return ob
protein = place("protein", mesh("protein", G["surface_v"] * A, G["surface_f"][:, ::-1], [SKIN]))
hero = place("hero", molecule("hero", G["drug_x"], [str(e) for e in G["drug_e"]], G["drug_b"], WARM))
kinds = [molecule(str(n), G[f"m{k}_x"], [str(e) for e in G[f"m{k}_e"]], G[f"m{k}_b"], BLUE) for k, n in enumerate(G["names"]) if "lirafugratinib" not in str(n)]

# --- the shot -----------------------------------------------------------------
def ease(t): t = np.clip(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10)
def along(t, keys):
    """Smooth path through (time, value) keys."""
    ts = np.array([k[0] for k in keys]); vs = np.array([np.atleast_1d(k[1]) for k in keys], float); m = np.gradient(vs, ts, axis=0); m[0] = m[-1] = 0
    i = int(np.clip(np.searchsorted(ts, t) - 1, 0, len(ts) - 2)); h = ts[i + 1] - ts[i]; u = np.clip((t - ts[i]) / h, 0, 1)
    return (2*u**3 - 3*u**2 + 1) * vs[i] + (u**3 - 2*u**2 + u) * h * m[i] + (-2*u**3 + 3*u**2) * vs[i+1] + (u**3 - u**2) * h * m[i+1]

wide = W >= H
HERO = [(0, (2.2, -40, 0.1)), (.25, (0.9, -31, 0.5)), (.5, (1.0, -19, 0.0)), (.72, (0.5, -7.5, 0.3)), (.9, (0, 0, 0)), (1, (0, 0, 0))]
side = 1.0 if wide else 0.0
CAM = [(0, (0, -50, 0)), (.25, (-0.8, -40, 0.5)), (.5, (-1.5, -31, 1.2)), (.72, (-1.0, -15.5, 1.2)), (.9, (-1.0, -7.4, 1.7)), (1, (-0.5, -5.9, 1.55))]
LOOK = [(0, (0.2 * side, -40, 0.1)), (.25, (-0.6 * side, -31, 0.4)), (.5, (-0.8 * side, -14, 0.1)), (.72, (-1.2 * side, -4, 0.0)), (.9, (-1.0 * side, 0, 0.0)), (1, (-0.85 * side, 0, 0.0))]
# Looking a little low lifts the drug clear of the middle, where the titles stand. A phone sees less to the sides.
SHIFT = [(0, -.76), (0, -1.15), (0, -2), (0, -1.6), (0, -.95), (0, -.68)] if wide else [(1.5, -1), (.5, -1.75), (0, -2.7), (0, -1.55), (0, -1.15), (0, -.95)]
LOOK = [(t, (p[0] + x, p[1], p[2] + z)) for (t, p), (x, z) in zip(LOOK, SHIFT)]

def blocks(p, t):
    """Would a drug drifting at p touch the camera, or come between it and the approved drug?"""
    a, b = along(t, CAM), along(t, HERO); u = np.clip((p - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1)
    return np.linalg.norm(a + u * (b - a) - p) < 1.75

axis = lambda: Vector(rng.normal(size=3)).normalized()
drift = []
while len(drift) < 250:
    y = rng.uniform(-52, -5); r = rng.uniform(1.7, 11) ; a = rng.uniform(0, 2 * np.pi)
    p = np.array([np.cos(a) * r * 1.5, y, np.sin(a) * r])
    if np.linalg.norm(p) < 7: continue  # nothing else in the pocket
    if any(blocks(p, t) for t in np.linspace(0, 1, 60)): continue
    if any(np.linalg.norm(p - q["p"]) < 1.7 for q in drift): continue
    ob = place("m", kinds[len(drift) % len(kinds)])
    drift.append({"ob": ob, "p": p, "v": rng.normal(size=3) * 0.2, "q": Quaternion(axis(), rng.uniform(0, 6.28)), "ax": axis(), "w": rng.uniform(-1.6, 1.6)})
speck = mesh("speck", SV * 0.022, SF, [DUST])
dust = [(place("d", speck), np.array([rng.uniform(-12, 12), rng.uniform(-50, 0), rng.uniform(-7, 7)]), rng.normal(size=3) * 0.8, rng.uniform(0.4, 1.5)) for _ in range(900)]
for o_, *_rest, s in dust: o_.scale = (s,) * 3

def light(kind, energy, color, size=1):
    l = bpy.data.lights.new(kind, kind); l.energy = energy; l.color = rgb(color)[:3]
    if kind == "AREA": l.size = size
    if kind == "POINT": l.shadow_soft_size = size
    return place(kind, l)
sun = light("SUN", 5.0, "#ffd9a8"); sun.data.angle = 0.12; sun.rotation_euler = Vector((0.75, 0.5, -0.8)).to_track_quat("-Z", "Y").to_euler()
rim = light("SUN", 2.0, "#7fb8d8"); rim.data.angle = 0.5; rim.rotation_euler = Vector((-0.8, -0.55, 0.35)).to_track_quat("-Z", "Y").to_euler()
ember = light("POINT", 0, "#ff7a2e", 0.5)

cam = place("cam", bpy.data.cameras.new("cam")); S.camera = cam
cam.data.lens = 42 if wide else 40; cam.data.sensor_fit = "HORIZONTAL" if wide else "VERTICAL"; cam.data.sensor_height = 36
cam.data.dof.use_dof = True; cam.data.dof.focus_object = hero; cam.data.dof.aperture_fstop = 0.11; cam.data.clip_end = 200
turn = Quaternion(Vector((0.4, 0.3, 0.85)).normalized(), 2.6)

os.makedirs(out, exist_ok=True)
for f in frames:
    t = f / (N - 1)
    hero.location = along(t, HERO); hero.rotation_mode = "QUATERNION"; hero.rotation_quaternion = turn.slerp(Quaternion(), ease(t / 0.88))
    cam.location = along(t, CAM); cam.rotation_mode = "QUATERNION"
    cam.rotation_quaternion = (Vector(along(t, LOOK)) - cam.location).to_track_quat("-Z", "Y")
    cam.data.dof.aperture_fstop = float(along(t, [(0, .1), (.5, .14), (.8, .22), (1, .3)])[0])
    for d in drift:
        d["ob"].location = d["p"] + d["v"] * (t * 3); d["ob"].rotation_mode = "QUATERNION"
        d["ob"].rotation_quaternion = Quaternion(d["ax"], d["w"] * t * 3) @ d["q"]
    for o_, p, v, _ in dust: o_.location = p + v * t * 2
    ember.location = hero.location + Vector((0.1, -0.9, 0.5)); ember.data.energy = 8 + 34 * ease((t - .6) / .3)
    for mr in PLANE:
        far = (hero.location - cam.location).length + 1.2; mr.inputs[1].default_value, mr.inputs[2].default_value = far, far + 2.5
    S.render.filepath = os.path.join(out, f"{f:04d}.png")
    bpy.ops.render.render(write_still=True)

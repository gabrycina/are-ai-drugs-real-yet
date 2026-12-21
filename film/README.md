# The opening film

One continuous shot: the approved drug drifts among 21 other tracked drugs, then docks into its protein. Every shape comes from a public structure.

| What | Source |
| --- | --- |
| Protein and bound drug | [PDB 8STG](https://www.rcsb.org/structure/8STG), FGFR2 with lirafugratinib (RLY-4008), X-ray, 3.79 Å, chain A |
| Drifting drugs | [PubChem](https://pubchem.ncbi.nlm.nih.gov) 3D conformers, in `sdf/`. Drugs without a published 3D shape are left out |

`render.py` needs Blender 5. `geometry.py` needs `numpy scipy scikit-image`. A full render takes about 20 minutes on an M3 Max.

```sh
curl -O https://files.rcsb.org/download/8STG.pdb
python film/geometry.py 8STG.pdb film/sdf geo.npz
blender -b -P film/render.py -- geo.npz out/wide 1920 1080 36 240
blender -b -P film/render.py -- geo.npz out/tall 780 1560 32 240
blender -b -P film/render.py -- geo.npz out/wide-mask 1280 720 32 240 matte
blender -b -P film/render.py -- geo.npz out/tall-mask 520 1040 32 240 matte
film/encode.sh out public/film
```

Add `0,120,239` as a last argument to render only those frames.

The two mask films mark what floats nearer than the titles, so molecules pass in front of the lettering. The titles themselves are page text in `components/Film.tsx`.

`assets/share.jpg`, the picture shown when the site is shared, is a 1200 by 630 capture of the opening without its header. Take it again if the first scene or title changes.

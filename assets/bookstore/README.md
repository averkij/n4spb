# Podpisniye Izdaniya / New Passage

The owner's full Blender reconstruction from
`D:/git2/agi-fun-tests/107_bookstore_podpisniye/Podpisniye Izdaniya.blend`:
SHA-256 `375d8a14dce953a0e693e8e2c4a85b900b2276c072e8f6c721c6553c5fe9dc76`.
Includes the entire facade, roof, rear elevation, fiction hall, grand stair,
upper book halls, checkout, terraces and café. Studio cameras, lighting,
the source road and the photographic street backdrop are excluded: the game
supplies those surroundings and its time-of-day lighting.

Reproduce in PowerShell, from the repository root:

```powershell
& F:/Blender_5.2/blender.exe -b 'D:/git2/agi-fun-tests/107_bookstore_podpisniye/Podpisniye Izdaniya.blend' --python-exit-code 1 --python tools/export-podpisnye.py
npx --yes @gltf-transform/cli@4.5.1 weld assets/bookstore/podpisnye.glb "$env:TEMP/podpisnye-weld.glb"
npx --yes @gltf-transform/cli@4.5.1 quantize "$env:TEMP/podpisnye-weld.glb" "$env:TEMP/podpisnye-final.glb" --quantize-position 16 --quantize-normal 10 --quantize-color 8
node tools/pack-bookstore.mjs "$env:TEMP/podpisnye-final.glb"
node tools/bookstore-test.mjs
```

Only `podpisnye.glb.gz` ships. Gzip is lossless; the packer verifies a full
round trip. It also removes triangles collapsed by quantization and repairs
unused zero normals; the resulting GLB passes validation without errors or
warnings. The GLB uses standard KHR_mesh_quantization, with no external
textures, decoder downloads, lights or animation. The runtime reads it using
the existing baked stream decompressor and Three.js GLTFLoader.

Export adjustments: simplify text curve resolution and tiny bevels; omit
subpixel spine printing; retain book bodies, fixture colours and architectural
details. The low fiction-stair header moves 45 cm toward its approach to clear
the game's 1.7 m player. The source file is never saved or modified.

The complete 124 m source building is fitted to the mapped New Passage shell,
with a 1.3 m inset at each end, a 0.5 m facade setback to clear the service-road
edge, and an 11.7 m depth. This adapts the source's
estimated building depth to the existing OSM footprint without overlapping its
neighbours. Floor heights retain the source metres. Both area module entries
use the same asset, frame, indoor zone and collision data.

Geometry is split into 12 m cells and submitted through `ctx.addStatic`.
Stock uses a 65 m authored range, interior fittings 110 m and the shell 1200 m.
No additional per-frame updates or light sources are added. Structural solids
and shelf/table footprints come from evaluated Blender geometry. Open risers
have thin continuous support ramps with overlapping landing edges. Display
windows remain solid; entry uses the model's side door inside the recess.

The asset has 1,745,354 triangles, 104,268,072 decoded bytes and 25,228,435
transport bytes. Final integrated measurements and limitations are recorded
in `docs/PERFORMANCE.md`. Any asset or collision change requires regenerating
the affected area bakes, including navigation and the roof capture.

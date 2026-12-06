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
details. The public shop, its stairs, fittings and floor heights are enlarged
30%. This clears the original fiction-stair header without relocating it.
The source file is never saved or modified.

Fixture corrections (17.11.3): move the round ground-floor till 0.20 source
metres left and 0.30 towards the street, reducing its footprint by 10%.
Shorten the two longer fiction rows by 15% and move their centres 0.40 m
back, opening the front cross aisle. Parented stock follows the furniture.
The lift's centenary poster and its `100` lettering are omitted.

Cashier collision follows the actual curved / U-shaped body faces, keeping
staff openings clear. The lift enclosure is solid. Handrails produce short
guard segments down to baluster height, including the grand stair, cafe,
catwalks and spiral. The spiral has continuous annular support matching its
footprint, a solid centre mast and a walkable upper gallery connection.
The checkout gallery's glass screen and its two end guards also block falls.
Its ascent and descent, the till cross aisle and fixture blocking are checked
by both `bookstore-test.mjs` and the full-scene browser test.

The complete 124 m source building is fitted to the mapped New Passage shell,
with a 1.3 m inset at each end, closed by solid masonry returns. The facade
setback is 1 m. The public frontage grows 30%; the unused facade continuation
absorbs that length so neighbouring addresses stay fixed. The previous depth
compression is removed: depth is now 18.135 m and floor heights are
0.2756 / 5.4301 / 9.0714 m. Both area module entries use the same asset,
frame, indoor zone and collision data.

Recess courses have recessed masonry cores, the archivolts have thickness and
closed springing returns, and the roof is notched behind the two arches.
Entrance walls and closed historic door leaves are collidable. Stone stair
flights meet their side walls. Floor inlays and the upper hall threshold have
separate elevations to prevent depth fighting after quantization.

The southern carriage passage has open front infill and a rear masonry mouth.
Its courtyard service-way endpoint is moved beyond the enlarged rear facade;
the matching covered way is extended to it. Both way records are kept in sync
in the strip, North, Palace, Vladimirsky and Admiralty data copies. The
bookstore test checks the complete passage with a walking capsule and a
1.8 m wide car clearance envelope in both directions.

Geometry is split into 12 m cells and submitted through `ctx.addStatic`.
Stock uses a 65 m authored range, interior fittings 110 m and the shell 1200 m.
No additional per-frame updates or light sources are added. Structural solids
and shelf/table footprints come from evaluated Blender geometry. Open risers
have thin continuous support ramps with overlapping landing edges. Display
windows remain solid; entry uses the model's side door inside the recess.

The asset has 1,786,328 triangles, 107,595,388 decoded bytes and 26,130,632
transport bytes. Integrated measurements and remaining limitations are recorded
in `docs/PERFORMANCE.md`. Any asset or collision change requires regenerating
the affected area bakes, including navigation and the roof capture.

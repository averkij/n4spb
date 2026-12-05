"""Run with Blender -b <source.blend> --python tools/export-podpisnye.py.
Exports the authored scene, without studio scenery, to material-batched GLB.
The source .blend is read-only. Units are metres; Blender XYZ -> glTF XZ-Y.
"""
import bpy, math, json, struct
from pathlib import Path
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/bookstore'
OUT.mkdir(parents=True, exist_ok=True)
scene = bpy.data.scenes[0]
bpy.context.window.scene = scene
deps = bpy.context.evaluated_depsgraph_get()
buckets, boxes, tops, walls = {}, [], [], []
stats = {'objects': 0, 'triangles': 0}
furniture = {o.parent for o in scene.objects if o.parent and any(s in o.name.lower() for s in ['movable books','display copies'])}
exterior = set()
for c in bpy.data.collections:
    if any(s in c.name for s in ['Liteyny Prospect façade','Rear and party walls','Roof and ceiling structure','Foundations and floor structure']):
        exterior.update(c.all_objects)

# Set evaluation options once; changing the dependency graph per mesh rebuilds
# thousands of unrelated meshes in this linked-scene source.
for obj in list(scene.objects):
    # Move the low entrance header toward the approach, so the 1.7 m game
    # capsule clears it before rising onto the fiction terrace's first tread.
    if obj.name in {'Green stair opening timber lintel','Straight ground-floor café gallery • front fascia at stair'}:
        obj.location.y -= .45
    for mod in obj.modifiers:
        if mod.type in {'BEVEL', 'WEIGHTED_NORMAL'}:
            mod.show_viewport = False
        if mod.type == 'REMESH':
            mod.octree_depth = min(mod.octree_depth,6)
            mod.voxel_size = max(mod.voxel_size,.025)
    if obj.type in {'CURVE','FONT'}:
        obj.data.resolution_u = 3
        obj.data.bevel_resolution = 0
        if obj.type == 'FONT':
            obj.data.bevel_depth = 0
deps.update()

for obj in list(scene.objects):
    if obj.type not in {'MESH', 'CURVE', 'FONT'}:
        continue
    collections = ' '.join(c.name for c in obj.users_collection)
    if any(s in collections for s in ['Pavement and setting', 'Cameras and daylight', 'Street backdrop', 'courtyard foliage']):
        continue
    name = obj.name.lower()
    # Tiny bevels do not survive gameplay resolution; curves retain silhouettes.
    # Stock retains every coloured spine but drops paper-edge microgeometry.
    stock = any(s in name for s in ['movable books', 'display copies', 'sale books'])
    ev = obj.evaluated_get(deps)
    mesh = ev.to_mesh()
    if not mesh:
        continue
    matrix = obj.matrix_world
    verts = [matrix @ v.co for v in mesh.vertices]
    if not verts:
        ev.to_mesh_clear(); continue
    lo = [min(v[i] for v in verts) for i in range(3)]
    hi = [max(v[i] for v in verts) for i in range(3)]
    # Keep authored structural solids and furniture, never loose stock/lettering.
    walk = any(s in name for s in ['floor', 'foundation', 'landing', 'crossover', 'deck', 'tread', 'stone flight', 'walking surface', 'seating beside stairwell', 'main seating', 'front fascia at stair']) and not any(s in name for s in ['door','sconce','book','skirting','notice','rail','cleat','binder','upright','backplate','frame','sign'])
    solid = any(s in name for s in ['wall', 'partition', 'pier', 'jamb', 'lintel', 'reveal', 'lining', 'envelope', 'door head', 'foundation', 'floor', 'slab', 'landing'])
    walk = walk or name == 'grand staircase • dark notice landing'
    if obj.type == 'MESH' and ((len(obj.data.vertices) == 8 and (solid or walk)) or obj in furniture):
        # Derive bounds from evaluated vertices: cached Blender bound_box can
        # retain the pre-parenting extents of the hand-built steel fixtures.
        angle=matrix.to_euler().z
        c,s=math.cos(angle),math.sin(angle)
        us=[p.x*c+p.y*s for p in verts]
        vs=[-p.x*s+p.y*c for p in verts]
        u,v=(min(us)+max(us))/2,(min(vs)+max(vs))/2
        boxes.append([obj.name, round(u*c-v*s,5), round(u*s+v*c,5), round(max(us)-min(us),5),round(max(vs)-min(vs),5), round(angle,6), round(lo[2],5), round(hi[2],5), walk])
    mesh.calc_loop_triangles()
    # Compound facade meshes contain real openings. Use their vertical faces,
    # never their aggregate bounding box (which would seal the entrance).
    if solid and obj.type == 'MESH' and len(obj.data.vertices) != 8 and not stock:
        for poly in mesh.polygons:
            ps = [verts[i] for i in poly.vertices]
            n = (ps[1]-ps[0]).cross(ps[2]-ps[0]).normalized()
            if abs(n.z) > .01: continue
            low, high = min(p.z for p in ps), max(p.z for p in ps)
            pair = max(((a,b) for a in ps for b in ps),key=lambda ab:(ab[0].x-ab[1].x)**2+(ab[0].y-ab[1].y)**2)
            a,b = pair
            if high-low > .5 and math.hypot(a.x-b.x,a.y-b.y) > .25:
                walls.append([*[round(v,5) for v in (a.x,a.y,b.x,b.y,low,high)]])
    nm = matrix.to_3x3().inverted().transposed()
    for tri in mesh.loop_triangles:
        pts = [verts[i] for i in tri.vertices]
        normal = (pts[1]-pts[0]).cross(pts[2]-pts[0]).normalized()
        if normal.length_squared < .5:
            continue
        if walk and obj.type == 'MESH' and abs(normal.z) > .95 and len(obj.data.vertices) != 8 and any(s in name for s in ['flight','tread','landing','deck','walking surface']):
            tops.append([[round(v,5) for v in p] for p in pts])
        mat = mesh.materials[tri.material_index] if mesh.materials else None
        if stock and mat and 'print' in mat.name.lower():
            continue
        if stock and (pts[1]-pts[0]).cross(pts[2]-pts[0]).length < .0002:
            continue
        color = list(mat.diffuse_color[:3]) if mat else [.5,.5,.5]
        glass = mat and any(s in mat.name.lower() for s in ['glass', 'glazing']) and 'lead' not in mat.name.lower()
        glow = mat and any(s in mat.name.lower() for s in ['glow','luminous','warm light'])
        # Opaque vertex colours batch the hundreds of source material variations.
        kind = 'glass' if glass else 'glow' if glow else 'stock' if stock else 'shell' if obj in exterior else 'interior'
        cell = (int(sum(p.x for p in pts)/3//12), int(sum(p.y for p in pts)/3//12))
        key = (kind,*cell)
        buf = buckets.setdefault(key, {'p': [], 'n': [], 'c': []})
        for p in pts:
            buf['p'].extend(round(v,5) for v in (p.x,p.z,-p.y))
            buf['n'].extend(round(v,5) for v in (normal.x,normal.z,-normal.y))
            buf['c'].extend(color)
    stats['objects'] += 1
    if len(mesh.loop_triangles)>50000:
        print('HEAVY',obj.name,len(mesh.loop_triangles),flush=True)
    ev.to_mesh_clear()

blob = bytearray()
doc = {'asset':{'version':'2.0','generator':'n4spb Podpisniye exporter'},'scene':0,'scenes':[{'nodes':[]}], 'nodes':[], 'meshes':[], 'buffers':[{}], 'bufferViews':[], 'accessors':[], 'materials':[{'name':k,'pbrMetallicRoughness':{'baseColorFactor':[1,1,1,.20 if k=='glass' else 1],'metallicFactor':0,'roughnessFactor':.8}, **({'alphaMode':'BLEND','doubleSided':True} if k=='glass' else {})} for k in ['shell','interior','stock','glass','glow']]}
def attribute(values):
    offset = len(blob)
    blob.extend(struct.pack('<%sf'%len(values),*values))
    view = len(doc['bufferViews'])
    doc['bufferViews'].append({'buffer':0,'byteOffset':offset,'byteLength':len(blob)-offset,'target':34962})
    idx = len(doc['accessors'])
    doc['accessors'].append({'bufferView':view,'componentType':5126,'count':len(values)//3,'type':'VEC3','min':[min(values[i::3]) for i in range(3)],'max':[max(values[i::3]) for i in range(3)]})
    return idx
for key, data in buckets.items():
    kind = key[0]
    attrs = {k:attribute(data[v]) for k,v in [('POSITION','p'),('NORMAL','n'),('COLOR_0','c')]}
    i = len(doc['meshes'])
    doc['meshes'].append({'primitives':[{'attributes':attrs,'material':['shell','interior','stock','glass','glow'].index(kind)}]})
    doc['nodes'].append({'name':'_'.join(map(str,key)), 'mesh':i})
    doc['scenes'][0]['nodes'].append(i)
    stats['triangles'] += len(data['p'])//9
doc['buffers'][0]['byteLength'] = len(blob)
js = json.dumps(doc,separators=(',',':')).encode()
js += b' '*((-len(js))%4)
glb = struct.pack('<III',0x46546c67,2,28+len(js)+len(blob))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(blob),0x004e4942)+blob
(OUT/'podpisnye.glb').write_bytes(glb)
(ROOT/'src/world/landmarksNorth/bookstore-collision.js').write_text('// Generated from the authored Blender structure by tools/export-podpisnye.py.\nexport const BOXES = '+json.dumps(boxes,ensure_ascii=False,separators=(',',':'))+';\nexport const TOPS = '+json.dumps(tops,separators=(',',':'))+';\nexport const WALLS = '+json.dumps(walls,separators=(',',':'))+';\n',encoding='utf-8')
print('EXPORTED',stats,'boxes',len(boxes),'tops',len(tops),'bytes',len(glb))

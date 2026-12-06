"""Run with Blender -b <source.blend> --python tools/export-podpisnye.py.
Exports the authored scene, without studio scenery, to material-batched GLB.
The source .blend is read-only. Units are metres; Blender XYZ -> glTF XZ-Y.
"""
import bpy, bmesh, math, json, struct
from pathlib import Path
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/bookstore'
OUT.mkdir(parents=True, exist_ok=True)
scene = bpy.data.scenes[0]
bpy.context.window.scene = scene

# Keep the street-end cross aisle open around the round till. Transform whole
# assemblies, including their parented stock, so rendering and collision agree.
for obj in list(scene.objects):
    name=obj.name.lower()
    if name.startswith('centenary poster'):
        bpy.data.objects.remove(obj,do_unlink=True)
    elif name == 'round olive book and till island':
        obj.location.x-=.20;obj.location.y-=.30
        obj.scale.x*=.9;obj.scale.y*=.9
    elif name.startswith('round till ribbon chandelier') and not obj.parent:
        obj.location.x-=.20;obj.location.y-=.30
    elif name in ['fiction double-sided row 2','fiction double-sided row 3']:
        # Shorten the street end, retaining the rear cross aisle and shelf stock.
        obj.scale.x*=.85
        obj.location.y+=.40
bpy.context.view_layer.update()

# Game circulation uses a 30% larger public shop. Keep the 124 m street frontage:
# only the unoccupied continuation beyond the shop absorbs the length difference.
SCALE, PUBLIC_END, WIDTH = 1.3, 37.15, 124.0
def game_point(p):
    x = p.x*SCALE if p.x <= PUBLIC_END else PUBLIC_END*SCALE + (p.x-PUBLIC_END)*(WIDTH-PUBLIC_END*SCALE)/(WIDTH-PUBLIC_END)
    return Vector((x,p.y*SCALE,p.z*SCALE))

def backing_box(name, bounds, material, collection):
    x0,x1,y0,y1,z0,z1=bounds
    verts=[(x,y,z) for z in (z0,z1) for y in (y0,y1) for x in (x0,x1)]
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)])
    obj=bpy.data.objects.new(name,data);collection.objects.link(obj);data.materials.append(material)
    return obj

for obj in list(scene.objects):
    if obj.type != 'MESH': continue
    name=obj.name.lower()
    if name.startswith('hall 1 side entrance') and 'flush threshold' in name:
        # This sill and the oak boards were exactly coplanar at 4.178 m.
        obj.location.z-=.016
    if name=='standing seam roof deck':
        material=obj.data.materials[0];coll=obj.users_collection[0]
        backing_box('Roof deck behind portal arches',[.12,123.88,.86,13.85,9.6,9.77],material,coll)
        for a,b in [(.12,9.55),(14.35,109.65),(114.45,123.88)]:
            backing_box('Roof front deck between portal arches',[a,b,.15,.86,9.6,9.77],material,coll)
        for a,b in [(9.55,14.35),(109.65,114.45)]:
            backing_box('Portal roof upstand wall',[a,b,.86,.90,9.6,10.15],material,coll)
        bpy.data.objects.remove(obj,do_unlink=True)
        continue
    if name.startswith('folded zinc seam'):
        x=sum((obj.matrix_world@v.co).x for v in obj.data.vertices)/len(obj.data.vertices)
        if 9.55<x<14.35 or 109.65<x<114.45:
            inv=obj.matrix_world.inverted()
            for v in obj.data.vertices:
                p=obj.matrix_world@v.co
                if p.y<.86:p.y=.86;v.co=inv@p
    # Courses remain visibly jointed, with a continuous masonry core behind
    # them. The core follows every authored box, including the side-door void.
    if name.startswith('coursed smooth facing inside the portal recess'):
        for i in range(0,len(obj.data.vertices),8):
            ps=[obj.matrix_world@v.co for v in obj.data.vertices[i:i+8]]
            lo=[min(p[k] for p in ps) for k in range(3)];hi=[max(p[k] for p in ps) for k in range(3)]
            axis=min((0,1),key=lambda k:hi[k]-lo[k])
            for k in range(3):
                inset=.028 if k==axis else -.010
                lo[k]+=inset;hi[k]-=inset
            backing_box('Portal masonry core wall', [lo[0],hi[0],lo[1],hi[1],lo[2],hi[2]],obj.data.materials[0],obj.users_collection[0])
    if name.startswith('concentric recessed stone archivolts'):
        # Source ring normals point into the masonry. Face the street and add
        # thickness behind that face, so carved coffers are not buried.
        bm=bmesh.new();bm.from_mesh(obj.data);bm.normal_update()
        if sum(f.normal.y for f in bm.faces)>0:bmesh.ops.reverse_faces(bm,faces=list(bm.faces))
        bm.to_mesh(obj.data);bm.free()
        mod=obj.modifiers.new('Closed stone vault thickness','SOLIDIFY');mod.thickness=.045;mod.offset=-1
        # Close the springing returns between the receding arch and the jamb.
        # The source has an open edge here, exposing the red stair hall.
        ps=[obj.matrix_world@v.co for v in obj.data.vertices]
        cx=(min(p.x for p in ps)+max(p.x for p in ps))/2
        courses=[(2.25,-.051),(2.20,.12),(1.97,.53),(1.91,.57),(1.69,.63),(1.64,.662),(1.29,.70),(1.23,.735),(1.10,.785),(1.10,.96),(2.52,.96),(2.52,-.051)]
        for side in (-1,1):
            outline=[(cx+side*x,y) for x,y in courses]
            n=len(outline)
            data=bpy.data.meshes.new('Arch springing return')
            data.from_pydata([(x,y,z) for z in (7.10,7.145) for x,y in outline],[],[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)])
            core=bpy.data.objects.new('Arch springing return',data);obj.users_collection[0].objects.link(core);data.materials.append(obj.data.materials[0])
            bm=bmesh.new();bm.from_mesh(data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(data);bm.free()
        if cx<20:
            backing_box('Entrance upper recess masonry wall',[cx+1.216,cx+2.24,.845,.96,2.60,4.13],obj.data.materials[0],obj.users_collection[0])
    # Close the authored 27–32 cm lateral gaps beside the stone flights.
    if name.startswith('grand staircase') and 'stone flight' in name:
        for v in obj.data.vertices:
            if ('first' in name or 'third' in name) and v.co.x>14.1:v.co.x=14.465
            if 'second' in name and v.co.x<9.9:v.co.x=9.545
    # Thin floor inlays must survive quantization and the city's depth buffer.
    if any(s in name for s in ['cream rings and blue diamonds','black unglazed tiles and dashed cream inset']):
        obj.location.z+=.012
    # Blender renders back faces by default; WebGL does not. Repair closed
    # structural components, without changing deliberately open window panes.
    if any(s in name for s in ['wall','facing','arch','pier','flight','floor','slab','foundation']):
        bm=bmesh.new();bm.from_mesh(obj.data)
        if bm.edges and all(e.is_manifold for e in bm.edges):
            bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(obj.data)
        bm.free()
# Preserve the mapped southern carriage route through the enlarged shell.
# Open the source's closed grille/window infill and give it a real rear mouth.
for obj in list(scene.objects):
    if obj.type != 'MESH': continue
    name=obj.name.lower()
    ps=[obj.matrix_world@v.co for v in obj.data.vertices]
    if not ps:continue
    lo=[min(p[k] for p in ps) for k in range(3)];hi=[max(p[k] for p in ps) for k in range(3)]
    if lo[0]>=-.1 and hi[0]<=2.25 and hi[1]<.6 and lo[2]<3.78 and hi[2]>.2:
        # Connected mesh parts are separate panes, bars and frame members.
        bm=bmesh.new();bm.from_mesh(obj.data);unseen=set(bm.verts)
        while unseen:
            todo=[unseen.pop()];part=set(todo)
            while todo:
                for e in todo.pop().link_edges:
                    for v in e.verts:
                        if v in unseen:unseen.remove(v);part.add(v);todo.append(v)
            if max((obj.matrix_world@v.co).z for v in part)<3.83:
                bmesh.ops.delete(bm,geom=list(part),context='VERTS')
        bm.to_mesh(obj.data);bm.free()
    if name.startswith('courtyard') and len(ps)==8 and lo[0]<2.2 and hi[0]>.28 and lo[2]<3.7 and hi[1]>13.6:
        x0,x1,y0,y1,z0,z1=lo[0],hi[0],lo[1],hi[1],lo[2],hi[2]
        for a,b,c,d in [(x0,min(.28,x1),z0,z1),(max(2.2,x0),x1,z0,z1),(max(x0,.28),min(x1,2.2),z0,min(.174,z1)),(max(x0,.28),min(x1,2.2),max(3.7,z0),z1)]:
            if b>a and d>c:backing_box('Carriage passage rear masonry wall',[a,b,y0,y1,c,d],obj.data.materials[0],obj.users_collection[0])
        bpy.data.objects.remove(obj,do_unlink=True)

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
    verts = [game_point(matrix @ v.co) for v in mesh.vertices]
    if not verts:
        ev.to_mesh_clear(); continue
    lo = [min(v[i] for v in verts) for i in range(3)]
    hi = [max(v[i] for v in verts) for i in range(3)]
    # Keep authored structural solids and furniture, never loose stock/lettering.
    walk = any(s in name for s in ['floor', 'foundation', 'landing', 'crossover', 'deck', 'tread', 'stone flight', 'walking surface', 'seating beside stairwell', 'main seating', 'front fascia at stair']) and not any(s in name for s in ['door','sconce','book','skirting','notice','rail','cleat','binder','upright','backplate','frame','sign'])
    solid = any(s in name for s in ['wall', 'partition', 'pier', 'jamb', 'lintel', 'reveal', 'lining', 'envelope', 'door head', 'foundation', 'floor', 'slab', 'landing','coursed smooth facing','marble surround','closed original timber leaves','red lift enclosure'])
    counter = ('checkout' in name and ('tiled body' in name or name.endswith('core'))) or name == 'round olive book and till island'
    solid = solid or counter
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
            if high-low > .5 and math.hypot(a.x-b.x,a.y-b.y) > (.025 if counter else .25):
                walls.append([*[round(v,5) for v in (a.x,a.y,b.x,b.y,low,high)]])
    # Guard collision follows the authored handrail, extended down to its
    # balusters. Short segments preserve headroom below sloping stair guards.
    rail = 'handrail' in name or (name.startswith('staff gallery transition') and 'rail' in name and hi[2]/SCALE>7.5)
    if rail:
        paths=[]
        if obj.type=='CURVE':
            paths=[[matrix@p.co.xyz for p in spline.points] for spline in obj.data.splines]
        elif obj.type=='MESH':
            raw=[matrix@v.co for v in obj.data.vertices]
            # Straight tube/steel members: average each end cap along the
            # longest horizontal world axis, independent of local rotation.
            axis=max((0,1),key=lambda k:max(p[k] for p in raw)-min(p[k] for p in raw))
            low=min(p[axis] for p in raw);high=max(p[axis] for p in raw)
            ends=[[p for p in raw if abs(p[axis]-bound)<.025]for bound in (low,high)]
            if all(ends):paths=[[sum(end,Vector())/len(end)for end in ends]]
        for path in paths:
            for a,b in zip(path,path[1:]):
                count=max(1,math.ceil((b-a).length/.22))
                for i in range(count):
                    p,q=game_point(a.lerp(b,i/count)),game_point(a.lerp(b,(i+1)/count))
                    if math.hypot(p.x-q.x,p.y-q.y)<.001:continue
                    walls.append([*[round(v,5)for v in (p.x,p.y,q.x,q.y,min(p.z,q.z)-.94*SCALE,max(p.z,q.z)+.025*SCALE)]])
    nm = matrix.to_3x3().inverted().transposed()
    for tri in mesh.loop_triangles:
        pts = [verts[i] for i in tri.vertices]
        normal = (pts[1]-pts[0]).cross(pts[2]-pts[0]).normalized()
        if normal.length_squared < .5:
            continue
        if walk and obj.type == 'MESH' and abs(normal.z) > .95 and len(obj.data.vertices) != 8 and 'curved steel tread' not in name and any(s in name for s in ['flight','tread','landing','deck','walking surface']):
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

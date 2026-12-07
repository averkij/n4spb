"""Read-only export of 107_bookstore_central/Dom Knigi - Singer House.blend.

Metres, Blender XYZ -> glTF XZ-Y. Spatial/material batches keep stock local.
No studio backdrop, lights or camera rigs. Packed artwork and authored floors
survive the conversion; collisions follow actual solids, never room AABBs.
"""
import bpy, bmesh, json, math, struct, zlib, sys
from pathlib import Path
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/bookstore'
OUT.mkdir(parents=True, exist_ok=True)
scene = next(s for s in bpy.data.scenes if s.name.startswith('Дом книги'))
collision_only='--collision-only' in sys.argv
bpy.context.window.scene = scene
plan = json.loads((Path(bpy.data.filepath).parent/'plan.json').read_text(encoding='utf8'))
excluded = set(bpy.data.collections['04 • Набережная и Невский'].all_objects)
exterior = set(bpy.data.collections['03 • Фасады и кровля'].all_objects)
objects = [o for o in scene.objects if o not in excluded and o.type in {'MESH','CURVE','FONT'}]
# Open the gallery exit at the head of the east stair. The pier and its marble
# dado are separate source objects, so omit all three from render and collision.
objects = [o for o in objects if o.name.split(' / ', 1)[0] != 'rear-stair-mid']
for o in objects:
    for mod in o.modifiers:
        if mod.type in {'BEVEL','WEIGHTED_NORMAL'}: mod.show_viewport=False
    if o.type in {'CURVE','FONT'}:
        o.data.resolution_u=3; o.data.bevel_resolution=0
        if o.type=='FONT': o.data.bevel_depth=0
    if o.type=='MESH':
        # Blender renders back faces. Repair closed primitives for WebGL.
        bm=bmesh.new();bm.from_mesh(o.data)
        if bm.edges and all(e.is_manifold for e in bm.edges):
            bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(o.data)
        bm.free()
deps=bpy.context.evaluated_depsgraph_get();deps.update()

def rounded(values): return [round(v,5) for v in values]
def png(width,height,rows):
    def chunk(tag,data): return struct.pack('>I',len(data))+tag+data+struct.pack('>I',zlib.crc32(tag+data)&0xffffffff)
    return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',width,height,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(rows,9))+chunk(b'IEND',b'')
def srgb(v): return round(255*(12.92*v if v<=.0031308 else 1.055*v**(1/2.4)-.055))

textures={}
tile_specs={
    'Historic carpet':(.178,[(.30,.096,.052),(.04,.053,.056),(.79,.71,.56)],True),
    'Window apron':(.208,[(.55,.50,.40),(.035,.043,.039),(.55,.50,.40)],False),
    'Bay apron':(.183,[(.67,.43,.30),(.21,.081,.055),(.52,.41,.30)],False),
    'Basement • pale':(.206,[(.65,.626,.55),(.60,.579,.515),(.037,.042,.044)],True),
}
for name,(size,colors,octagons) in tile_specs.items():
    rows=bytearray();n=256
    for j in range(n):
        rows.append(0)
        for i in range(n):
            x,y=i*2/n,j*2/n;u,v=abs(x%1-.5),abs(y%1-.5)
            c=colors[(int(x)+int(y))%2]
            if octagons and u+v>.807:c=colors[2]
            elif max(u,v)>.475 or (octagons and u+v>.77):c=(.31,.24,.20)
            rows.extend(srgb(t) for t in c)
    textures[name]=(png(n,n,rows),size*2)
# The source packs the original jacket atlas and floral upholstery. Preserve
# those images, but replace the photographic window backdrop with real glass.
images={}
for m in bpy.data.materials:
    if not m.use_nodes:continue
    if 'Original book jackets' not in m.name and 'floral tapestry' not in m.name:continue
    img=next((n.image for n in m.node_tree.nodes if n.type=='TEX_IMAGE' and n.image),None)
    if img and img.packed_file:
        images[m.name]=bytes(img.packed_file.data)

buckets={};boxes=[];tops=[];walls=[]
def box(name,verts,angle=0,walk=False):
    c,s=math.cos(angle),math.sin(angle)
    us=[p.x*c+p.y*s for p in verts];vs=[-p.x*s+p.y*c for p in verts]
    u,v=(min(us)+max(us))/2,(min(vs)+max(vs))/2
    boxes.append([name,*rounded((u*c-v*s,u*s+v*c,max(us)-min(us),max(vs)-min(vs),angle,min(p.z for p in verts),max(p.z for p in verts))),walk])

# A cabinet's open shelves are one solid body; table/chair assemblies below are
# handled individually so gaps between café chairs remain usable.
fixture_roots={f['id'] for floor in plan['floors'].values() for f in floor['fixtures'] if f['kind'] in {'gondola','wall_shelf','wall_rack','faceout_rack','dark_gondola','low_case','window_case','sofa','play_carriage','service_desk'}}
fixture_bounds={}
stats={'objects':0,'triangles':0}
for obj in objects:
    name=obj.name.lower();cols=' '.join(c.name for c in obj.users_collection)
    ev=obj.evaluated_get(deps);mesh=ev.to_mesh()
    if not mesh:continue
    matx=obj.matrix_world;verts=[matx@v.co for v in mesh.vertices]
    if not verts:ev.to_mesh_clear();continue
    lo=[min(p[k] for p in verts)for k in range(3)];hi=[max(p[k] for p in verts)for k in range(3)]
    stock='books and paper goods' in name
    root=obj.parent
    while root and root.parent:root=root.parent
    if root and root.name in fixture_roots:
        fixture_bounds.setdefault(root,[]).extend(verts)
    shell='Стены, пол и колонны' in cols
    floor=name.startswith('finished floor')
    tread=' · tread ' in name
    landing=('landing' in name and any(w in name for w in ['stone','square turn','half landing','red tile','lower landing','flat intermediate'])) or ('threshold' in name and 'lintel' not in name)
    # Stairs use the exact horizontal treads, with thin bottoms that retain
    # clearance over the basement flight in the same eastern stair core.
    walk=floor or tread or landing or 'stage deck' in name or 'stage riser' in name
    solid=shell and not floor
    # Straight street bays share one closed glazed boundary in the runtime.
    # Only the open rounded entrance needs its exact individual masonry faces.
    solid=solid or (obj in exterior and 'Rounded corner and bookstore entrance' in cols and lo[2]<3 and 'smalt' not in name)
    solid=solid or any(w in name for w in ['cheek','shaft wall','lift /','vestibule / curved sidelight','vestibule / sliding glass','vestibule / bronze jamb','security gate upright'])
    solid=solid or ('RENÉ / plaster' in cols and any(w in name for w in ['wall','partition']))
    solid=solid or ('Stairs · public and service' in cols and any(w in name for w in ['enclosure',' wall','cheek']))
    solid=solid or ('Historic Otis lift fronts' in cols and any(w in name for w in ['shaft','door','back panel']))
    # Solid furniture surfaces, including curved checkout fronts and every seat.
    furniture=bool(root) and not stock and any(w in name for w in ['counter body','counter core','oak counter','countertop','worktop','tabletop','table top','table slab','seat cushion','upholstered seat','seat pad','solid seat','seat board','banquette','carcass','cabinet body','plinth','pedestal'])
    furniture=furniture or bool(root) and any(w in name for w in ['vertical oak veneer','counter lip','chair seat','round stool seat','round oak café table','dark walnut contact bar','raised walnut front'])
    if furniture:solid=True
    mesh.calc_loop_triangles()
    simple=obj.type=='MESH' and len(mesh.vertices)==8
    if (simple and (solid or walk) or furniture) and not (root and root.name in fixture_roots):
        box(obj.name,verts,matx.to_euler().z,walk)
    elif solid and not(root and root.name in fixture_roots):
        for poly in mesh.polygons:
            ps=[verts[i]for i in poly.vertices]
            if len(ps)<3:continue
            normal=(ps[1]-ps[0]).cross(ps[2]-ps[0]).normalized()
            if abs(normal.z)>.02:continue
            bottom,top=min(p.z for p in ps),max(p.z for p in ps)
            a,b=max(((a,b)for a in ps for b in ps),key=lambda ab:(ab[0].x-ab[1].x)**2+(ab[0].y-ab[1].y)**2)
            if top-bottom>.08 and math.hypot(a.x-b.x,a.y-b.y)>.04:
                # A thin wall follows each vertical structural face.
                walls.append([obj.name,*rounded((a.x,a.y,b.x,b.y,bottom,top))])
    # Continuous guard plane follows the oak grip and its balusters, not every
    # decorative curl. Sloping guard segments preserve passage underneath.
    rail=obj.type=='CURVE' and ('oak grip' in name or ('court rail / continuous' in name and hi[2]>6.2))
    if rail:
        for spline in obj.data.splines:
            path=[matx@p.co.xyz for p in spline.points]
            for a,b in zip(path,path[1:]):
                n=max(1,math.ceil((b-a).length/.2))
                for i in range(n):
                    p,q=a.lerp(b,i/n),a.lerp(b,(i+1)/n)
                    if math.hypot(p.x-q.x,p.y-q.y)>.001:
                        walls.append([obj.name,*rounded((p.x,p.y,q.x,q.y,min(p.z,q.z)-1.0,max(p.z,q.z)+.035))])
    if collision_only:
        if walk and not simple:
            for tri in mesh.loop_triangles:
                ps=[verts[i]for i in tri.vertices];normal=(ps[1]-ps[0]).cross(ps[2]-ps[0]).normalized()
                if normal.z>.95:tops.append([obj.name,[rounded(p)for p in ps],.24 if floor else .08])
        ev.to_mesh_clear();continue
    nm=matx.to_3x3().inverted().transposed()
    for tri in mesh.loop_triangles:
        ps=[verts[i]for i in tri.vertices];normal=(ps[1]-ps[0]).cross(ps[2]-ps[0]).normalized()
        if normal.length_squared<.5:continue
        if walk and not simple and normal.z>.95:
            tops.append([obj.name,[rounded(p)for p in ps],.24 if floor else .08])
        mat=mesh.materials[tri.material_index] if mesh.materials else None
        mn=mat.name if mat else '';color=list(mat.diffuse_color[:3])if mat else [.5]*3
        shader=next((n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)if mat and mat.use_nodes else None
        alpha=shader.inputs['Alpha'].default_value if shader else 1
        glass=alpha<.95 or 'arched glass looking across Nevsky' in mn
        glow=shader and shader.inputs['Emission Strength'].default_value>.1
        kind='glass' if glass else 'glow' if glow else 'stock' if stock else 'shell' if obj in exterior else 'interior'
        if max(p.z for p in ps)<-.28:kind='under-'+kind
        tex=next((k for k in textures if mn.startswith(k)),None)
        if mn in images:tex=mn
        if tex:color=[1,1,1]
        # Thin material layers retain separation after integer quantization.
        lift=.012 if any(w in name for w in ['checkerboard','keyline','tile landing']) else 0
        key=(kind,int(sum(p.x for p in ps)/3//10),int(sum(p.y for p in ps)/3//10),tex)
        buf=buckets.setdefault(key,{'p':[],'n':[],'c':[],'uv':[]})
        for idx,(p,loop) in enumerate(zip(ps,tri.loops)):
            buf['p'].extend(rounded((p.x,p.z+lift,-p.y)))
            n=nm@mesh.corner_normals[loop].vector if mesh.polygons[tri.polygon_index].use_smooth else normal
            n.normalize();buf['n'].extend(rounded((n.x,n.z,-n.y)));buf['c'].extend(color)
            if tex in textures:uv=(p.x/textures[tex][1],-p.y/textures[tex][1])
            elif tex and 'floral tapestry' in tex:
                p0=mesh.vertices[tri.vertices[idx]].co;uv=(p0.x*2.13,-(p0.y+p0.z)*2.13)
            elif tex and mesh.uv_layers:uv=mesh.uv_layers.active.data[loop].uv;uv=(uv.x,1-uv.y)
            else:uv=(0,0)
            buf['uv'].extend(uv)
    stats['objects']+=1
    ev.to_mesh_clear()
for root,verts in fixture_bounds.items():box(root.name,verts,root.matrix_world.to_euler().z)

target=ROOT/'src/world/landmarksF/singer-collision.js'
target.write_text('// Generated by tools/export-singer.py; source coordinates in metres.\n'+''.join('export const '+key+' = '+json.dumps(value,ensure_ascii=False,separators=(',',':'))+';\n'for key,value in [('BOXES',boxes),('TOPS',tops),('WALLS',walls)]),encoding='utf8')
if collision_only:
    print('COLLISIONS',len(boxes),len(tops),len(walls),flush=True)
    sys.exit(0)

blob=bytearray();doc={'asset':{'version':'2.0','generator':'n4spb Singer House exporter'},'scene':0,'scenes':[{'nodes':[]}],'nodes':[],'meshes':[],'buffers':[{}],'bufferViews':[],'accessors':[],'materials':[],'images':[],'textures':[],'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}]}
def view(data,target=None):
    blob.extend(b'\0'*((-len(blob))%4));offset=len(blob);blob.extend(data)
    idx=len(doc['bufferViews']);doc['bufferViews'].append({'buffer':0,'byteOffset':offset,'byteLength':len(data),**({'target':target}if target else {})});return idx
texids={}
for key,data in [(k,v[0])for k,v in textures.items()]+list(images.items()):
    texids[key]=len(doc['textures']);doc['textures'].append({'source':len(doc['images']),'sampler':0})
    doc['images'].append({'bufferView':view(data),'mimeType':'image/png'})
def attr(values,components):
    v=view(struct.pack('<%sf'%len(values),*values),34962);idx=len(doc['accessors'])
    doc['accessors'].append({'bufferView':v,'componentType':5126,'count':len(values)//components,'type':'VEC'+str(components),'min':[min(values[i::components])for i in range(components)],'max':[max(values[i::components])for i in range(components)]});return idx
materials={}
for (kind,cx,cy,tex),data in buckets.items():
    mk=(kind,tex)
    if mk not in materials:
        materials[mk]=len(doc['materials'])
        pbr={'baseColorFactor':[1,1,1,.17 if kind.endswith('glass') else 1],'metallicFactor':0,'roughnessFactor':.8}
        if tex:pbr['baseColorTexture']={'index':texids[tex]}
        doc['materials'].append({'name':kind+(':'+tex if tex else ''),'pbrMetallicRoughness':pbr,**({'alphaMode':'BLEND','doubleSided':True}if kind.endswith('glass') else {})})
    attrs={k:attr(data[v],3)for k,v in [('POSITION','p'),('NORMAL','n'),('COLOR_0','c')]}
    if tex:attrs['TEXCOORD_0']=attr(data['uv'],2)
    i=len(doc['meshes']);doc['meshes'].append({'primitives':[{'attributes':attrs,'material':materials[mk]}]})
    doc['nodes'].append({'name':f'{kind}_{cx}_{cy}_{i}','mesh':i});doc['scenes'][0]['nodes'].append(i)
    stats['triangles']+=len(data['p'])//9
blob.extend(b'\0'*((-len(blob))%4));doc['buffers'][0]['byteLength']=len(blob)
js=json.dumps(doc,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
glb=struct.pack('<III',0x46546c67,2,28+len(js)+len(blob))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(blob),0x004e4942)+blob
(OUT/'singer.glb').write_bytes(glb)
print('EXPORTED',stats,'meshes',len(buckets),'boxes',len(boxes),'tops',len(tops),'walls',len(walls),'bytes',len(glb),flush=True)

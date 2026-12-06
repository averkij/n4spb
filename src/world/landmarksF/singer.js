// Complete authored Singer House: street elevations, three public levels and RENÉ.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { registerLOD } from '../../core/spatial.js';
import { readBakedBuffer } from '../../core/baked-codec.js';
import { BOXES, TOPS, WALLS } from './singer-collision.js';
import { modelPoint, localPoint, ROT, FLOOR, GROUND_HOLES } from './singer-frame.js';
const source=new URL('../../../assets/bookstore/singer.glb.gz',import.meta.url);

export async function build(K) {
  const ctx=K.ctx,loader=new GLTFLoader();let bytes;
  if(source.protocol==='file:'){
    // Node geometry/claim audits have no image decoder. Browser tests below
    // exercise the embedded maps through the real WebGL loader.
    loader.register(()=>({name:'SINGER_CPU_GEOMETRY',loadTexture:()=>Promise.resolve(null)}));
    const raw=process.getBuiltinModule('node:zlib').gunzipSync(await process.getBuiltinModule('node:fs/promises').readFile(source));
    bytes=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);
  }else{
    const response=await fetch(source);
    if(!response.ok)throw new Error('Singer House asset HTTP '+response.status);
    bytes=await readBakedBuffer(response);
  }
  const {scene:root}=await loader.parseAsync(bytes,'');
  root.name='singer-house';root.position.set(...modelPoint(0,0));root.rotation.y=ROT;root.updateMatrixWorld(true);
  let triangles=0;const mats=new Map();
  root.traverse(o=>{
    if(!o.isMesh)return;
    const tag=o.name.split('_')[0],kind=tag.replace('under-',''),original=o.material;
    if(tag.startsWith('under-')){o.userData.undergroundOnly=true;o.userData.zone='singer-bookshop';}
    if(!mats.has(original))mats.set(original,ctx.mat.toon('#ffffff',{
      name:'singer-'+original.name,vertexColors:true,paint:0,
      ...(original.map?{map:original.map}:{}),
      ...(kind==='glass'?{transparent:true,opacity:.17,depthWrite:false,side:'double'}:{}),
      ...(kind==='glow'?{emissive:'#ffe9c2',emissiveIntensity:.35}:{}),
    }));
    o.material=mats.get(original);o.castShadow=kind!=='glass';o.receiveShadow=true;
    if(kind==='glass')ctx.noOutline?.(o);
    registerLOD(o,kind==='stock'?60:kind==='interior'||kind==='glow'?100:1200);
    triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;
  });
  ctx.addStatic(root);K.extraTris=(K.extraTris||0)+triangles;
  installPhysics(ctx.physics);
  ctx.zones?.add({id:'singer-bookshop',showUnder:true,test:(x,y,z)=>{const p=localPoint(x,z);return p.x>.4&&p.x<52.6&&p.y>.4&&p.y<29&&y>-3.3&&y<9.5;},indoor:{name:'Дом книги',sky:true,sun:.10,ambient:{color:'#ffeedb',ground:'#b5a18a',intensity:1.75},key:{color:'#ffe9d0',intensity:1.35,dir:[.3,1,.4]},shadows:false,fog:{color:'#b9b09e',density:.0004}}});
  const entrance=modelPoint(.8,1.1);
  ctx.services.singer={modelPoint,localPoint,floorY:[-3.4,0,5.1].map(y=>y+FLOOR),entrance:{x:entrance[0],z:entrance[2]},triangles};
  K.svc.entrances.push({x:entrance[0],z:entrance[2],rotY:ROT,bldg:'w102305449'});
  K.svc.monuments.push({id:'w102305449',name:'Дом Зингера · Дом книги',x:-1422,z:-379,h:37});
  K.svc.photoSpots.push({x:-1448,z:-300,yaw:21,pitch:16,name:'Дом Зингера (Дом книги)'});
}

export function installPhysics(ph) {
  for(const [name,x,y,w,d,a,bottom,top,walk]of BOXES){
    if(name.includes(' · tread '))continue;
    const p=modelPoint(x,y),it=walk?ph.addWalkBox(p[0],p[2],w,d,ROT+a,top+FLOOR,bottom+FLOOR):ph.addBox(p[0],p[2],w,d,ROT+a,bottom+FLOOR,top+FLOOR);
    it.singerPart=name;
  }
  for(const [name,tri,thick]of TOPS){if(name.includes(' · tread '))continue;const it=ph.addWalkTriangle(tri.map(p=>modelPoint(...p)),thick);if(it)it.singerPart=name;}
  for(const [name,x0,y0,x1,y1,bottom,top]of WALLS){
    const a=modelPoint(x0,y0),b=modelPoint(x1,y1),dx=b[0]-a[0],dz=b[2]-a[2];
    const it=ph.addBox((a[0]+b[0])/2,(a[2]+b[2])/2,Math.hypot(dx,dz),.025,Math.atan2(-dz,dx),bottom+FLOOR,top+FLOOR);it.singerPart=name;
  }
  for(const h of GROUND_HOLES)ph.addHole(h.x,h.z,h.w,h.d,h.rotY);
  // The straight display windows are closed. The curved corner door remains
  // governed by the exported jambs and open vestibule leaves.
  for(const [x,y,w,d]of[[0,(2.584+29.376)/2,.12,29.376-2.584],[(3.237+53.04)/2,0,53.04-3.237,.12]]){
    const p=modelPoint(x,y);ph.addBox(p[0],p[2],w,d,ROT,FLOOR,27+FLOOR).singerPart='street glazing';
  }
  // Smooth, thin support over the seven authored flights. Individual risers
  // catch the front of a 60 cm capsule; thin ramps retain the stacked headroom.
  for(const [x0,y0,z0,x1,y1,z1,width]of[
    [8.29,11.94,0,14.542,11.94,4.74,1.47],
    [15.2,11.417,4.74,15.2,10.907,5.1,1.48],
    [34.58,11.25,0,37.76889,11.25,-2.644444,1.24],
    [38.48889,11.25,-2.644444,39.4,11.25,-3.4,1.24],
    [12.5,11.68,0,7.6,11.68,-3.4,1.06],
    [37.9,11.25,0,34.3,11.25,2.55,1.22],
    [34.3,12.51,2.55,37.9,12.51,5.1,1.22],
  ]){
    const a=modelPoint(x0,y0),b=modelPoint(x1,y1),dx=b[0]-a[0],dz=b[2]-a[2];
    ph.addWalkRamp((a[0]+b[0])/2,(a[2]+b[2])/2,width,Math.hypot(dx,dz)+.015,Math.atan2(dx,dz),z0+FLOOR,z1+FLOOR,.16).singerPart='stair support';
  }
}

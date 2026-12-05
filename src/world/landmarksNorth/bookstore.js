// Full authored New Passage; shared by both sides of the area overlap.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as L from '../layout.js';
import { ringEdges, frameOf } from '../landmarksD/kit.js';
import { registerLOD } from '../../core/spatial.js';
import { readBakedBuffer } from '../../core/baked-codec.js';
import { BOXES, TOPS, WALLS } from './bookstore-collision.js';
const source = new URL('../../../assets/bookstore/podpisnye.glb.gz', import.meta.url);

export async function bookstore(K) {
  const b=L.groupMembers('north-podpisnye')[0];if(!b)return;
  const ctx=K.ctx,edge=ringEdges(b.polys[0]).find(e=>e.n[0]>.8&&e.len>30),f=frameOf(edge);
  // Fit the estimated source depth to the mapped shell with party-wall clearance.
  const sx=(edge.len-2.6)/124,sz=11.7/13.95;
  const world=(u,v)=>({x:f.x+f.xa[0]*u+edge.n[0]*v,z:f.z+f.xa[1]*u+edge.n[1]*v});
  const local=(x,z)=>({u:(x-f.x)*f.xa[0]+(z-f.z)*f.xa[1],v:(x-f.x)*edge.n[0]+(z-f.z)*edge.n[1]});
  // Keep the projecting granite base behind the mapped service-road edge.
  const setback=.5;
  const point=(x,y,z=0)=>{const p=world(1.3+x*sx,-setback-y*sz);return [p.x,z,p.z];};
  const loader=new GLTFLoader();let gltf;
  if(source.protocol==='file:'){
    const bytes=process.getBuiltinModule('node:zlib').gunzipSync(await process.getBuiltinModule('node:fs/promises').readFile(source));
    gltf=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  }else{
    const response=await fetch(source);
    if(!response.ok)throw new Error('Bookstore asset HTTP '+response.status);
    gltf=await loader.parseAsync(await readBakedBuffer(response),'');
  }
  const root=gltf.scene,origin=world(1.3,-setback);root.name='north-podpisnye';
  root.position.set(origin.x,0,origin.z);root.rotation.y=f.rot;root.scale.set(sx,1,sz);root.updateMatrixWorld(true);
  let triangles=0;
  root.traverse(o=>{
    if(!o.isMesh)return;
    const kind=o.name.split('_')[0];
    o.material=ctx.mat.toon('#ffffff',{vertexColors:true,paint:0,...(kind==='glass'?{transparent:true,opacity:.2,depthWrite:false,side:'double'}:{}),...(kind==='glow'?{emissive:'#ffe9c2',emissiveIntensity:.5}:{})});
    o.castShadow=kind!=='glass';o.receiveShadow=true;
    triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;
    registerLOD(o,kind==='stock'?65:kind==='interior'?110:1200);
  });
  ctx.addStatic(root);K.extraTris=(K.extraTris||0)+triangles;
  for(const [name,x,y,w,d,a,bottom,top,walk] of BOXES){
    const p=point(x,y),rot=f.rot+a,width=w*Math.hypot(sx*Math.cos(a),sz*Math.sin(a)),depth=d*Math.hypot(sx*Math.sin(a),sz*Math.cos(a));
    const collider=walk?ctx.physics.addWalkBox(p[0],p[2],width,depth,rot,top,bottom):ctx.physics.addBox(p[0],p[2],width,depth,rot,bottom,top);
    collider.bookstorePart=name;
  }
  for(const tri of TOPS)ctx.physics.addWalkTriangle(tri.map(p=>point(...p)),.12);
  // Open risers need a continuous support plane; otherwise a capsule drops
  // between the individual timber treads while descending.
  for(const [x0,z0,y0,x1,z1,y1,w] of [
    [15.39,9.94,.212,15.39,11.46,1.32,.98],
    [15.95,11.96,1.32,17.39,11.96,2.19,.98],
    [31.63,9.72,4.178,31.63,12.02,5.48467,.9],
    [32.63,12.02,5.48467,32.63,9.70,6.978,.9],
  ]){
    const a=point(x0,z0),b=point(x1,z1),dx=b[0]-a[0],dz=b[2]-a[2];
    // Two centimetres of overlap avoids a numerical crack at the landing edge.
    ctx.physics.addWalkRamp((a[0]+b[0])/2,(a[2]+b[2])/2,w*Math.min(sx,sz),Math.hypot(dx,dz)+.04,Math.atan2(dx,dz),y0,y1,.05);
  }
  for(const [x0,z0,x1,z1,y0,y1] of WALLS){
    const a=point(x0,z0),b=point(x1,z1),dx=b[0]-a[0],dz=b[2]-a[2];
    ctx.physics.addBox((a[0]+b[0])/2,(a[2]+b[2])/2,Math.hypot(dx,dz),.03,Math.atan2(-dz,dx),y0,y1);
  }
  // Display glazing is solid. Leave the recessed side entrance and the two
  // carriage passages open; the historic centre leaf remains closed as modelled.
  for(const [x0,x1,z,depth,top] of [[2.2,9.3,.3,.22,9.6],[14.48,121.8,.3,.22,9.6],[11.31,12.59,.88,.18,2.5]]){
    const p=point((x0+x1)/2,z);
    ctx.physics.addBox(p[0],p[2],(x1-x0)*sx,depth*sz,f.rot,.15,top);
  }
  const bounds={u0:1.3,u1:1.3+37.15*sx,v0:-setback-13.95*sz,v1:-setback-.25};
  ctx.zones?.add({id:'podpisnye-shop',test:(x,y,z)=>{const p=local(x,z);return p.u>bounds.u0&&p.u<bounds.u1&&p.v>bounds.v0&&p.v<bounds.v1&&y>.1&&y<9.6;},indoor:{name:'Подписные издания',sky:true,sun:.1,ambient:{color:'#ffeed3',ground:'#bbaa91',intensity:1.8},key:{color:'#ffe8c4',intensity:1.4,dir:[.3,1,.4]},shadows:false,fog:{color:'#b9b09e',density:.0004}}});
  const at=(x,y)=>{const p=point(x,y);return {x:p[0],z:p[2]};};
  ctx.services.podpisnye={entrance:at(13.6,0),world,local,modelPoint:point,floorY:[.212,4.177,6.978],bounds,doorWidth:.96*sz,triangles,stair:{bottom:at(13.08,4.27),landing:at(13.08,7.62),top:at(13.08,6.4)}};
}

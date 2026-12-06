// Full authored New Passage; shared by both sides of the area overlap.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { BoxGeometry, Mesh } from 'three';
import * as L from '../layout.js';
import { ringEdges, frameOf } from '../landmarksD/kit.js';
import { registerLOD } from '../../core/spatial.js';
import { readBakedBuffer } from '../../core/baked-codec.js';
import { BOXES, TOPS, WALLS } from './bookstore-collision.js';
const source = new URL('../../../assets/bookstore/podpisnye.glb.gz', import.meta.url);

export async function bookstore(K) {
  const b=L.groupMembers('north-podpisnye')[0];if(!b)return;
  const ctx=K.ctx,edge=ringEdges(b.polys[0]).find(e=>e.n[0]>.8&&e.len>30),f=frameOf(edge);
  // The exported public shop is enlarged 30%; its empty facade continuation
  // absorbs that length so neighbouring street addresses do not move.
  const scale=1.3,shopEnd=37.15,sx=(edge.len-2.6)/124,sz=1;
  const world=(u,v)=>({x:f.x+f.xa[0]*u+edge.n[0]*v,z:f.z+f.xa[1]*u+edge.n[1]*v});
  const local=(x,z)=>({u:(x-f.x)*f.xa[0]+(z-f.z)*f.xa[1],v:(x-f.x)*edge.n[0]+(z-f.z)*edge.n[1]});
  // Keep the projecting granite base behind the mapped service-road edge.
  const setback=1;
  const point=(x,y,z=0)=>{const p=world(1.3+x*sx,-setback-y*sz);return [p.x,z,p.z];};
  const modelPoint=(x,y,z=0)=>point(x<=shopEnd?x*scale:shopEnd*scale+(x-shopEnd)*(124-shopEnd*scale)/(124-shopEnd),y*scale,z*scale);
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
  // Close the deliberate shell-fit clearance at both party-wall ends. These
  // are solid masonry returns, separate from the authored carriage passages.
  // Overlap the neighbour's bevelled/oblique end: touching its OSM corner alone
  // leaves a visible slit when viewed along the street.
  for(const u of [.3,edge.len-.3]){
    const p=world(u,-setback),height=9.8*scale;
    const mesh=new Mesh(new BoxGeometry(2.14,height,2),ctx.mat.toon('#98958c',{paint:0}));
    mesh.name='podpisnye-party-wall-return';mesh.position.set(p.x,height/2,p.z);mesh.rotation.y=f.rot;
    mesh.updateMatrixWorld(true);
    mesh.castShadow=true;mesh.receiveShadow=true;registerLOD(mesh,1200);ctx.addStatic(mesh);
    ctx.physics.addBox(p.x,p.z,2.14,2,f.rot,0,height);K.extraTris+=12;
  }
  for(const [name,x,y,w,d,a,bottom,top,walk] of BOXES){
    const p=point(x,y),rot=f.rot+a,width=w*Math.hypot(sx*Math.cos(a),sz*Math.sin(a)),depth=d*Math.hypot(sx*Math.sin(a),sz*Math.cos(a));
    const collider=walk?ctx.physics.addWalkBox(p[0],p[2],width,depth,rot,top,bottom):ctx.physics.addBox(p[0],p[2],width,depth,rot,bottom,top);
    collider.bookstorePart=name;
  }
  for(const tri of TOPS)ctx.physics.addWalkTriangle(tri.map(p=>point(...p)),.12);
  // Continuous annular support for the spiral's open steel treads. Individual
  // step faces catch a full-size capsule two risers ahead on this tight curve.
  // Keep the drawn footprint and the open centre; the upper landing is exported.
  for(let i=0;i<80;i++){
    const ring=t=>{const a=Math.PI+5*Math.PI/3*(1-t),h=4.178+3*t;
      return [.105,.765].map(r=>modelPoint(15.58+r*Math.cos(a),3.84+r*Math.sin(a),h));};
    const a=ring(i/80),b=ring((i+1)/80);
    ctx.physics.addWalkTriangle([a[0],a[1],b[1]],.045);
    ctx.physics.addWalkTriangle([a[0],b[1],b[0]],.045);
  }
  const mast=modelPoint(15.58,3.84);
  ctx.physics.addCylinder(mast[0],mast[2],.071*scale,4.178*scale,7.178*scale);
  // The authored staff walkway is named as a wall, but is a horizontal deck.
  const gallery=modelPoint((14.64+15.85)/2,(5.4+10.22)/2);
  ctx.physics.addWalkBox(gallery[0],gallery[2],(15.85-14.64)*scale*sx,(10.22-5.4)*scale,f.rot,7.178*scale,7.058*scale);
  // The glazed gallery above the checkout has a full-height front screen and
  // short end guards, rather than objects named "handrail" in the source.
  for(const [x0,z0,x1,z1,top]of[[16.56,5.75,16.56,10,8.86],[15.826,5.75,16.56,5.75,8.118],[15.826,10,16.56,10,8.118]]){
    const a=modelPoint(x0,z0),b=modelPoint(x1,z1),dx=b[0]-a[0],dz=b[2]-a[2];
    ctx.physics.addBox((a[0]+b[0])/2,(a[2]+b[2])/2,Math.hypot(dx,dz),.058*scale,Math.atan2(-dz,dx),7.178*scale,top*scale);
  }
  // Open risers need a continuous support plane; otherwise a capsule drops
  // between the individual timber treads while descending.
  for(const [x0,z0,y0,x1,z1,y1,w] of [
    [15.39,9.94,.212,15.39,11.46,1.32,.98],
    [15.95,11.96,1.32,17.39,11.96,2.19,.98],
    [31.63,9.72,4.178,31.63,12.02,5.48467,.9],
    [32.63,12.02,5.48467,32.63,9.70,6.978,.9],
  ]){
    const a=modelPoint(x0,z0),b=modelPoint(x1,z1),dx=b[0]-a[0],dz=b[2]-a[2];
    // Two centimetres of overlap avoids a numerical crack at the landing edge.
    ctx.physics.addWalkRamp((a[0]+b[0])/2,(a[2]+b[2])/2,w*scale*Math.min(sx,sz),Math.hypot(dx,dz)+.04,Math.atan2(dx,dz),y0*scale,y1*scale,.05);
  }
  for(const [x0,z0,x1,z1,y0,y1] of WALLS){
    const a=point(x0,z0),b=point(x1,z1),dx=b[0]-a[0],dz=b[2]-a[2];
    ctx.physics.addBox((a[0]+b[0])/2,(a[2]+b[2])/2,Math.hypot(dx,dz),.03,Math.atan2(-dz,dx),y0,y1);
  }
  // Display glazing is solid. Leave the recessed side entrance and the two
  // carriage passages open; the historic centre leaf remains closed as modelled.
  for(const [x0,x1,z,depth,top] of [[2.2,9.3,.3,.22,9.6],[14.48,121.8,.3,.22,9.6],[11.31,12.59,.88,.18,2.5]]){
    const a=modelPoint(x0,z),b=modelPoint(x1,z);
    ctx.physics.addBox((a[0]+b[0])/2,(a[2]+b[2])/2,Math.hypot(a[0]-b[0],a[2]-b[2]),depth*scale*sz,f.rot,.15*scale,top*scale);
  }
  const bounds={u0:1.3,u1:1.3+shopEnd*scale*sx,v0:-setback-13.95*scale*sz,v1:-setback-.25};
  ctx.zones?.add({id:'podpisnye-shop',test:(x,y,z)=>{const p=local(x,z);return p.u>bounds.u0&&p.u<bounds.u1&&p.v>bounds.v0&&p.v<bounds.v1&&y>.1&&y<9.6*scale;},indoor:{name:'Подписные издания',sky:true,sun:.1,ambient:{color:'#ffeed3',ground:'#bbaa91',intensity:1.8},key:{color:'#ffe8c4',intensity:1.4,dir:[.3,1,.4]},shadows:false,fog:{color:'#b9b09e',density:.0004}}});
  const at=(x,y)=>{const p=modelPoint(x,y);return {x:p[0],z:p[2]};};
  ctx.services.podpisnye={entrance:at(13.6,0),world,local,modelPoint,scale,floorY:[.212,4.177,6.978].map(y=>y*scale),bounds,doorWidth:.96*scale*sz,triangles,stair:{bottom:at(13.08,4.27),landing:at(13.08,7.62),top:at(13.08,6.4)}};
}

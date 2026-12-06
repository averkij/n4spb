// Exercise the real exported structure with the player's capsule dimensions.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Physics } from '../src/core/physics.js';
import { carContact } from '../src/world/drive/collision.js';
import { bookstore } from '../src/world/landmarksNorth/bookstore.js';
const physics=new Physics(()=>0), roots=[],zones=[];
const ctx={physics,services:{},addStatic:o=>roots.push(o),zones:{add:z=>zones.push(z)},mat:{toon:()=>new THREE.MeshBasicMaterial()}};
await bookstore({ctx});
const S=ctx.services.podpisnye;
if(process.argv.includes('--debug'))for(const v of [[34,8.5,6.978],[32.63,9.3,6.978],[32.63,10,6.8]]){const p=S.modelPoint(...v);console.log('surface',v,physics.surfaceAt(p[0],p[2],v[2],false,{}));}
assert(S.triangles>100000,'the full source model is loaded');
const routes={
  entry:[[13.6,-1,.15],[13.6,1.08,.15],[15.4,1.08,.15],[15.4,3.8,.212],[17,4.35,.212]],
  grand:[[15.7,4.08,.212],[13.08,4.08,.15],[13.08,7.62,1.48],[10.89,7.62,1.48],[10.89,2.68,2.92],[13.08,2.68,2.92],[13.08,6.4,4.15],[13.1,10.9,4.15],[16.9,10.9,4.177],[16.9,7.5,4.177]],
  hall2:[[13.1,10.9,4.15],[7.5,10.9,4.177]],
  fiction:[[15.39,9.5,.212],[15.39,11.96,1.32],[18,11.96,2.19]],
  cafe:[[31.63,9.4,4.178],[31.63,12.6,5.485],[32.63,12.6,5.485],[32.63,9.3,6.978],[34,8.5,6.978]],
  carriage:[[1.24,-1,0],[1.24,15.8,0]],
  tillAisle:[[17.8,2.4,.212],[17.8,4.25,.212],[16.75,4.4,.212],[15.65,4.4,.212]],
  spiral:[[14.97,3.98,4.178],...Array.from({length:81},(_,i)=>{
    const t=i/80,a=Math.PI+5*Math.PI/3*(1-t);
    return [15.58+.44*Math.cos(a),3.84+.44*Math.sin(a),4.178+3*t];
  }),[15.14,4.3,7.178],[15.15,4.95,7.178],[15.2,7,7.178]],
};
let failures=0;
for(const [name,route] of Object.entries(routes))for(const reverse of [false,true]){
  const path=(reverse?[...route].reverse():route).map(([x,z,y])=>[x,z,y*(S.scale||1)]);
  let feet=path[0][2],maxError=0,minFloor=Infinity,maxFloor=-Infinity;
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*40);
    for(let j=0;j<=n;j++){
      const t=j/n,p=S.modelPoint(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t),q={x:p[0],z:p[2]};
      const floor=physics.groundHeight(q.x,q.z,feet,false);
      if(feet-floor>1&&process.argv.includes('--debug'))console.log('DROP',name,reverse,i,j,[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],feet,floor);
      if(Number.isFinite(floor))feet=floor;
      physics.resolve(q,.3,feet,1.7);
      const err=Math.hypot(q.x-p[0],q.z-p[2]);
      if(err>.08&&maxError<=.08){
        const hits=[];for(const it of physics._query(p[0],p[2],.8)){const single=new Physics(()=>0);single._insert({...it});const v={x:p[0],z:p[2]};single.resolve(v,.3,feet,1.7);if(Math.hypot(v.x-p[0],v.z-p[2])>.01)hits.push(it.bookstorePart||it.type);}
        console.log('blocked',name,reverse,[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,feet],hits);
      }
      maxError=Math.max(maxError,err);
      minFloor=Math.min(minFloor,feet);maxFloor=Math.max(maxFloor,feet);
    }
  }
  console.log(name,reverse?'reverse':'forward',{maxError,minFloor,maxFloor,end:feet});
  if(maxError>.08||Math.abs(feet-path.at(-1)[2])>.25)failures++;
}
assert.equal(failures,0,'routes must be continuous and clear in both directions');
for(const [name,x,z,y]of[
  ['round till',16.75,3.82,.212],['upper checkout',16.55,7.87,4.178],
  ['stationery checkout',6,8.52,.19],['lift front',25.58,7.56,4.178],
  ['lift rear',27.42,7.56,4.178],['grand stair guard',12.03,5.5,.8],
  ['mezzanine guard',18,9.68,2.19],['cafe stair guard',31.18,10.5,4.8],
  ['spiral guard',16.319,3.84,5.55],
  ['gallery glazing',16.56,7.5,7.178],['gallery end guard',16.2,5.75,7.178],
]){
  const p=S.modelPoint(x,z,y),q={x:p[0],z:p[2]};physics.resolve(q,.3,p[1],1.7);
  assert(Math.hypot(q.x-p[0],q.z-p[2])>.08,`${name} must block the player`);
}
const glass=S.modelPoint(18,.3,.2),glassPose={x:glass[0],z:glass[2]};
physics.resolve(glassPose,.3,glass[1],1.7);
assert(Math.hypot(glassPose.x-glass[0],glassPose.z-glass[2])>.2,'display glazing must remain solid');
assert(zones[0].test(...(()=>{const p=S.modelPoint(17,5,1.7);return [p[0],p[1],p[2]];})()));
// The recessed entrance's back and return walls used to be visible but omitted
// from collisions. Probe every masonry course at adult capsule height.
for(const [x,z]of[[13.6,1.67],[14.32,.4],[14.32,1.7],[10,.88],[11.95,.9]]){
  const p=S.modelPoint(x,z,.2),q={x:p[0],z:p[2]};physics.resolve(q,.3,p[1],1.7);
  assert(Math.hypot(q.x-p[0],q.z-p[2])>.08,`solid entrance masonry at ${x},${z}`);
}
assert(S.doorWidth>1.15,'street entrance must have adult walking clearance');
const join=S.world(-.3,-1),joinPose={...join};physics.resolve(joinPose,.3,0,1.7);
assert(Math.hypot(joinPose.x-join.x,joinPose.z-join.z)>.08,'party return overlaps the oblique neighbouring wall');
for(const file of ['../src/world/data/city-east.js','../src/areas/north/data/city-na.js','../src/areas/palace/data/city-p23.js','../src/areas/vladimirsky/data/city-v03.js','../src/areas/admiralty/data/city-a15.js']){
  const {ROADS}=await import(file),covered=ROADS.find(r=>r.id==='w1513338436'),court=ROADS.find(r=>r.id==='w1513338435');
  assert.deepEqual(covered.pts.slice(-2),court.pts.slice(0,2),'covered and open road mouths must meet');
  const p=S.modelPoint(1.24,15.8);
  assert(Math.hypot(p[0]-court.pts[0],p[2]-court.pts[1])<.2,'court road must start outside the enlarged rear facade');
}
const ray=new THREE.Raycaster();roots.forEach(r=>r.updateMatrixWorld(true));
function hitBetween(from,to,max){
  const a=new THREE.Vector3(...S.modelPoint(...from)),b=new THREE.Vector3(...S.modelPoint(...to));
  ray.set(a,b.sub(a).normalize());ray.far=max;
  return ray.intersectObjects(roots,true)[0];
}
for(let row=1;row<20;row++){
  const y=.15+row*(7.12-.15)/20;
  assert(hitBetween([13.6,1.2,y],[13.6,2,y],.8),`opaque recess joint at course ${row}`);
}
for(const angle of [.15,.45,.9,1.3,1.57,2,2.6,3]){
  const x=11.95+2.22*Math.cos(angle),y=7.12+2.95*Math.sin(angle);
  assert(hitBetween([x,-.4,y],[x,1,y],1.2),`closed archivolt at ${angle}`);
}
const stairEdge=S.modelPoint(14.4,5,.9);
assert(physics.groundHeight(stairEdge[0],stairEdge[2],2,false)>.5,'first flight meets its side wall');
for(const side of [-1,1]){
  assert(hitBetween([11.95+side*2.1,.5,6.9],[11.95+side*2.1,.5,7.3],.6),'closed arch springing return');
}
// Use the driving solver's rigid 1.8 x 4.4 m footprint, including its margin.
const ca=S.modelPoint(1.24,0),cb=S.modelPoint(1.24,1),carYaw=Math.atan2(cb[0]-ca[0],cb[2]-ca[2]);
for(const reverse of [false,true])for(let i=0;i<=200;i++){
  const y=-2+20*(reverse?1-i/200:i/200),feet=.174*S.scale;
  const p=S.modelPoint(1.24,y),car={x:p[0],z:p[2],y:feet,yaw:carYaw+(reverse?Math.PI:0)};
  for(const collider of physics._query(p[0],p[2],3)){
    const contact=carContact(car,{centerZ:0,W:1.8,len:4.4,hgt:1.5},collider);
    assert(!contact||contact.depth<.08,'car clearance through southern passage: '+collider.bookstorePart);
  }
}
console.log('Bookstore: entry, halls, mezzanines, spiral, till aisle, fixture guards and car passage passed.');

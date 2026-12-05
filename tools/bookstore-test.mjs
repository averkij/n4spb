// Exercise the real exported structure with the player's capsule dimensions.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Physics } from '../src/core/physics.js';
import { bookstore } from '../src/world/landmarksNorth/bookstore.js';
const physics=new Physics(()=>0), roots=[],zones=[];
const ctx={physics,services:{},addStatic:o=>roots.push(o),zones:{add:z=>zones.push(z)},mat:{toon:()=>new THREE.MeshBasicMaterial()}};
await bookstore({ctx});
const S=ctx.services.podpisnye;
if(process.argv.includes('--debug'))for(const v of [[34,8.5,6.978],[32.63,9.3,6.978],[32.63,10,6.8]]){const p=S.modelPoint(...v);console.log('surface',v,physics.surfaceAt(p[0],p[2],v[2],false,{}));}
assert(S.triangles>100000,'the full source model is loaded');
const routes={
  entry:[[13.6,-1,.15],[13.6,1.08,.15],[15.4,1.08,.15],[15.4,3.8,.212],[17,4,.212]],
  grand:[[15.7,4.08,.212],[13.08,4.08,.15],[13.08,7.62,1.48],[10.89,7.62,1.48],[10.89,2.68,2.92],[13.08,2.68,2.92],[13.08,6.4,4.15],[13.1,10.9,4.15],[16.9,10.9,4.177],[16.9,7.5,4.177]],
  hall2:[[13.1,10.9,4.15],[7.5,10.9,4.177]],
  fiction:[[15.39,9.5,.212],[15.39,11.96,1.32],[18,11.96,2.19]],
  cafe:[[31.63,9.4,4.178],[31.63,12.6,5.485],[32.63,12.6,5.485],[32.63,9.3,6.978],[34,8.5,6.978]],
};
let failures=0;
for(const [name,route] of Object.entries(routes))for(const reverse of [false,true]){
  const path=reverse?[...route].reverse():route;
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
const glass=S.modelPoint(18,.3,.2),glassPose={x:glass[0],z:glass[2]};
physics.resolve(glassPose,.3,.2,1.7);
assert(Math.hypot(glassPose.x-glass[0],glassPose.z-glass[2])>.2,'display glazing must remain solid');
assert(zones[0].test(...(()=>{const p=S.modelPoint(17,5,1.7);return [p[0],p[1],p[2]];})()));
console.log('Bookstore: entry, halls, three main flights, both mezzanines, reverse routes and solid glazing passed.');

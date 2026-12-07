// Real adult capsule, exported solids and all seven stair flights; no browser/GPU.
import assert from 'node:assert/strict';
import {Physics}from '../src/core/physics.js';
import {installPhysics}from '../src/world/landmarksF/singer.js';
import {modelPoint,FLOOR,GROUND_HOLES}from '../src/world/landmarksF/singer-frame.js';
const ph=new Physics(()=>0);installPhysics(ph);
export const routes={
  entrance:[[-.52,-2.42,0],[2.04,1.877,0],[3.43,4.21,0],[7.5,5.55,0]],
  groundGallery:[[7.5,5.55,0],[18.65,5.60,0],[19.36,6.15,0],[19.32,7.32,0],[20.64,9.84,0],[22.55,12.36,0],[22.55,14.87,0],[22.82,15.10,0],[28.08,15.12,0],[33.15,15.05,0],[39.72,15,0],[41.4,16.68,0],[50.8,16.85,0]],
  westUpper:[[7.62,11.94,0],[14.542,11.94,4.74],[15.2,11.94,4.74],[15.2,10.24,5.1]],
  eastUpper:[[38.55,11.25,0],[34.0,11.25,2.55],[33.85,12.51,2.55],[38.55,12.51,5.1],[39.7,12.51,5.1]],
  eastBasement:[[37,8.55,0],[33.99,8.88,0],[33.99,11.25,0],[34.58,11.25,0],[37.76889,11.25,-2.644444],[38.48889,11.25,-2.644444],[39.4,11.25,-3.4],[40.12,11.25,-3.4],[41.59,11.25,-3.4],[42.7,11.83,-3.4],[44.35,11.83,-3.4]],
  westBasement:[[13.34,8.9,0],[13.07,9.78,0],[13.07,11.68,0],[12.5,11.68,0],[7.6,11.68,-3.4],[6.94,11.68,-3.4],[6.79,10.84,-3.4],[6.5,8.33,-3.4]],
  cafe:[[5.95,10.53,5.1],[3.29,10.78,5.1],[3.28,12.28,5.1],[3.28,14.55,5.1],[3.45,16.3,5.1],[3.54,18.3,5.1],[3.55,20.18,5.1],[3.35,21.64,5.1],[4.2,21.12,5.1],[9.24,21.12,5.1],[9.6,21.48,5.1],[9.96,22.44,5.1],[12.55,25.1,5.1]],
};
let failures=0;
for(const[name,route]of Object.entries(routes))for(const reverse of [false,true]){
  const path=reverse?[...route].reverse():route;let feet=path[0][2]+FLOOR,maxError=0,maxStep=0;
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*40);
    for(let j=0;j<=n;j++){
      const t=j/n,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,p=modelPoint(x,y),q={x:p[0],z:p[2]};
      const floor=ph.groundHeight(q.x,q.z,feet,false);maxStep=Math.max(maxStep,Math.abs(floor-feet));feet=floor;
      ph.resolve(q,.3,feet,1.7);const err=Math.hypot(q.x-p[0],q.z-p[2]);
      if(err>.08&&maxError<=.08){
        const hits=[];for(const it of ph._query(p[0],p[2],.8)){const single=new Physics(()=>0);single._insert({...it});const v={x:p[0],z:p[2]};single.resolve(v,.3,feet,1.7);if(Math.hypot(v.x-p[0],v.z-p[2])>.01)hits.push(it.singerPart||it.type);}
        console.log('BLOCKED',name,reverse,[x,y,feet],Array.from(new Set(hits)).slice(0,12));
      }
      maxError=Math.max(maxError,err);
    }
  }
  console.log(name,reverse?'reverse':'forward',{maxError,maxStep,end:feet});
  if(maxError>.08||maxStep>.34||Math.abs(feet-path.at(-1)[2]-FLOOR)>.25)failures++;
}
assert.equal(failures,0,'all public routes must pass in both directions');
assert.equal(GROUND_HOLES.length,2);
for(const[name,x,y,z]of[
  ['canal cashier',39.794,4.2695,0],['side cashier',38.583,5.779,0],
  ['packing counter',41.005,5.779,0],['display table',20.672,20.726,0],
  ['Otis ground door',35.186,26.76,0],['Otis upper door',35.186,26.76,5.1],
  ['west stair guard',11.4,11.29,2.4],['atrium guard',24,11.014,5.1],
  ['café chair',1.5,15.64,5.1],['window glazing',0,21.69,5.1],
]){
  const p=modelPoint(x,y,z),q={x:p[0],z:p[2]};ph.resolve(q,.3,p[1],1.7);
  assert(Math.hypot(q.x-p[0],q.z-p[2])>.08,`${name} must be solid`);
}
// Test connectivity of the furnished floors with the same capsule, not just
// isolated room spawn points. A small fixed lattice is an offline audit only.
for(const[level,links]of[
  [0,[[[3.25,3.75],[7.5,11.75]],[[3.25,3.75],[39.5,3.0]],[[24.5,19.25],[36.25,25.75]]]],
  [5.1,[[[15.25,10.25],[18.25,3.5]],[[18.25,3.5],[45.75,17.5]],[[15.25,10.25],[6,10.5]]]],
  [-3.4,[[[40.25,11.25],[41.75,3.25]],[[41.75,3.25],[5,4.25]]]],
]){
  const cache=new Map(),W=212,H=124,step=.25,feet=level+FLOOR;
  function clear(ix,iy){
    if(ix<1||iy<1||ix>=W||iy>=H)return false;
    const key=iy*W+ix;if(cache.has(key))return cache.get(key);
    const p=modelPoint(ix*step,iy*step),q={x:p[0],z:p[2]};
    let ok=Math.abs(ph.groundHeight(q.x,q.z,feet,false)-feet)<.12;
    if(ok){ph.resolve(q,.3,feet,1.7);ok=Math.hypot(q.x-p[0],q.z-p[2])<.015;}
    cache.set(key,ok);return ok;
  }
  for(const[start,end]of links){
    const sx=Math.round(start[0]/step),sy=Math.round(start[1]/step),ex=Math.round(end[0]/step),ey=Math.round(end[1]/step);
    const queue=[[sx,sy]],seen=new Set([sy*W+sx]);let found=false;
    assert(clear(sx,sy)&&clear(ex,ey),`clear endpoints ${level}: ${start} → ${end}`);
    for(let i=0;i<queue.length&&!found;i++){
      const[x,y]=queue[i];if(x===ex&&y===ey){found=true;break;}
      for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){
        const nx=x+dx,ny=y+dy,k=ny*W+nx;
        if(!seen.has(k)&&clear(nx,ny)){seen.add(k);queue.push([nx,ny]);}
      }
    }
    assert(found,`connected public floor ${level}: ${start} → ${end}`);
  }
  console.log('connected floor',level,links.length,'routes');
}
console.log('Singer circulation passed');

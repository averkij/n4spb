// Run the same authored circulation probes against the COMPLETE loaded city,
// including neighbouring modules, then capture its exterior and public rooms.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import * as THREE from 'three';
import { Physics } from '../src/core/physics.js';
import { bookstore } from '../src/world/landmarksNorth/bookstore.js';
const services={};
await bookstore({ctx:{services,physics:new Physics(()=>0),addStatic(){},mat:{toon:()=>new THREE.MeshBasicMaterial()}}});
const S=services.podpisnye;
function view(from,to){
  const p=S.modelPoint(...from),q=S.modelPoint(...to),dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2];
  return [...p,Math.atan2(-dx,-dz)*180/Math.PI,Math.atan2(dy,Math.hypot(dx,dz))*180/Math.PI].join(',');
}
const test=fs.readFileSync(new URL('./bookstore-test.mjs',import.meta.url),'utf8');
const body=test.slice(test.indexOf('const routes='),test.indexOf('assert.equal(failures'));
const fixtures=test.slice(test.indexOf('for(const [name,x,z,y]of'),test.indexOf('const glass='));
const probe=`(()=>{const physics=__ctx.physics,S=__ctx.services.podpisnye,Physics=physics.constructor,process={argv:[]},assert=(ok,message)=>{if(!ok)throw new Error(message);};${body};if(failures)throw new Error(failures+' integrated bookstore routes failed');${fixtures};return {routes:'all public routes passed both directions; fixtures are solid',triangles:S.triangles,baked:!!__ctx.baked,errors:__errors};})()`;
const cams=[
  '-197.3,3.8,-205.1,85.8,-7.8',
  view([11.95,-7,4.5],[11.95,0,4.7]),
  view([13.5,.1,1.45],[14.5,1.08,1.45]),
  view([13.5,1.2,2],[13.5,1.7,2]),
  view([11.95,-2,7],[11.95,.5,9]),
  view([15.39,8.5,1.52],[15.39,11.5,2.4]),
  view([14,4.1,1.46],[14.3,7,1.7]),
  view([16.9,10.9,5.49],[17,4,5.49]),
  view([34,8.5,8.29],[31,8.5,8.1]),
  [...S.modelPoint(8.4313,3.5893,.174),357.2,3],
  [...S.modelPoint(13.9918,10.9563,4.177),370.5,-33.9],
  '-205.2,1.8,-227.9,-43.3,-13.2',
  view([17.8,4.4,1.52],[16.75,3.1,1]),
  view([17.3,5,5.49],[15.58,3.84,5.8]),
  view([15.2,5.2,8.48],[15.58,3.84,6.6]),
  view([29,7.56,5.49],[26.5,7.56,5.8]),
].map((c,i)=>Array.isArray(c)?[c[0],c[1]+1.7,...c.slice(2)].join(','):c).join(';');
if(process.argv.includes('--cameras')){console.log(cams);process.exit(0);}
const preview=process.argv.includes('--preview');
const result=spawnSync(process.execPath,['tools/shot.mjs','--area','palace',...(preview?['--only','landmarksNorthFull']:['--load','--play']),'--q','medium','--cams',cams,'--eval',probe,'--out','shots/podpisnye-fixtures/'+(preview?'preview':'integrated')],{stdio:'inherit'});
process.exit(result.status??1);

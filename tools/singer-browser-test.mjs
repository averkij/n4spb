// Full-city, normal baked boot. Reuse capsule assertions against every module's
// colliders and inspect the actual rendered exterior, floors, stairs and café.
import fs from 'node:fs';
import {spawnSync}from 'node:child_process';
import {modelPoint,FLOOR}from '../src/world/landmarksF/singer-frame.js';
function view(from,to){
  const a=modelPoint(...from),b=modelPoint(...to),dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
  return [...a,Math.atan2(-dx,-dz)*180/Math.PI,Math.atan2(dy,Math.hypot(dx,dz))*180/Math.PI].join(',');
}
const test=fs.readFileSync(new URL('./singer-test.mjs',import.meta.url),'utf8');
const body=test.slice(test.indexOf('export const routes')).replace('export const routes','const routes');
const walk=`
const player=__ctx.playerObj;
for(const name of ['entrance','westUpper','eastUpper','eastBasement','westBasement','cafe'])for(const reverse of [false,true]){
  const path=reverse?[...routes[name]].reverse():routes[name],start=modelPoint(...path[0]);
  player.setPose(start[0],start[2],0,0,start[1],{stand:true});player.enabled=true;player.keys.clear();player.keys.add('KeyW');
  for(const end of path.slice(1)){
    const target=modelPoint(...end);let reached=false;
    for(let i=0;i<1800;i++){
      const dx=target[0]-player.pos.x,dz=target[2]-player.pos.z;
      if(Math.hypot(dx,dz)<.08){reached=true;break;}
      player.yaw=Math.atan2(-dx,-dz);player.update(1/120);
    }
    assert(reached,name+' '+reverse+' walking input stuck before '+end+' at '+JSON.stringify(player.pos));
    player.vel.set(0,0,0);
  }
  player.keys.clear();assert(Math.abs(player.pos.y-modelPoint(...path.at(-1))[1])<.25,name+' walking input wrong floor');
}
`;
const probe=`(()=>{const ph=__ctx.physics,Physics=ph.constructor,modelPoint=__ctx.services.singer.modelPoint,FLOOR=${FLOOR},GROUND_HOLES=[1,2],assert=(ok,message)=>{if(!ok)throw new Error(message);};assert.equal=(a,b,message)=>assert(a===b,message);${body};${walk};if(__errors.length)throw new Error(JSON.stringify(__errors));return {routes:'seven flights and three furnished levels; walking input both directions; fixtures solid',baked:!!__ctx.baked,errors:__errors};})()`;
const cams=[
  [[-30,-25,7],[15,10,12]],
  [[-.52,-2.42,1.7],[3.43,4.21,1.8]],
  [[7.4,6.12,1.67],[27,6.46,2.2]],
  [[33.47,16.29,1.67],[18.3,16.3,4.37]],
  [[7.1,11.98,1.67],[14.63,11.93,4.87]],
  [[21.1,3.56,6.77],[20.55,.65,6.56]],
  [[10.38,22.64,6.74],[2.65,25.86,6.71]],
  [[3.74,9.37,6.7],[6.13,12.4,6.42]],
  [[2.8,21.99,6.22],[0,21.65,6.6]],
  [[10.95,24.17,6.71],[16.15,25.12,6.54]],
  [[38.58,4.27,-1.81],[21.64,4.53,-1.78]],
  [[33.84,11.25,1.56],[38.55,11.25,-2.1]],
  [[6.94,11.68,-1.87],[11.87,11.68,-.55]],
  [[38.65,11.25,-1.39],[44.73,11.62,-2.39]],
  [[46.76,11.38,6.65],[48.4,17.7,6.4]],
  [[34.96,24.62,1.63],[36.32,26.83,1.9]],
  [[-18,-28,28],[3.1,3.5,29.52]],
].map(([a,b])=>view(a,b)).concat('-1415.6,6,-393.3,-33.1,10.1').join(';');
const preview=process.argv.includes('--preview');
const result=spawnSync(process.execPath,['tools/shot.mjs','--area','palace',...(preview?['--only','landmarksF']:['--load','--play']),'--q','medium','--cams',cams,'--eval',probe,'--out','shots/singer/'+(preview?'preview':'integrated')],{stdio:'inherit'});
process.exit(result.status??1);

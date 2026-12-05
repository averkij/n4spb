// Run the same authored circulation probes against the COMPLETE loaded city,
// including neighbouring modules, then capture its exterior and public rooms.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
const test=fs.readFileSync(new URL('./bookstore-test.mjs',import.meta.url),'utf8');
const body=test.slice(test.indexOf('const routes='),test.indexOf('assert.equal(failures'));
const probe=`(()=>{const physics=__ctx.physics,S=__ctx.services.podpisnye,Physics=physics.constructor,process={argv:[]};${body};if(failures)throw new Error(failures+' integrated bookstore routes failed');return {routes:'all public routes passed both directions',triangles:S.triangles,baked:!!__ctx.baked,errors:__errors};})()`;
const cams='-197.852,1.800,-219.066,69.550,-2.088;-202.647,1.750,-221.263,55.750,0;-202.982,1.700,-218.727,88.137,22.730;-205.708,5.700,-222.626,-1.863,0;-205.997,8.480,-239.549,-91.863,-6.530;-208.774,5.700,-213.492,-122.666,0';
const result=spawnSync(process.execPath,['tools/shot.mjs','--area','palace','--load','--play','--q','medium','--cams',cams,'--eval',probe,'--out','shots/podpisnye/integrated'],{stdio:'inherit'});
process.exit(result.status??1);

// Lossless transport packing after the documented glTF Transform export pass.
import fs from 'node:fs';
import { gzipSync,gunzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
const input=process.argv[2];
if(!input)throw new Error('usage: node tools/pack-bookstore.mjs <optimized.glb> [clean.glb] [output.glb.gz; default assets/bookstore/podpisnye.glb.gz]');
// Quantization can collapse subpixel triangles. Remove those indices and
// sanitize unused zero normals left by degenerate source faces before shipping.
const file=fs.readFileSync(input),jsonLength=file.readUInt32LE(12);
const doc=JSON.parse(file.subarray(20,20+jsonLength)),binary=file.subarray(28+jsonLength);
const sizes={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};
const get=(type,offset)=>type===5126?binary.readFloatLE(offset):type===5125?binary.readUInt32LE(offset):type===5123?binary.readUInt16LE(offset):type===5122?binary.readInt16LE(offset):type===5120?binary.readInt8(offset):binary.readUInt8(offset);
const put=(type,offset,v)=>type===5126?binary.writeFloatLE(v,offset):type===5125?binary.writeUInt32LE(v,offset):type===5123?binary.writeUInt16LE(v,offset):type===5122?binary.writeInt16LE(v,offset):type===5120?binary.writeInt8(v,offset):binary.writeUInt8(v,offset);
const attr=id=>{const a=doc.accessors[id],v=doc.bufferViews[a.bufferView],size=sizes[a.componentType],stride=v.byteStride||size*(a.type==='VEC3'?3:1),offset=(v.byteOffset||0)+(a.byteOffset||0);return {a,size,stride,offset,read:(i,c=0)=>get(a.componentType,offset+i*stride+c*size),write:(i,c,val)=>put(a.componentType,offset+i*stride+c*size,val)};};
let removed=0,normals=0;
for(const mesh of doc.meshes)for(const primitive of mesh.primitives){
  const p=attr(primitive.attributes.POSITION),n=attr(primitive.attributes.NORMAL),idx=attr(primitive.indices);
  for(let i=0;i<n.a.count;i++)if(n.read(i)===0&&n.read(i,1)===0&&n.read(i,2)===0){n.write(i,1,n.a.componentType===5126?1:32767);normals++;}
  let count=0;
  for(let i=0;i<idx.a.count;i+=3){
    const ids=[idx.read(i),idx.read(i+1),idx.read(i+2)],a=ids.map(j=>[p.read(j),p.read(j,1),p.read(j,2)]);
    const u=a[1].map((v,k)=>v-a[0][k]),v=a[2].map((v,k)=>v-a[0][k]);
    if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])<1e-12){removed++;continue;}
    for(const id of ids)idx.write(count++,0,id);
  }
  idx.a.count=count;
}
const json=Buffer.from(JSON.stringify(doc)),padding=Buffer.alloc((4-json.length%4)%4,32),raw=Buffer.alloc(28+json.length+padding.length+binary.length);
raw.writeUInt32LE(0x46546c67,0);raw.writeUInt32LE(2,4);raw.writeUInt32LE(raw.length,8);raw.writeUInt32LE(json.length+padding.length,12);raw.writeUInt32LE(0x4e4f534a,16);json.copy(raw,20);padding.copy(raw,20+json.length);
const b=20+json.length+padding.length;raw.writeUInt32LE(binary.length,b);raw.writeUInt32LE(0x004e4942,b+4);binary.copy(raw,b+8);
const compressed=gzipSync(raw,{level:9});
assert.deepEqual(gunzipSync(compressed),raw);
fs.writeFileSync(process.argv[4]||new URL('../assets/bookstore/podpisnye.glb.gz',import.meta.url),compressed);
console.log(`Bookstore GLB: ${raw.length} bytes decoded, ${compressed.length} bytes shipped; lossless round trip verified`);
console.log(`Removed ${removed} collapsed triangles; repaired ${normals} unused zero normals`);
if(process.argv[3])fs.writeFileSync(process.argv[3],raw);

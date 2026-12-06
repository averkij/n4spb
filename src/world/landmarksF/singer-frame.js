// Source: 53.04 m along the canal, 29.376 m along Nevsky. Preserve metre scale.
// Anchor its north canal corner to OSM w102305449; +X follows the canal north,
// +Y enters the block westward. Pure data: shared by area ground cuts and model.
export const ROT=Math.atan2(51,10.4),FLOOR=.18;
const c=Math.cos(ROT),s=Math.sin(ROT),ox=-1399.8-53.04*c,oz=-406.7+53.04*s;
export const modelPoint=(x,y,z=0)=>[ox+c*x-s*y,FLOOR+z,oz-s*x-c*y];
export const localPoint=(x,z)=>({x:(x-ox)*c-(z-oz)*s,y:-(x-ox)*s-(z-oz)*c});
export const GROUND_HOLES=[[34.58,37.90,10.62,11.88],[9,12.5,11.13,12.23]].map(([x0,x1,y0,y1])=>{
  const p=modelPoint((x0+x1)/2,(y0+y1)/2);return {x:p[0],z:p[2],w:x1-x0+.04,d:y1-y0+.04,rotY:ROT};
});

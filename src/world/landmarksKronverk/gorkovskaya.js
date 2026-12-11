// landmarksKronverk/gorkovskaya.js - the surface pavilion of the GORKOVSKAYA metro station (2009, "the flying saucer"; OSM w85416499: a circle of radius 23.3 m round (-1818.0, -2643.1)).
// Dark granite stair flights flank a deeply recessed glazed drum. Paired steel
// struts support the rounded graphite shell with its pale trim and paired roof lights.
// The drum has two open door chords and an annular stylobate. The district pages provide
// two lit surface lobbies at the ends of the granite stair flights.
import { addPavilionEntrance } from '../lib/metro-pavilion-entrance.js';
import { ENTRANCES } from '../data/city.js';
import * as G from './geo.js';
import { byId, pairs, centroid, rotOut } from './frame.js';
import { buildGorkovskayaSquare } from './gorkovskaya-square.js';

export function build(K) {
  const { P, M, ctx, svc } = K, ph = ctx.physics;
  const rec = byId('w85416499'); if (!rec) throw new Error('gorkovskaya: w85416499 missing');
  const ring = pairs(rec.polys[0].o), c = centroid(ring), cx = c[0], cz = c[1];
  const RS = 22.6, YS = 1.4, RD = 13.4, YD = 5.3;
  const winter = ctx.season === 'winter';
  const granite = M.gorkovskayaGranite;
  const mullion = M.col('#73797a'), steel = M.col('#5c6367');
  const recess = M.col('#292e32'), soffit = M.col('#383e44');
  const glazing = ctx.mat.toon('#3b484f',{name:'gorkovskaya-smoky-glazing',emissive:'#182227',emissiveIntensity:.16,paint:.08});
  const ent = ENTRANCES.find((e) => e.id === 'n990212227') || { x: -1820.6, z: -2666.4 }, exi = ENTRANCES.find((e) => e.id === 'n946973293') || { x: -1795.7, z: -2649.9 };
  const dirTo = (p) => { const dx = p.x - cx, dz = p.z - cz, l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
  const dE = dirTo(ent), dX = dirTo(exi);
  // ---------------------------------------------------------------- stylobate
  G.tube(P, granite, cx, cz, 0, YS, RS, RS, 48, 36, 0.7);
  // the top is a RING from the drum to the edge: the vestibule floor inside the drum (y 1.45) and the mouth of the incline belong to the metro module
  for (let i = 0; i < 48; i++) { const t0 = i / 48 * 6.2832, t1 = (i + 1) / 48 * 6.2832, p = (t, r) => [cx + Math.sin(t) * r, YS, cz + Math.cos(t) * r], a = p(t0, RD - 0.05), b = p(t1, RD - 0.05), c2 = p(t1, RS), d2 = p(t0, RS); P.quad(M.slab, a, b, c2, d2, [0, 1, 0], [[a[0] / 2, a[2] / 2], [b[0] / 2, b[2] / 2], [c2[0] / 2, c2[2] / 2], [d2[0] / 2, d2[2] / 2]]); }
  G.tube(P, M.graniteGreyFlat, cx, cz, YS - 0.12, YS + 0.02, RS + 0.12, RS + 0.12, 48, 1, 1);
  // steps at the entrance and at the exit: 8 treads 0.35 m, 10 m wide, cut into nothing: they stand before the stylobate
  const NS = 8, run = 0.36, SW = 10;
  const stairs = (d, key) => {
    const rot = rotOut(d[0], d[1]), r0 = RS;
    P.push(cx + d[0] * r0, 0, cz + d[1] * r0, rot);
    for (let i = 0; i < NS; i++) P.box(granite, -SW / 2, SW / 2, 0, YS - i * YS / NS, i === 0 ? -0.9 : i * run, (i + 1) * run, 'b', 2);
    for (let i = 0; i < NS; i++) {
      const y = YS - i * YS / NS + .006, a = (i + 1) * run - .045;
      P.quad(M.graniteGreyFlat,[-4.7,y,a],[4.7,y,a],[4.7,y,a+.043],[-4.7,y,a+.043],[0,1,0]);
    }
    for (const side of [-1,1]) {
      const [x0,x1] = [side*5.31,side*6.37].sort((a,b) => a-b);
      const y = v => YS + (.12-YS)*v/3.8;
      P.quad(M.graniteGreyFlat,[x0,YS,0],[x1,YS,0],[x1,.12,3.8],[x0,.12,3.8],[0,1,.34]);
      P.quad(winter ? M.lawn : M.col('#63734f'),[x0+.12,y(.32)+.014,.32],[x1-.12,y(.32)+.014,.32],
        [x1-.12,y(3.5)+.014,3.5],[x0+.12,y(3.5)+.014,3.5],[0,1,.34]);
    }
    for (const s of [-1, 1]) { P.box(granite, s * SW / 2 - 0.25, s * SW / 2 + 0.25, 0, YS + 0.15, -0.4, NS * run + 0.3, 'b', 2); P.cyl(M.steel, [s * (SW / 2), YS + 1.0, 0], [s * (SW / 2), 0.95, NS * run + 0.2], 0.03, 0.03, 5, false); for (const z of [0, NS * run + 0.2]) P.cyl(M.steel, [s * SW / 2, z ? 0.1 : YS + 0.15, z], [s * SW / 2, z ? 0.95 : YS + 1.0, z], 0.03, 0.03, 5, false); }
    P.cyl(M.steel, [0, YS + 0.9, 0], [0, 0.85, NS * run + 0.2], 0.03, 0.03, 5, false);
    P.pop();
    const mid = r0 + NS * run / 2;
    ph.addStairs(cx + d[0] * mid, cz + d[1] * mid, SW, NS * run, rot + Math.PI, 0, YS, NS); ph.addWalkBox(cx + d[0] * (RS - 1.4), cz + d[1] * (RS - 1.4), SW, 3.0, rot, YS, 0);
    return { key, x: cx + d[0] * (RD + 0.3), z: cz + d[1] * (RD + 0.3), nx: d[0], nz: d[1], rotY: rot, w: 6.5, y: YS, foot: [cx + d[0] * (r0 + NS * run + 1.5), cz + d[1] * (r0 + NS * run + 1.5)] };
  };
  const doorE = stairs(dE, 'entrance'), doorX = stairs(dX, 'exit');
  // ---------------------------------------------------------------- the glazed drum with door bays toward the entrance and the exit
  const underground=ctx.buildList?.includes('metro') && ctx.L.DOORWAYS?.some(d=>d.bldg==='w85416499');
  const SEG = 36, TWO = Math.PI * 2, half = Math.asin(2.2 / RD), YL = YS + 2.5;
  const doorsA = [dE, dX].map((d) => ((Math.atan2(d[0], d[1]) % TWO) + TWO) % TWO).sort((a, b) => a - b), segs = [];
  for (let k = 0; k < doorsA.length; k++) {
    const a = doorsA[k], b = doorsA[(k + 1) % doorsA.length] + (k + 1 === doorsA.length ? TWO : 0);
    segs.push({ t0: a - half, t1: a + half, door: true });
    const w0 = a + half, w1 = b - half, n = Math.max(1, Math.ceil((w1 - w0) / (TWO / SEG)));
    for (let i = 0; i < n; i++) segs.push({ t0: w0 + (w1 - w0) * i / n, t1: w0 + (w1 - w0) * (i + 1) / n, door: false, i });
  }
  const pd = (t, r, y) => [cx + Math.sin(t) * r, y, cz + Math.cos(t) * r];
  for (const s of segs) {
    const tm = (s.t0 + s.t1) / 2, n = [Math.sin(tm), Math.cos(tm)];
    if (s.door) {
      const m = 5;                                                              // the bay follows the drum: five facets
      for (let j = 0; j < m; j++) { const a = s.t0 + (s.t1 - s.t0) * j / m, b = s.t0 + (s.t1 - s.t0) * (j + 1) / m, nn = [Math.sin((a + b) / 2), 0, Math.cos((a + b) / 2)];
        P.quad(glazing, pd(a, RD, YL + 0.15), pd(b, RD, YL + 0.15), pd(b, RD, YD), pd(a, RD, YD), nn); P.quad(M.steel, pd(a, RD + 0.02, YL), pd(b, RD + 0.02, YL), pd(b, RD + 0.02, YL + 0.15), pd(a, RD + 0.02, YL + 0.15), nn); }
      for (const t of [s.t0, s.t1]) P.cyl(M.steel, pd(t, RD + 0.03, YS), pd(t, RD + 0.03, YD), 0.07, 0.07, 4, false);
      continue;
    }
    P.quad(s.i % 6 === 2 ? recess : glazing, pd(s.t0, RD, YS), pd(s.t1, RD, YS), pd(s.t1, RD, YD), pd(s.t0, RD, YD), [n[0], 0, n[1]]);
    P.cyl(M.steel, pd(s.t0, RD + 0.03, YS), pd(s.t0, RD + 0.03, YD), 0.05, 0.05, 4, false);
    for (const y of [2.35,3.5,4.62]) P.cyl(mullion,pd(s.t0,RD+.036,y),pd(s.t1,RD+.036,y),.026,.026,5);
    { const a = pd(s.t0, RD, 0), b = pd(s.t1, RD, 0); ph.addBox((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, Math.hypot(b[0] - a[0], b[2] - a[2]) + 0.06, 0.3, Math.atan2(-(b[2] - a[2]), b[0] - a[0]), 0, YD + 4); }
  }
  // the plinth band of the drum, left out at the open doors
  for (const s of segs) { if (s.door) continue; const m = 1; for (let j = 0; j < m; j++) { const a = s.t0 + (s.t1 - s.t0) * j / m, b = s.t0 + (s.t1 - s.t0) * (j + 1) / m; P.quad(recess, pd(a, RD + 0.06, YS), pd(b, RD + 0.06, YS), pd(b, RD + 0.06, YS + 0.35), pd(a, RD + 0.06, YS + 0.35), [Math.sin((a + b) / 2), 0, Math.cos((a + b) / 2)]); } }
  buildShell(P, M, cx, cz, YD, soffit, glazing, mullion, winter);
  // Braced steel columns tucked underneath the long outer eave.
  for (let i = 0; i < 12; i++) {
    const t = (i + 0.5) / 12 * 6.2832; if ([dE, dX].some((d) => Math.sin(t) * d[0] + Math.cos(t) * d[1] > 0.93)) continue;
    const foot = [cx + Math.sin(t) * 16.2, YS, cz + Math.cos(t) * 16.2];
    P.box(steel,foot[0]-.21,foot[0]+.21,YS,YS+.12,foot[2]-.21,foot[2]+.21,'b');
    for (const s of [-1, 1]) P.cyl(steel,foot,pd(t+s*.105,19.36,YD+.35),.145,.18,8,false);
  }
  // steel rail round the stylobate (open at the two flights)
  for (let i = 0; i < 60; i++) {
    const t0 = i / 60 * 6.2832, t1 = (i + 1) / 60 * 6.2832, tm = (t0 + t1) / 2, n = [Math.sin(tm), Math.cos(tm)];
    if ([dE, dX].some((d) => n[0] * d[0] + n[1] * d[1] > Math.cos((SW / 2 + 0.6) / RS))) continue;
    const p = (t, y) => [cx + Math.sin(t) * (RS - 0.25), y, cz + Math.cos(t) * (RS - 0.25)];
    P.cyl(M.steel, p(t0, YS), p(t0, YS + 1.0), 0.03, 0.03, 4, false); P.cyl(M.steel, p(t0, YS + 1.0), p(t1, YS + 1.0), 0.03, 0.03, 4, false); P.cyl(M.steel, p(t0, YS + 0.55), p(t1, YS + 0.55), 0.02, 0.02, 4, false);
  }
  // station name over both doors, the blue "M" pylon beside the entrance flight
  const labels = ctx.services?.labels;
  const name = M.sign('gorkovskaya', 512, 80, ['ГОРЬКОВСКАЯ'], { bg: '#34393c', fg: '#edf0ed', font: M.FONT.sans, pad: 0.27 });
  for (const d of [dE, dX]) {
    const rot = rotOut(d[0], d[1]), wx = cx + d[0] * (RD + 0.12), wz = cz + d[1] * (RD + 0.12);
    if (labels && !labels.reserve('w85416499', wx, YS + 3.3, wz, 5.2, 0.8, d[0], d[1], 'shop')) continue;
    P.push(cx + d[0] * (RD - 0.05), 0, cz + d[1] * (RD - 0.05), rot); P.box(soffit,-2.7,2.7,YS+2.85,YS+3.45,0,.14);
    P.quad(name,[-2.63,YS+2.88,.15],[2.63,YS+2.88,.15],[2.63,YS+3.42,.15],[-2.63,YS+3.42,.15],[0,0,1]);
    P.pop();
  }
  { const side = [-dE[1], dE[0]], px = doorE.foot[0] + side[0] * 7.5, pz = doorE.foot[1] + side[1] * 7.5, rot = rotOut(dE[0], dE[1]);
    const mm = M.sign('metroM', 128, 128, ['М'], { bg: '#f3f3f0', fg: '#1795d4', font: M.FONT.sans, pad: 0.1, scale: 0.95 });
    if (!L_onRoad(ctx, px, pz)) { P.push(px, 0, pz, rot); P.box(M.steel, -0.09, 0.09, 0, 4.2, -0.09, 0.09, 'b', 1); P.box(M.white, -0.6, 0.6, 4.2, 5.4, -0.1, 0.1, '', 1); P.quad(mm, [-0.55, 4.25, 0.105], [0.55, 4.25, 0.105], [0.55, 5.35, 0.105], [-0.55, 5.35, 0.105], [0, 0, 1]); P.quad(mm, [0.55, 4.25, -0.105], [-0.55, 4.25, -0.105], [-0.55, 5.35, -0.105], [0.55, 5.35, -0.105], [0, 0, -1]); P.pop(); ph.addCylinder(px, pz, 0.15, 0, 5.4); } }
  // ---------------------------------------------------------------- colliders and services
  for (let k = 0; k < 24; k++) { const t = (k + 0.5) / 24 * 6.2832, rm = (13.3 + RS - 0.1) / 2; ph.addWalkBox(cx + Math.sin(t) * rm, cz + Math.cos(t) * rm, 2 * (RS - 0.1) * Math.tan(Math.PI / 24) + 0.05, RS - 0.1 - 13.3, t, YS, 0); }
  for (const door of [doorE,doorX]) {
    const r = Math.sqrt(RD*RD-2.2*2.2);
    addPavilionEntrance(ctx,{id:'gorkovskaya-'+door.key,x:cx+door.nx*r,z:cz+door.nz*r,rotY:door.rotY,
      w:4.4,y:YS,h:2.5,leaves:4,approach:14,approachOffset:.78,lobby:!underground});
  }
  svc.metro = { station: 'Горьковская', line: 2, id: 'w85416499', x: cx, z: cz, rStylobate: RS, yStylobate: YS, rDrum: RD, entrance: doorE, exit: doorX, doorW: 4.4, lintelY: YL, closed: false, underground:!!underground };
  svc.entrances.push({ x: doorE.x, z: doorE.z, rotY: doorE.rotY, name: 'Метро «Горьковская» (вход)', bldg: 'w85416499', closed: false }, { x: doorX.x, z: doorX.z, rotY: doorX.rotY, name: 'Метро «Горьковская» (выход)', bldg: 'w85416499', closed: false });
  svc.photoSpots.push({ x: doorE.foot[0] + dE[0] * 16, z: doorE.foot[1] + dE[1] * 16, yaw: 180, name: 'Метро «Горьковская»' });
  svc.crowd.push({ x: doorE.foot[0] + dE[0] * 3, z: doorE.foot[1] + dE[1] * 3, r: 7, n: 10, name: 'у метро «Горьковская»' }, { x: doorX.foot[0] + dX[0] * 3, z: doorX.foot[1] + dX[1] * 3, r: 6, n: 6, name: 'выход метро «Горьковская»' });
  buildGorkovskayaSquare(K);
}
function buildShell(P, M, cx, cz, base, soffit, glazing, mullion, winter) {
  const rim = M.col('#4a5157'), trim = M.col('#858c8c'), upper = M.col('#5d676e');
  const shell = [[22.1,1.29],[21.98,1.55],[21.36,1.99],[20.26,2.52],[18.43,3.01],
    [16.12,3.41],[13.2,3.72],[9.55,3.9],[.005,3.97]];
  const ring = (mat,ra,ya,rb,yb) => G.tube(P,mat,cx,cz,base+ya,base+yb,ra,rb,64);
  ring(soffit,13.13,-.10,16.9,.04);
  ring(soffit,16.9,.04,20.05,.42);
  ring(rim,20.05,.42,21.92,.89);
  ring(trim,21.92,.89,22.07,.99);
  ring(rim,22.07,.99,22.1,1.29);
  for (let i=1;i<shell.length;i++) {
    const [ra,ya]=shell[i-1], [rb,yb]=shell[i];
    ring(upper,ra,ya,rb,yb);
    if(winter && ra<=13.2) ring(M.col('#cbd6db'),ra,ya+.038,rb,yb+.038);
  }
  const onShell = (angle,r,lift) => {
    const i=shell.findIndex(([rr]) => rr<=r);
    const [a,y0]=shell[i-1], [b,y1]=shell[i];
    return [cx+Math.sin(angle)*r,base+y0+(y1-y0)*(r-a)/(b-a)+lift,cz+Math.cos(angle)*r];
  };
  const ribs = [21.96,21.36,20.26,18.43,16.12,13.2];
  for(let i=0;i<32;i++) {
    const a=G.TAU*i/32;
    for(let j=1;j<ribs.length;j++) P.cyl(mullion,onShell(a,ribs[j-1],.023),onShell(a,ribs[j],.023),.013,.013,4,false);
  }
  for(let i=0;i<8;i++) {
    const a=G.TAU*(i+.5)/8;
    for(const side of [-1,1]) {
      const lo=Math.min(a+side*.042,a+side*.203), hi=Math.max(a+side*.042,a+side*.203);
      P.quad(soffit,onShell(lo,20.30,.075),onShell(hi,20.30,.075),onShell(hi,17.4,.15),onShell(lo,17.4,.15),[0,1,0]);
      P.quad(glazing,onShell(lo+.012,20.10,.10),onShell(hi-.012,20.10,.10),
        onShell(hi-.012,17.62,.175),onShell(lo+.012,17.62,.175),[0,1,0]);
    }
  }
}

function L_onRoad(ctx, x, z) { const net = ctx.services?.streets?.net; return net && net.cover ? net.cover(x, z, {}) > -0.6 : ctx.L.isOnRoad(x, z, 0.6); }

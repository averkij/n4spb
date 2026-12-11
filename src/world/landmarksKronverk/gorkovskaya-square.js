import * as THREE from 'three';
import { BARRIERS, BUS_STOPS, MONUMENTS } from '../data/city.js';
import { figureMats } from '../lib/figures.js';
import { knockBays, splitBays, unitBox } from '../lib/fence-bays.js';
import { knockInstances } from '../lib/knock-inst.js';
import { GORKY, gorkyFigure } from '../landmarksTroitskaya/gorky.js';
import { plantTrees } from '../landmarksTroitskaya/trees.js';
import { Parts } from './kit.js';
import { passage, passageHoles, passagePoint } from './gorkovskaya-sites.js';

const MONUMENT = 'n1029463448';
const STOP_FENCES = ['w530901679', 'w530124270', 'w530124269'];

function monument(K, winter) {
  const { ctx, P, M, svc } = K;
  const site = MONUMENTS.find(row => row.id === MONUMENT);
  if (!site) return;
  const { x, z } = site;
  const rotation = GORKY.rot;
  const granite = M.granitePink, bronze = figureMats(ctx).keys('bronze','bronze');
  const grit = winter ? M.grit : ctx.mat.toon('#fff',{name:'gorkovskaya-brick-grit',map:ctx.tex.draw(128,128,(g,w,h) => {
    g.fillStyle='#aa6848'; g.fillRect(0,0,w,h);
    const r=ctx.rng('gorkovskaya-brick-grit');
    const colours=['#9f5639','#ba7552','#ac6041','#c18a61'];
    for(let i=0;i<1300;i++) {
      g.fillStyle=colours[i%colours.length];
      g.fillRect(r()*w,r()*h,1+r()*1.3,1+r()*1.2);
    }
  },{key:'gorkovskaya-brick-grit',repeat:[1,1]})});
  // The terra-cotta gravel stays inside the triangular public island.
  P.cap(grit, [[-1773,-2707.2],[-1768.8,-2717],[-1763,-2723.4],[-1754.7,-2727.3],[-1747.5,-2714.4],[-1743.2,-2700.8],[-1744.8,-2697.7],[-1758.5,-2701.6]], .139, true, 1.8);
  P.push(x, .12, z, rotation);
  P.box(M.granitePinkD, -4.05, 4.05, 0, .22, -2.95, 2.95, 'b', 1.3);
  P.box(granite, -3.49, 3.49, .22, .45, -2.46, 2.46, 'b', 1.25);
  P.box(granite, -1.02, 1.02, .45, 2.75, -.77, .77, 'b', 1.3);
  if (winter) for (const [w, d, y] of [[4.05,2.95,.22],[3.49,2.46,.45]]) {
    P.box(M.col('#d9e3e7'), -w+.055, w-.055, y, y+.034, -d+.055, d-.055, 'b');
  }
  P.quad(M.sign('gorky-pedestal', 384, 96, ['М. ГОРЬКОМУ'], { bg: '#83635b', fg: '#3c3430', pad: .24 }),
    [-.72,.8,.776],[.72,.8,.776],[.72,1.14,.776],[-.72,1.14,.776],[0,0,1]);
  const scale = 2.59;
  gorkyFigure().place(P, bronze, 0, 2.75, 0, 0, scale);
  const hx = -.34*scale, hy = 2.75+.78*scale, hz = .06*scale;
  P.cyl(bronze.main,[hx-.02,hy,hz],[hx-.1,hy,hz],.4,.4,14);
  P.cyl(bronze.main,[hx-.1,hy,hz],[hx-.39,hy,hz],.23,.20,12);
  P.pop();
  ctx.physics.addWalkBox(x,z,8.1,5.9,rotation,.34,0);
  ctx.physics.addWalkBox(x,z,6.98,4.92,rotation,.57,.34);
  ctx.physics.addBox(x,z,2.04,1.54,rotation,.57,7.47);
  svc.monuments.push({ id: MONUMENT, name: 'Памятник Максиму Горькому', x, z, h: 7.47 });
  const c=Math.cos(rotation), s=Math.sin(rotation), net=ctx.services.streets?.net;
  const spruces=[[-4.5,-4.1,.98],[4.3,-4.1,1.03],[5.3,-.2,.72]].map(([u,v,scale])=>({
    x:x+u*c+v*s,z:z-u*s+v*c,fam:'spruceA',s:scale,y:.14,yaw:u,
  })).filter(tree=>net ? net.cover(tree.x,tree.z,{}) < -1 : !ctx.L.isOnRoad(tree.x,tree.z,1));
  plantTrees(K,spruces,'gorkovskaya-blue-spruces');

  const pots = [[-1760.8,-2705.4],[-1757.2,-2704.4],[-1753.6,-2703.3]];
  const spots = pots.map(([x, z]) => ({ x, z, y: .14 }));
  const bowl = new THREE.LatheGeometry([
    new THREE.Vector2(.29,0), new THREE.Vector2(.47,.11), new THREE.Vector2(.62,.42),
    new THREE.Vector2(.63,.49), new THREE.Vector2(.54,.49), new THREE.Vector2(.48,.37),
  ], 14);
  const soil = new THREE.CylinderGeometry(.55,.55,.055,14).translate(0,.438,0);
  const parts = [
    { geo: bowl, mat: M.granitePinkD },
    { geo: soil, mat: M.col(winter ? '#e5edef' : '#40562d') },
  ];
  if (!winter) {
    const flower = new THREE.IcosahedronGeometry(.135,1).scale(1,.65,1);
    for (const [i, color] of ['#bf4f40','#e68a5e','#f2d6a5'].entries()) {
      parts.push({ geo: flower, mat: M.col(color), place: spot => Array.from({ length: 5 }, (_, j) => {
        const a = (j * 3 + i) * Math.PI * 2 / 15;
        return new THREE.Matrix4().makeTranslation(spot.x + Math.cos(a)*.37, spot.y + .53 + .06*Math.sin(j+i), spot.z + Math.sin(a)*.37);
      }) });
    }
  }
  const items = spots.map(spot => ctx.physics.addCylinder(spot.x, spot.z, .63, spot.y, spot.y+.49));
  knockInstances(ctx, { name: 'gorkovskaya-flower-bowls', spots, items, parts, far: 145,
    rec: () => ({ kind: 'pot', mass: 100, r: .63, h: .49 }) });
}

function busShelter({ ctx, M, svc }, winter) {
  const stop = BUS_STOPS.find(b => b.id === 'n5152372844');
  if (!stop) return;
  const yaw = -.294, c = Math.cos(yaw), s = Math.sin(yaw);
  const shelter = [-.1,.5,1.1,1.7,2.3].map(offset => ({
    x:stop.x-s*offset, z:stop.z-c*offset, y:.14, rotY:yaw,
  })).find(({x,z}) => [-2.5,0,2.5].every(u => [-.88,.88].every(v =>
    ctx.services.streets?.net?.cover(x+u*c+v*s,z-u*s+v*c,{}) < -.62)));
  if (!shelter) return;
  const p = new Parts(), iron = M.col('#48514d');
  const glass = ctx.mat.toon('#9db0a6',{name:'gorkovskaya-shelter-glass',transparent:true,opacity:.27,depthWrite:false,side:THREE.DoubleSide});
  for (const x of [-2.27,0,2.27]) {
    p.box(iron,x-.038,x+.038,0,2.38,-.72,-.63);
    p.box(iron,x-.035,x+.035,0,2.35,.61,.68);
  }
  p.quad(glass,[-2.25,.25,-.68],[2.25,.25,-.68],[2.25,2.29,-.68],[-2.25,2.29,-.68],[0,0,1]);
  p.quad(glass,[-2.27,.26,-.65],[-2.27,.26,.61],[-2.27,2.22,.61],[-2.27,2.22,-.65],[1,0,0]);
  p.box(M.col('#566051'),1.47,2.25,.18,2.25,-.66,-.59);
  const board = M.sign('gorkovskaya-bus-notice',192,256,['ГОРЬКОВСКАЯ','ГОРОДСКОЙ','ТРАНСПОРТ'],{bg:'#dfdcc6',fg:'#33423f',pad:.19});
  p.quad(board,[1.52,.62,-.583],[2.2,.62,-.583],[2.2,2.15,-.583],[1.52,2.15,-.583],[0,0,1]);
  for (const x of [-1.51,1.0]) p.box(iron,x-.035,x+.035,0,.47,-.51,-.14);
  for (const v of [-.54,-.42,-.30,-.18]) p.box(M.wood,-1.62,1.12,.46,.51,v,v+.086);
  for (let i=0;i<8;i++) {
    const a=-.9+i*.225,b=a+.225;
    const y = v => 2.67 - .22*(v/.9)**2;
    p.quad(winter?M.col('#dce5e8'):iron,[-2.45,y(a),a],[2.45,y(a),a],[2.45,y(b),b],[-2.45,y(b),b],[0,1,0]);
    p.quad(iron,[-2.45,y(a)-.053,a],[-2.45,y(b)-.053,b],[2.45,y(b)-.053,b],[2.45,y(a)-.053,a],[0,-1,0]);
  }
  const { x, z, y } = shelter;
  const items = [ctx.physics.addBox(x-s*.69,z-c*.69,4.62,.115,yaw,0,2.4),
    ctx.physics.addBox(x-2.27*c,z+2.27*s,.11,1.4,yaw,0,2.38)];
  const geometry = p.build(new THREE.Group());
  knockInstances(ctx,{name:'gorkovskaya-bus-shelter',spots:[shelter],items:[items],far:165,
    parts:geometry.map(({geometry:geo,material:mat})=>({geo,mat,noOutline:mat===glass,shadow:mat!==glass})),
    rec:{kind:'fence',mass:160,w:4.7,d:1.55,h:2.55,anchored:16,hitK:.4,metal:true}});
  svc.busShelter = {x,y,z};
}

function streetFences({ ctx, M, svc }) {
  const net = ctx.services.streets?.net;
  const clear = (x, z) => net ? net.cover(x,z,{}) < -.62 : !ctx.L.isOnRoad(x,z,.62);
  const bays = BARRIERS.filter(row => STOP_FENCES.includes(row.id)).flatMap(({ pts }) => {
    const spans = [];
    for (let i=0; i+3<pts.length; i+=2) spans.push(...splitBays(pts[i],pts[i+1],pts[i+2],pts[i+3],2.65,{ y:.12 }));
    return spans.filter(b => [0,.25,.5,.75,1].every(t => clear(b.x0+(b.x1-b.x0)*t,b.z0+(b.z1-b.z0)*t)));
  });
  const mat = M.col('#6f7574');
  const brace = side => new THREE.BoxGeometry(1.2,.026,.034).rotateZ(side*.6).translate(.5,.55,0);
  const rails = knockBays(ctx, { name: 'gorkovskaya-tram-railings', bays, far: 180,
    parts: [
      { geo: unitBox(.89,.94,-.028,.028), mat, stretch:true },
      { geo: unitBox(.19,.23,-.025,.025), mat, stretch:true },
      ...[-1,1].map(side => ({ geo:brace(side), mat, stretch:true, inset:.025 })),
      { geo: new THREE.BoxGeometry(.061,.95,.064).translate(0,.475,0), mat, at:'start' },
      { geo: new THREE.BoxGeometry(.061,.95,.064).translate(0,.475,0), mat, at:'end', when: b => b.last },
    ],
    collider: { y0:0, y1:1.04, thick:.13 },
    rec: { kind:'fence', mass:54, h:.94, anchored:11, hitK:.5, metal:true },
  });
  svc.fences.push(...rails.items);
}

function pedestrianPassage({ ctx, P, M, svc }, winter) {
  const { x, z, length, axis, width, flight, opening, depth, steps } = passage;
  const ph = ctx.physics, half = width / 2;
  const granite = M.col('#4e5053'), tread = M.col('#9a9790'), edge = M.col('#c0bab1');
  const liner = M.col('#8a8480'), tile = M.col('#b5aaa0');
  const ceiling = M.col('#64645e'), seam = M.col('#4e514e');
  const wallBays = [];
  const bay = (u0,v0,u1,v1) => {
    const a=passagePoint(u0,v0), b=passagePoint(u1,v1);
    wallBays.push(...splitBays(a.x,a.z,b.x,b.z,2.5));
  };
  for (const hole of passageHoles) ph.addHole(hole.x,hole.z,hole.w,hole.d,hole.rotY);
  P.push(x,0,z,axis);
  for (const reverse of [false,true]) {
    const from = s => reverse ? length-s : s;
    const depthAt = i => -depth * i / steps;
    for (let i=0; i<steps; i++) {
      const a = from(i*flight/steps), b = from((i+1)*flight/steps), y = depthAt(i+1);
      const low = Math.min(a,b), high = Math.max(a,b);
      const strip = Math.sign(b-a)*.045;
      P.box(tread,-half,half,y-.12,y,low,high,'b');
      P.quad(edge,[-half,y+.002,a], [half,y+.002,a], [half,y+.002,a+strip], [-half,y+.002,a+strip],[0,1,0]);
      P.quad(liner,[-half,y,a],[-half,depthAt(i),a],[half,depthAt(i),a],[half,y,a],[0,0,reverse?-1:1]);
    }
    const centre = passagePoint(0,from(flight/2));
    ph.addStairs(centre.x,centre.z,width,flight,axis+(reverse?Math.PI:0),0,-depth,steps);
    for (const side of [-1,1]) {
      bay(side*(half+.18),from(0),side*(half+.18),from(opening));
      const u = side*(half-.13);
      P.cyl(M.steel,[u,.65,from(.28)],[u,-depth+.85,from(flight)],.032,.032,8);
      for (let i=1; i<=3; i++) {
        const v=flight*i/4, y=.645+(-depth+.205)*i/4;
        P.cyl(M.steel,[u,y,from(v)],[side*half,y-.14,from(v)],.026,.026,6);
      }
    }
    bay(-half-.18,from(opening),half+.18,from(opening));
    const face = reverse ? -1 : 1;
    const sign = M.sign('gorkovskaya-passage', 384, 96, ['М · Подземный переход'], { bg:'#204777', fg:'#fff', pad:.15 });
    P.quad(sign,[-.89,.36,from(opening)+.18*face],[.89,.36,from(opening)+.18*face],
      [.89,.63,from(opening)+.18*face],[-.89,.63,from(opening)+.18*face],[0,0,face]);
  }
  const middle = passagePoint(0,length/2);
  P.box(tread,-half,half,-depth-.17,-depth,flight,length-flight,'b');
  ph.addWalkBox(middle.x,middle.z,width,length-2*flight,axis,-depth,-depth-.17);
  // The slab overlaps the walls. Its opaque downward face must be present in
  // the mesh because the street and terrain above are only drawn from outside.
  P.box(ceiling,-half-.12,half+.12,-.19,-.05,opening,length-opening);
  ph.addWalkBox(middle.x,middle.z,width,length-2*opening,axis,0,-.19);
  for (const side of [-1,1]) {
    const a = Math.min(side*half,side*(half+.24)), b = Math.max(side*half,side*(half+.24));
    P.box(tile,a,b,-depth-.17,.04,0,length,'b',1.8);
    const wall = passagePoint(side*(half+.12),length/2);
    ph.addBox(wall.x,wall.z,.24,length,axis,-depth-.17,.04);
  }
  for (let v=opening+1; v<length-opening-.13; v+=3.5) {
    P.box(seam,-half,half,-.195,-.188,v-.02,v+.02);
    P.box(seam,-.63,.63,-.245,-.19,v-.13,v+.13);
    P.box(M.lampGlobe,-.53,.53,-.25,-.241,v-.075,v+.075);
  }
  P.pop();

  const parts = [
    { geo:unitBox(.015,.68,-.18,.18), mat:granite, stretch:true },
    { geo:unitBox(.68,.75,-.205,.205), mat:liner, stretch:true },
  ];
  if(winter) parts.push({ geo:unitBox(.75,.777,-.16,.16), mat:M.col('#dce5e8'), stretch:true });
  const guard = knockBays(ctx, { name:'gorkovskaya-underpass-parapets', bays:wallBays, parts, far:190,
    collider:{ y0:0, y1:.75, thick:.39 }, rec:{ kind:'parapet', mass:220, h:.75, anchored:20, hitK:.25 } });
  svc.fences.push(...guard.items);
  svc.pedestrianPassage = passage;
}

export function buildGorkovskayaSquare(K) {
  const winter = K.ctx.season === 'winter';
  monument(K,winter);
  busShelter(K,winter);
  streetFences(K);
  pedestrianPassage(K,winter);
}

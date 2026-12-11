// Public pedestrian passage under Kronverksky Prospekt, from OSM stairways
// w85416497 and w40016830 and the connecting way w40016781.
const x = -1789.8, z = -2675.1;
const endX = -1776.2, endZ = -2716.4;
const length = Math.hypot(endX - x, endZ - z);
const axis = Math.atan2(endX - x, endZ - z);
const width = 5.85, flight = 10.1, opening = 7.1, depth = 3.8, steps = 25;

export const passage = { x, z, length, axis, width, flight, opening, depth, steps };

export function passagePoint(u, v) {
  const c = Math.cos(axis), s = Math.sin(axis);
  return { x: x + c * u + s * v, z: z - s * u + c * v };
}

export const passageHoles = [opening / 2, length - opening / 2].map((v, i) => ({
  id: `gorkovskaya-passage-${i + 1}`, kind: 'stairs', ...passagePoint(0, v), w: width, d: opening, rotY: axis,
}));

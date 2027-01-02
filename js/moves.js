// How bodies move: tackles, falls, jukes, stop and go, catches, throws, dives and kicks. Loads after field.js, extras.js and special.js.
// Nothing here changes how a play turns out. It watches what the play does and picks the picture for it, without using random numbers.
//
// A move is a few key poses [when 0 to 1, pose]; the frames in between are worked out and drawn the first time they are needed.
// Pose: rot = whole body turned about the hip in degrees (90 is flat on his face, -90 flat on his back), up = height off the grass,
// flip = facing the other way, and q, d, n, l1, l2, a1, a2, b as in man() in js/art.js. The lowest point always rests on the grass.
const KICK_T = .42; // seconds from the last tap until the foot meets the ball
const TUCK = { a1: [-1, 2, 2, 3], b: [9, 9] }, REACH = { a1: [2, -1, 5, -2], a2: [2, -2, 5, -3] }, FLAT = { rot: 90, l1: [-1, 2, -2, 5], l2: [1, 2, 1, 5] };
const stride = (t, o) => ({ l1: gait(t), l2: gait(t + Math.PI), ...o });
const MOVES = {
  // the man going down with the ball
  wrapped: { n: 12, k: [[0, stride(1, { ...TUCK, q: 1, rot: 4 })], [.22, { ...TUCK, q: 2, d: 1, rot: 16, l1: [-2, 2, -4, 4], l2: [2, 1, 1, 4], a2: [2, 0, 4, 1] }], [.5, { ...TUCK, rot: 58, up: 1, l1: [-2, 2, -4, 3], l2: [0, 2, -2, 4], a2: [2, -1, 4, -2] }], [.72, { ...FLAT, ...TUCK, a2: [2, -1, 4, -3] }], [.84, { ...FLAT, ...TUCK, rot: 84, up: 1, l1: [-1, 2, -4, 3], a2: [2, -1, 4, -3] }], [1, { ...FLAT, ...TUCK, a2: [2, -1, 4, -3] }]] },
  tripped: { n: 12, k: [[0, stride(1, { ...TUCK, q: 1, rot: 8 })], [.2, { ...TUCK, q: 2, rot: 26, l1: [-3, 1, -5, 2], l2: [-2, 2, -4, 4], a2: [2, 1, 5, 2] }], [.48, { ...TUCK, rot: 62, up: 4, l1: [-2, 2, -4, 4], l2: [-1, 2, -3, 5], a2: [2, -2, 4, -4] }], [.7, { ...FLAT, ...TUCK, a2: [2, -2, 3, -5] }], [.82, { ...FLAT, ...TUCK, rot: 85, up: 1, l1: [-2, 1, -5, 1], a2: [2, -2, 3, -5] }], [1, { ...FLAT, ...TUCK, a2: [2, -2, 3, -5] }]] },
  blasted: { n: 12, k: [[0, stride(1, { ...TUCK, q: 1 })], [.16, { ...TUCK, q: 2, rot: -16, l1: [3, 1, 5, 2], l2: [2, 1, 4, 3], a2: [3, 0, 5, 1] }], [.44, { ...TUCK, rot: -55, up: 5, l1: [3, 1, 6, 1], l2: [2, 1, 4, 2], a2: [3, -1, 5, -2] }], [.66, { ...TUCK, rot: -90, l1: [2, 1, 4, 3], l2: [1, 2, 2, 5], a2: [2, -1, 4, -3] }], [.8, { ...TUCK, rot: -84, up: 1, l1: [3, 1, 5, 2], l2: [1, 2, 1, 5], a2: [1, -2, 2, -5] }], [1, { ...TUCK, rot: -90, l1: [2, 1, 1, 4], l2: [1, 2, 1, 5], a2: [1, -2, 2, -5] }]] },
  spun: { n: 14, k: [[0, stride(1, { ...TUCK, q: 1, rot: 4 })], [.18, { ...TUCK, d: 1, rot: 14, l1: [-2, 2, -4, 4], l2: [2, 2, 3, 4], a2: [3, 0, 5, -1] }], [.19, { ...TUCK, flip: 1, d: 1, rot: -14, l1: [-2, 2, -3, 5], l2: [2, 2, 3, 4], a2: [3, -1, 5, -2] }], [.46, { ...TUCK, flip: 1, d: 1, rot: -28, l1: [2, 1, 4, 3], l2: [1, 2, 0, 5], a2: [2, -1, 4, -3] }], [.72, { ...TUCK, flip: 1, rot: -90, l1: [2, 1, 4, 2], l2: [1, 2, 2, 5], a2: [2, -1, 4, -3] }], [.85, { ...TUCK, flip: 1, rot: -85, up: 1, l1: [2, 1, 4, 3], l2: [1, 2, 2, 5], a2: [1, -2, 2, -5] }], [1, { ...TUCK, flip: 1, rot: -90, l1: [2, 1, 2, 4], l2: [1, 2, 1, 5], a2: [1, -2, 2, -5] }]] },
  dragged: { n: 16, k: [[0, stride(.8, { ...TUCK, q: 2, rot: 10 })], [.18, stride(2.6, { ...TUCK, q: 2, d: 1, rot: 18 })], [.36, stride(4.4, { ...TUCK, q: 2, d: 1, rot: 24 })], [.54, stride(6.2, { ...TUCK, q: 2, d: 1, rot: 34, a2: [2, 1, 5, 2] })], [.76, { ...FLAT, ...TUCK, rot: 74, a2: [2, -2, 3, -5] }], [.86, { ...FLAT, ...TUCK, a2: [2, -2, 3, -5] }], [1, { ...FLAT, ...TUCK, a2: [2, -2, 3, -5] }]] },
  // the man bringing him down
  wrap: { n: 12, k: [[0, stride(1, { q: 2, rot: 10, a1: [3, 0, 6, 0], a2: [3, -1, 6, -1] })], [.22, { q: 2, d: 2, rot: 26, l1: [-2, 1, -4, 3], l2: [1, 1, 0, 3], a1: [3, 0, 5, 1], a2: [3, -1, 5, 0] }], [.5, { q: 1, rot: 60, l1: [-2, 2, -4, 4], l2: [0, 2, -2, 5], a1: [3, 0, 5, 0], a2: [3, -1, 5, -1] }], [.74, { ...FLAT, rot: 86, a1: [2, -1, 3, -3], a2: [3, -1, 4, -3] }], [1, { ...FLAT, rot: 88, l1: [-1, 2, -3, 4], a1: [2, -1, 3, -3], a2: [3, -1, 4, -3] }]] },
  ankles: { n: 12, k: [[0, { q: 2, rot: 34, l1: [-2, 2, -4, 4], l2: [0, 2, -2, 5], ...REACH }], [.24, { rot: 72, up: 3, l1: [-1, 2, -3, 4], l2: [0, 2, -1, 5], a1: [4, -2, 6, -7], a2: [2, -3, 4, -6] }], [.46, { ...FLAT, a1: [4, -2, 6, -8], a2: [2, -3, 3, -9] }], [.6, { ...FLAT, rot: 87, l1: [-2, 2, -4, 3], a1: [4, -2, 6, -8], a2: [2, -3, 3, -9] }], [1, { ...FLAT, a1: [4, -2, 6, -8], a2: [2, -3, 3, -9] }]] },
  blast: { n: 12, k: [[0, stride(1, { q: 3, n: 1, rot: 16, a1: [2, 1, 4, 1], a2: [2, 1, 4, 0] })], [.16, { q: 3, n: 1, rot: 30, l1: [-3, 2, -5, 4], l2: [0, 2, -2, 5], a1: [3, 0, 5, 1], a2: [3, 0, 5, 0] }], [.46, { q: 2, rot: 52, up: 3, l1: [-2, 2, -4, 4], l2: [0, 2, -2, 5], a1: [3, 0, 5, 0], a2: [3, -1, 5, -1] }], [.7, { ...FLAT, rot: 80, up: 3, a1: [2, 0, 3, -2], a2: [3, -1, 4, -3] }], [1, { rot: 78, up: 3, l1: [-1, 2, -3, 4], l2: [1, 2, 0, 5], a1: [2, 0, 3, -2], a2: [3, -1, 4, -3] }]] },
  hang: { n: 14, k: [[0, stride(1, { q: 2, rot: 14, a1: [3, 0, 6, 0], a2: [3, -1, 6, -1] })], [.2, { q: 2, rot: 34, l1: [-2, 2, -3, 5], l2: [-1, 2, -3, 5], a1: [3, 0, 5, 0], a2: [3, -1, 5, -1] }], [.54, { q: 2, rot: 48, l1: [-1, 2, -3, 5], l2: [-2, 2, -4, 5], a1: [3, 0, 5, -1], a2: [3, -1, 5, -2] }], [.8, { ...FLAT, a1: [2, -1, 3, -4], a2: [3, -1, 4, -4] }], [1, { ...FLAT, a1: [2, -1, 3, -4], a2: [3, -1, 4, -4] }]] },
  // beaten: a defender who bit on a move or bounced off, and a blocker knocked over
  lunge: { n: 12, k: [[0, stride(1, { q: 2, rot: 18, ...REACH })], [.2, { q: 1, rot: 50, up: 3, l1: [-2, 2, -4, 3], l2: [-1, 2, -2, 5], a1: [2, -1, 4, -4], a2: [2, -2, 5, -4] }], [.44, { ...FLAT, rot: 78, up: 2, a1: [4, -2, 6, -8], a2: [2, -3, 3, -9] }], [.58, { ...FLAT, a1: [4, -2, 6, -8], a2: [2, -3, 3, -9] }], [.76, { ...FLAT, rot: 88, l1: [-2, 2, -5, 2], a1: [4, -2, 6, -8], a2: [2, -3, 3, -9] }], [1, { ...FLAT, rot: 86, a1: [1, -1, 2, -3], a2: [2, -1, 3, -3] }]] },
  slip: { n: 12, k: [[0, stride(1, { q: 1, rot: 2 })], [.2, { d: 2, rot: -10, l1: [-3, 1, -5, 3], l2: [3, 1, 6, 2], a1: [-3, -1, -5, -2], a2: [3, -1, 5, -3] }], [.42, { rot: -34, l1: [2, 0, 5, 1], l2: [3, 1, 6, 2], a1: [-3, 0, -5, 1], a2: [2, -2, 4, -4] }], [.62, { rot: -58, up: 1, l1: [3, 0, 6, 0], l2: [3, 1, 6, 2], a1: [-2, 1, -4, 3], a2: [2, -1, 4, -3] }], [1, { rot: -52, l1: [3, 1, 5, 3], l2: [3, 1, 6, 3], a1: [-2, 1, -4, 3], a2: [2, 0, 4, 1] }]] },
  floored: { n: 12, k: [[0, { q: 1, rot: 8, a1: [2, 0, 4, 0], a2: [2, 0, 4, -1] }], [.25, { rot: -20, l1: [2, 1, 4, 3], l2: [1, 2, 2, 5], a1: [2, -1, 4, -3], a2: [2, -2, 3, -4] }], [.55, { rot: -64, up: 2, l1: [3, 1, 6, 1], l2: [2, 1, 4, 3], a1: [1, -2, 1, -5], a2: [2, -2, 4, -4] }], [.74, { rot: -90, l1: [2, 1, 4, 2], l2: [1, 2, 2, 5], a1: [0, -2, 0, -5], a2: [1, -2, 2, -5] }], [.86, { rot: -84, up: 1, l1: [2, 1, 4, 3], l2: [1, 2, 2, 5], a1: [0, -2, 0, -5], a2: [1, -2, 2, -5] }], [1, { rot: -90, l1: [2, 1, 2, 4], l2: [1, 2, 1, 5], a1: [0, -2, 0, -5], a2: [1, -2, 2, -5] }]] },
  rise: { n: 9, k: [[0, { ...FLAT, rot: 86, a1: [1, -1, 2, -3], a2: [2, -1, 3, -3] }], [.35, { rot: 56, l1: [2, 1, 1, 4], l2: [1, 1, -2, 2], a1: [3, 0, 6, -1], a2: [3, 0, 6, 0] }], [.7, { q: 2, d: 2, rot: 18, l1: [2, 1, 1, 3], l2: [-1, 2, -3, 3], a1: [1, 2, 3, 4], a2: [2, 1, 4, 3] }], [1, stride(1, { q: 1, rot: 4 })]] },
  situp: { n: 9, k: [[0, { rot: -86, l1: [2, 1, 2, 4], l2: [1, 2, 1, 5], a1: [0, -2, 0, -5], a2: [1, -2, 2, -5] }], [.4, { rot: -44, l1: [3, 1, 4, 4], l2: [2, 1, 5, 2], a1: [-2, 1, -3, 3], a2: [3, 0, 5, 0] }], [.75, { q: 2, d: 2, rot: 6, l1: [2, 1, 1, 3], l2: [0, 2, -2, 3], a1: [-1, 2, 0, 4], a2: [2, 1, 4, 2] }], [1, stride(1, { q: 1 })]] },
  // moves with the ball. He sinks and plants, springs across, lands wide and is running again
  cutup: { n: 10, k: [[0, stride(1, { ...TUCK, q: 1, rot: 4 })], [.16, { ...TUCK, d: 3, rot: -8, l1: [2, 1, 4, 3], l2: [0, 2, -2, 3], a2: [3, 0, 5, -1] }], [.42, { ...TUCK, q: 1, up: 3, rot: -26, l1: [-2, 2, -4, 4], l2: [2, 1, 1, 3], a2: [3, -1, 5, -3] }], [.68, { ...TUCK, d: 2, rot: -10, l1: [-2, 1, -4, 3], l2: [2, 1, 4, 3], a2: [2, 1, 5, 1] }], [1, stride(2, { ...TUCK, q: 2, rot: 12 })]] },
  cutdown: { n: 10, k: [[0, stride(1, { ...TUCK, q: 1, rot: 4 })], [.16, { ...TUCK, d: 3, rot: -4, l1: [-2, 1, -4, 3], l2: [2, 1, 4, 3], a2: [2, 0, 4, -2] }], [.42, { ...TUCK, q: 2, up: 3, rot: 30, l1: [2, 1, 2, 4], l2: [-2, 2, -5, 3], a2: [-1, 1, -3, 2] }], [.68, { ...TUCK, q: 1, d: 2, rot: 16, l1: [2, 1, 4, 3], l2: [-2, 1, -4, 3], a2: [1, 2, 3, 4] }], [1, stride(5, { ...TUCK, q: 2, rot: 10 })]] },
  // the hesi: brakes (0 to .4), feet chop in place (.4 to .6), then he explodes out of it
  hesi: { n: 20, k: [[0, stride(1, { ...TUCK, q: 1, rot: 4 })], [.14, { ...TUCK, d: 1, rot: -12, l1: [3, 1, 5, 3], l2: [-1, 2, -2, 5], a2: [3, 0, 5, -1] }], [.3, { ...TUCK, d: 3, rot: -18, l1: [3, 1, 6, 2], l2: [0, 2, -1, 3], a2: [3, 1, 6, 1] }], [.42, { ...TUCK, q: 1, d: 2, l1: [2, 1, 3, 3], l2: [0, 1, 0, 2], a2: [2, 2, 5, 2] }], [.5, { ...TUCK, q: 1, d: 2, n: 1, l1: [1, 1, 1, 2], l2: [2, 1, 3, 3], a2: [2, 1, 4, 0] }], [.58, { ...TUCK, q: 1, d: 2, rot: 4, l1: [-1, 2, -2, 3], l2: [1, 1, 1, 2], a2: [2, 2, 4, 3] }], [.72, { ...TUCK, q: 2, d: 1, rot: 24, l1: [-2, 2, -5, 4], l2: [2, 1, 2, 3], a2: [2, 1, 5, 2] }], [.88, { ...TUCK, q: 2, rot: 18, l1: [2, 1, 1, 3], l2: [-2, 2, -5, 3], a2: [-1, 2, -3, 3] }], [1, stride(1, { ...TUCK, q: 2, rot: 10 })]] },
  truck: { n: 10, k: [[0, stride(1, { ...TUCK, q: 2, rot: 8 })], [.2, { ...TUCK, q: 3, d: 2, n: 1, rot: 22, l1: [-2, 2, -5, 3], l2: [2, 1, 2, 3], a2: [3, 1, 5, 0] }], [.45, { ...TUCK, q: 1, d: 1, rot: -8, l1: [2, 1, 4, 3], l2: [-1, 2, -3, 4], a2: [3, -1, 6, -2] }], [.7, { ...TUCK, q: 2, d: 1, rot: 24, l1: [-2, 2, -4, 4], l2: [2, 1, 3, 3], a2: [3, 1, 5, 3] }], [1, stride(1, { ...TUCK, q: 1, rot: 6 })]] },
  dive: { n: 14, k: [[0, stride(1, { ...TUCK, q: 2, rot: 14 })], [.14, { q: 3, d: 2, rot: 30, l1: [-2, 2, -5, 3], l2: [1, 1, 0, 3], a1: [2, 1, 5, 0], a2: [2, 1, 5, 0], b: [12, 8] }], [.34, { q: 1, rot: 62, up: 6, l1: [-2, 2, -4, 4], l2: [-1, 2, -3, 4], a1: [3, -2, 6, -6], a2: [2, -3, 2, -9], b: [12, -1] }], [.62, { ...FLAT, rot: 84, up: 5, a1: [4, -2, 6, -8], a2: [2, -3, 2, -9], b: [12, -3] }], [.8, { ...FLAT, rot: 92, a1: [4, -2, 6, -8], a2: [2, -3, 2, -9], b: [12, -3] }], [.9, { ...FLAT, rot: 88, l1: [-2, 2, -5, 2], l2: [0, 2, -2, 4], a1: [4, -2, 6, -8], a2: [2, -3, 2, -9], b: [12, -3] }], [1, { ...FLAT, a1: [4, -2, 6, -8], a2: [2, -3, 2, -9], b: [12, -3] }]] },
  // passing and catching
  throw: { n: 10, k: [[0, { l1: [-2, 2, -3, 5], l2: [2, 2, 3, 5], a1: [-2, -2, -1, -5], a2: [3, 0, 5, 0], b: [5, 0] }], [.18, { q: 1, rot: 4, l1: [-2, 2, -4, 5], l2: [2, 2, 3, 5], a1: [1, -3, 3, -6], a2: [2, 1, 3, 2] }], [.42, { q: 1, rot: 12, l1: [-1, 2, -3, 5], l2: [2, 2, 3, 5], a1: [3, -1, 7, -1], a2: [0, 2, -1, 4] }], [.7, { q: 2, rot: 14, l1: [1, 1, 0, 4], l2: [1, 2, 2, 5], a1: [2, 2, 5, 4], a2: [-1, 2, -2, 3] }], [1, { q: 1, l1: [1, 2, 2, 5], l2: [0, 2, 0, 5], a1: [1, 2, 2, 4], a2: [0, 2, 1, 4] }]] },
  give: { n: 6, k: [[0, { q: 1, d: 1, l1: [-2, 2, -3, 4], l2: [2, 2, 3, 4], a1: [2, 1, 5, 1], a2: [2, 1, 5, 2] }], [.5, { q: 2, d: 1, rot: 8, l1: [-2, 2, -3, 4], l2: [2, 2, 3, 4], a1: [3, 1, 6, 1], a2: [2, 1, 5, 2] }], [1, { q: 1, a1: [1, 2, 2, 4], a2: [0, 2, 1, 4] }]] },
  swat: { n: 10, k: [[0, stride(1, { q: 1 })], [.2, { d: 2, l1: [-1, 1, -2, 3], l2: [2, 1, 1, 3], a1: [-1, 2, -2, 4], a2: [1, 1, 2, 3] }], [.45, { up: 6, rot: 6, l1: [-1, 2, -3, 4], l2: [1, 2, 0, 5], a1: [4, -2, 6, -9], a2: [2, -2, 4, -5] }], [.6, { up: 5, rot: 10, l1: [-1, 2, -3, 4], l2: [1, 2, 1, 5], a1: [3, -2, 6, -3], a2: [2, -1, 4, -3] }], [.82, { d: 2, rot: 8, l1: [-2, 1, -3, 3], l2: [2, 1, 2, 3], a1: [2, 1, 4, 2], a2: [1, 1, 3, 2] }], [1, stride(2, { q: 1 })]] },
  layout: { n: 12, k: [[0, stride(1, { q: 2, rot: 20, ...REACH })], [.25, { rot: 64, up: 5, l1: [-2, 2, -4, 4], l2: [0, 2, -2, 4], a1: [4, -2, 6, -7], a2: [2, -3, 2, -9] }], [.5, { ...FLAT, rot: 86, up: 3, a1: [4, -2, 6, -8], a2: [2, -3, 2, -9] }], [.64, { ...FLAT, a1: [4, -2, 6, -8], a2: [2, -3, 2, -9] }], [.78, { ...FLAT, rot: 86, up: 1, l1: [-2, 2, -5, 2], a1: [4, -2, 6, -8], a2: [2, -3, 2, -9] }], [1, { ...FLAT, a1: [4, -2, 6, -8], a2: [2, -3, 2, -9] }]] },
  dropped: { n: 10, k: [[0, stride(1, { q: 1, ...REACH })], [.2, { q: 1, l1: [-1, 2, -2, 5], l2: [2, 2, 3, 5], a1: [2, 0, 4, 1], a2: [2, 0, 4, 0] }], [.5, { q: 1, n: 1, a1: [0, -1, 2, -3], a2: [2, 0, 3, -2] }], [.8, { q: 1, n: 1, a1: [0, -1, 2, -3], a2: [2, 0, 3, -2] }], [1, { q: 1, n: 1, a1: [-1, 2, 1, 3], a2: [1, 2, 0, 3] }]] },
  // kicking: the foot meets the ball at .44 in both
  placekick: { n: 20, k: [[0, { a1: [0, 2, 0, 4] }], [.1, { q: 1, rot: 4, l1: [2, 2, 3, 5], l2: [-1, 2, -3, 4], a1: [-1, 2, -2, 3], a2: [2, 1, 3, 3] }], [.2, { q: 1, rot: 6, l1: [-1, 2, -3, 4], l2: [2, 2, 3, 5], a1: [1, 2, 2, 3], a2: [-1, 1, -3, 2] }], [.33, { rot: -8, l1: [-3, 1, -7, 0], l2: [1, 2, 2, 5], a1: [-3, -1, -5, -2], a2: [3, 0, 6, -1] }], [.44, { rot: -10, l1: [2, 2, 5, 4], l2: [0, 2, 0, 5], a1: [-3, 0, -5, 1], a2: [2, 1, 3, 3] }], [.56, { rot: -16, up: 1, l1: [4, -1, 8, -4], l2: [0, 2, -1, 5], a1: [-1, 2, 1, 4], a2: [-1, 1, -4, 1] }], [.68, { rot: -8, up: 3, l1: [4, 0, 7, -1], l2: [0, 2, -1, 4], a1: [0, 2, 2, 3], a2: [2, 0, 4, 0] }], [.82, { q: 1, d: 1, l1: [2, 1, 3, 3], l2: [-1, 2, -2, 4] }], [1, { a1: [0, 2, 1, 4] }]] },
  punt: { n: 20, k: [[0, { d: 1, q: 1, a1: [2, 1, 5, 1], a2: [2, 1, 5, 2], b: [12, 8] }], [.12, { q: 1, rot: 4, l1: [2, 2, 3, 5], l2: [-1, 2, -3, 4], a1: [2, 1, 5, 1], a2: [2, 1, 5, 2], b: [12, 8] }], [.24, { q: 1, rot: 4, l1: [-1, 2, -3, 4], l2: [2, 2, 3, 5], a1: [2, 1, 5, 1], a2: [2, 0, 4, 0], b: [13, 9] }], [.34, { l1: [-3, 1, -6, 1], l2: [1, 2, 2, 5], a1: [-2, 0, -4, -1], a2: [3, 0, 5, -1], b: [14, 13] }], [.4, { rot: -8, l1: [3, 1, 6, 2], l2: [0, 2, 0, 5], a1: [-3, 0, -5, 0], a2: [2, 0, 4, 1], b: [15, 14] }], [.44, { rot: -10, l1: [3, 0, 7, 0], l2: [0, 2, 0, 5], a1: [-3, 0, -5, 0], a2: [2, 0, 4, 1] }], [.56, { rot: -16, up: 1, l1: [4, -3, 7, -8], l2: [0, 2, -1, 5], a1: [-3, -1, -5, -2], a2: [2, 1, 3, 3] }], [.7, { rot: -10, up: 4, l1: [4, -2, 7, -5], l2: [0, 2, -1, 5], a1: [-2, 0, -4, 0], a2: [2, 0, 4, 1] }], [.86, { q: 1, d: 1, l1: [2, 1, 3, 3], l2: [-1, 2, -2, 4] }], [1, { a1: [0, 2, 1, 4] }]] },
  leap: { n: 10, k: [[0, { d: 2, q: 1, l1: [-1, 1, -2, 3], l2: [2, 1, 2, 3], a1: [2, 1, 4, 1], a2: [2, 1, 4, 0] }], [.3, { up: 6, l1: [-1, 2, -2, 5], l2: [1, 2, 0, 5], a1: [-1, -4, -1, -9], a2: [3, -3, 3, -9] }], [.55, { up: 7, l1: [-1, 2, -3, 4], l2: [1, 2, 0, 5], a1: [-1, -4, -1, -9], a2: [3, -3, 3, -9] }], [.82, { d: 2, l1: [-2, 1, -3, 3], l2: [2, 1, 2, 3], a1: [1, -1, 3, -3], a2: [2, -1, 3, -3] }], [1, { q: 1 }]] },
};
MOVES.stretch = { n: MOVES.dive.n, k: MOVES.dive.k.map(([t, o]) => [t, { ...o, b: null }]) }; // the same dive for a ball he does not have yet
// Reaching for the ball and tucking it away without breaking stride: eight steps of the run for each of six stages.
const GRAB = [{ a1: [1, 1, 3, 1], a2: [2, 1, 3, 1] }, { a1: [2, 0, 4, -1], a2: [2, -1, 4, -2] }, { a1: [2, -1, 5, -3], a2: [2, -2, 5, -4] }, { a1: [2, -1, 5, -2], a2: [2, -1, 5, -3], b: [12, 4] }, { a1: [2, 1, 4, 1], a2: [2, 0, 5, 0], b: [11, 7] }, { a1: [0, 2, 3, 3], a2: [2, 1, 4, 2], b: [10, 8] }];
const REST = { q: 0, d: 0, n: 0, rot: 0, up: 0, flip: 0, l1: [-1, 2, -1, 5], l2: [1, 2, 1, 5], a1: [0, 2, 1, 4], a2: [0, 2, 1, 4] };
function moveFrame(name, i) {
  if (name === 'grab') return { ...REST, ...stride(i % 8 / 8 * Math.PI * 2, GRAB[i >> 3]), q: 1, d: i % 4 === 2 ? 1 : 0 };
  const m = MOVES[name], t = i / (m.n - 1), j = Math.max(1, m.k.findIndex(z => z[0] >= t)), [t0, a] = m.k[j - 1], [t1, b] = m.k[j], h = t1 - t0, k = clamp((t - t0) / h, 0, 1), A = { ...REST, ...a }, B = { ...REST, ...b }, o = {};
  // A curve through the key poses, not straight lines between them, so limbs swing and settle. It never overshoots a key, and never runs across a turn around.
  const Z = j > 1 && { ...REST, ...m.k[j - 2][1] }, C = j + 1 < m.k.length && { ...REST, ...m.k[j + 1][1] };
  const lean = (p, x, n, ta, tb, tc) => { if (p == null || n == null) return 0; const l = (x - p) / (tb - ta), r = (n - x) / (tc - tb); return l * r > 0 ? 2 * l * r / (l + r) : 0; };
  const curve = (z, x, y, c) => { const k2 = k * k, k3 = k2 * k, turn = A.flip !== B.flip, m0 = turn || !Z || Z.flip !== A.flip ? 0 : lean(z, x, y, m.k[j - 2][0], t0, t1), m1 = turn || !C || C.flip !== B.flip ? 0 : lean(x, y, c, t0, t1, m.k[j + 1][0]); return (2 * k3 - 3 * k2 + 1) * x + (k3 - 2 * k2 + k) * h * m0 + (3 * k2 - 2 * k3) * y + (k3 - k2) * h * m1; };
  const mid = (n) => Array.isArray(A[n]) ? A[n].map((v, q) => curve(Z ? Z[n]?.[q] : null, v, B[n][q], C ? C[n]?.[q] : null)) : curve(Z ? Z[n] : null, A[n], B[n], C ? C[n] : null);
  for (const n in REST) o[n] = mid(n); o.flip = k < .5 ? A.flip : B.flip; if (A.b && B.b) o.b = A.b.map((v, q) => v + (B.b[q] - v) * k); else if ((k < .5 ? A : B).b) o.b = (A.b || B.b); return o;
}
const DOWN = { wrapped: 'rise', tripped: 'rise', blasted: 'situp', lunge: 'rise', slip: 'situp', floored: 'situp', dive: 'rise' }; // how he gets back up
Object.assign(F, {
  act(e, n, T, o) { e.an = { n, t: 0, T, ...o }; },
  // The kind of tackle, from where the tackler comes and how far the runner still falls forward. Same play, same picture.
  tackleOf() {
    if (this.tk?.at === this.deadAt) return this.tk; const c = this.carrier, d = this.how === 'tackle' || this.how === 'sack' || this.how === 'int' ? this.ents.filter(e => e.sd !== c.sd && (this.how === 'int' ? e.stun > 5 : e.p === this.res.tack)).sort((a, b) => this.dist(a, c) - this.dist(b, c))[0] : null; if (!d) return this.tk = { at: this.deadAt };
    const way = c.sd ? -1 : 1, dx = (d.x - c.x) * way, more = c.fall ? c.fall - c.x : 0, h = (Math.round(c.x * 7) + Math.round(d.y * 5)) % 3;
    const [a, b, T, off] = dx < -.3 ? ['tripped', 'ankles', .55, -17] : more > 1.15 ? ['dragged', 'hang', .78, 6] : Math.abs(d.y - c.y) > .55 && h ? ['spun', 'wrap', .58, 9] : more < .95 && h < 2 ? ['blasted', 'blast', .5, 6] : ['wrapped', 'wrap', .5, 11];
    return this.tk = { at: this.deadAt, c, d, a, b, T, off, way };
  },
  // Notices what has just happened to a man and starts the move that shows it. Replays skip this and use the moves written down with the film.
  watch(e, has, live) {
    const A = e.an, st = this.st;
    if (st === 'dead') {
      if (this.how === 'td' && e === this.carrier && A?.n === 'dive' && A.t >= A.T) this.act(e, 'rise', .35); if (e.over) return; e.over = 1; const k = this.tackleOf(), b = this.ball;
      if (k.d && e === k.c) { if (!(A?.n === 'dive' && A.t > A.T * .4)) this.act(e, k.a, k.T, { hold: 1, face: k.way }); }
      else if (k.d && e === k.d) this.act(e, k.b, k.T, { hold: this.how === 'sack' ? 0 : 1, face: Math.sign(k.off) * -k.way, x0: e.x, y0: e.y, to: k.off });
      else if (this.how === 'inc' && b && b.tgt === e && A?.n !== 'dive') { const m = Math.hypot(e.x - b.tx, e.y - b.ty); if (m > .85 && m < 3.4) this.act(e, 'layout', .6, { hold: 1, face: Math.sign(b.tx - e.x) || e.face, slide: [(b.tx - e.x) * .5, (b.ty - e.y) * .8] }); else if (this.res.drop) this.act(e, 'dropped', .9); }
      return;
    }
    if (st === 'kick') {
      const K = this.K, on = K.ph === 2; if (!on || e.shown) return;
      if (e.r === 'K') { e.shown = 1; this.act(e, K.kind === 'punt' ? 'punt' : 'placekick', KICK_T / .44); } else if (e.sd && e.r === 'DL' && K.t > KICK_T - .1 + Math.abs(e.hy * 7 % 3) * .05) { e.shown = 1; this.act(e, 'leap', .62); }
      return;
    }
    const down = e.stun > .45, bite = e.bite > 0 && live;
    if (e.dive > 0 && !(e.dv > 0)) this.act(e, 'dive', e.dive + .12, { hold: 1, face: st === 'air' ? Math.sign(this.ball.tx - e.x) || e.face : e.face }); e.dv = e.dive; if (A?.n === 'dive' && A.t >= A.T && live) this.act(e, 'rise', .35); // the play went on
    if (down && !e.wasDown) this.act(e, 'floored', .42, { hold: 1 }); else if (!down && e.wasDown) this.act(e, 'situp', .42); e.wasDown = down;
    if (bite && !e.wasBit) this.act(e, this.hes || Math.round(e.x * 9) % 3 ? 'lunge' : 'slip', Math.max(.42, e.bite * .8), { hold: 1 }); else if (!bite && e.wasBit && !down && A) this.act(e, DOWN[A.n] || 'rise', .3); e.wasBit = bite;
    if (e.thr > (e.thw || 0) + .01) this.act(e, this.passing ? 'throw' : 'give', this.passing ? .32 : .26); e.thw = e.thr;
    if (has && live) {
      if (this.cutT > (this.cutW || 0) + .02 && !this.hes) this.act(e, this.cutDir < 0 ? 'cutup' : 'cutdown', clamp((this.jukeDur || .2) + .14, .28, .5));
      if (this.brokeAt != null && this.brokeAt !== this.brokeW) { this.brokeW = this.brokeAt; this.act(e, 'truck', .5); }
      if (this.res.k === 'pass' && this.gotAt !== this.gotW && e !== this.qb) { this.gotW = this.gotAt; this.act(e, 'tuck', .26, { up: e.air || 0 }); } this.cutW = this.cutT;
    }
    if (st === 'air' && e.sd && !e.eng && !down && this.ball && !e.leapt) { const b = this.ball; if (b.tgt && Math.hypot(e.x - b.tx, e.y - b.ty) < 2 && this.ballIn(b.tgt) < .2) { e.leapt = 1; this.act(e, 'swat', .5); } }
  },
  // Seconds until the target can take the ball: sooner than the landing when he goes up for it or comes back to meet it.
  ballIn(e) {
    const b = this.ball, l = b.T - b.t; e.tight = this.def.some(d => !(d.stun > 0) && Math.hypot(d.x - b.tx, d.y - b.ty) < 2);
    return Math.max(0, Math.min(e.tight ? l - b.T * .17 : l, b.slide ? 9 : (Math.hypot(e.x - b.x, e.y - b.y) - .6) / (b.d / b.T + e.spd)));
  },
  // The picture for this moment, or null when he is just running, blocking or standing: { f: frame, x, y: shift in pixels, up: how far off the grass }.
  moving(e, X, Y, has, live, v) {
    if (!this.rp && !LV.watching) { if (this.moveT !== this.t) { this.moveT = this.t; for (const q of this.ents) if (q.an) { q.an.t += this.dt; if (q.an.t >= q.an.T && !q.an.hold) q.an = null; } } this.watch(e, has, live); }
    const pic = (n, i, o = {}) => { const f = e.spr.move(n, i, e.face > 0); return { f, x: 0, y: 0, up: 0, ...o }; }, H = this.hes, A = e.an, leg = Math.floor(e.fx) % 8, b = this.ball;
    if (has && live && H) { const p = H.t < H.stop ? H.t / H.stop * .4 : H.t < H.stop + H.hold ? .4 + (H.t - H.stop) / H.hold * .2 : .6 + Math.min(1, (H.t - H.stop - H.hold) / H.go) * .4; return pic('hesi', Math.round(p * 19)); }
    if (A) {
      const k = clamp(A.t / A.T, 0, 1); if (A.face) e.face = A.face; if (A.n === 'tuck') return pic('grab', leg + 8 * (3 + Math.min(2, Math.floor(k * 3))), { up: Math.round((A.up || 0) * Math.max(0, 1 - k * 2)) });
      const o = {}; if (A.to != null && this.carrier) { const c = this.carrier, q = clamp(A.t / .16, 0, 1), way = c.sd ? -1 : 1; o.x = Math.round((this.sx(c.x) - way * A.to - X) * q + (this.sx(A.x0) - X) * (1 - q)); e.zy = c.y - .01; o.y = -Math.round((this.sy(c.y) - 2 - Y) * q + (this.sy(A.y0) - Y) * (1 - q)); }
      if (A.slide) { const q = 1 - (1 - k) ** 2; o.x = -Math.round(A.slide[0] * q * PXX); o.y = -Math.round(A.slide[1] * q * PXY); }
      return pic(A.n === 'dive' && e !== this.carrier ? 'stretch' : A.n, Math.round(k * (MOVES[A.n].n - 1)), o);
    }
    if (this.st === 'air' && b?.tgt === e) { // hands come up as the ball arrives; he leaves his feet when somebody is on him
      const l = this.ballIn(e); if (l > .3) return null; const up = e.tight ? Math.round(5 * clamp(1 - l / .18, 0, 1)) : 0; e.air = up; return pic('grab', leg + 8 * (l > .2 ? 0 : l > .1 ? 1 : 2), { up });
    }
    if (this.st === 'kick' && e.r === 'PR' && this.K.ph === 2) { const K = this.K, l = KICK_T + K.dur - K.t; if (l < .3 && l > 0) return pic('grab', leg + 8 * (l > .2 ? 0 : l > .1 ? 1 : 2)); if (l <= 0 && l > -.25 && K.ret) return pic('grab', leg + 8 * (l > -.12 ? 4 : 5)); }
    if (this.st === 'kick' && e.r === 'K' && this.K.kind === 'punt' && this.K.ph < 2) return pic('punt', 0);
    return null;
  },
  // ---- the ball off a foot ----
  // Aiming looks at the far end. If that leaves the kicker off the screen, cut back to him for the kick; the view then follows the ball.
  toKicker() { const K = this.K, v = this.wide(); if (this.cam > K.x - 4 || K.cam > K.x - 4) { K.cam = this.cam = clamp(K.x - v * .24, -5, 125 - v); this.camV = 0; } },
  // A place kick tumbles end over end and a punt spirals. s: how far through the turn it is, big: closer to the camera at the top of its flight.
  drawKicked(x, y, s, punt, big) {
    const g = this.g, a = punt ? s : Math.floor(s * 8) / 8 * Math.PI * 2, L = 5 + big, w = 2.6 + big * .5, ca = Math.cos(a), sa = Math.sin(a), n = Math.ceil(L) + 1, put = (gr, k) => { for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const u = i * ca + j * sa, v = -i * sa + j * ca; if ((u / (L + gr)) ** 2 + (v / (w + gr)) ** 2 <= 1) { g.fillStyle = k || (Math.abs(u) < 1.6 && v < 0 && v > -1.6 ? '#ffffff' : v > .8 ? '#8f4820' : '#b8612e'); g.fillRect(x + i, y + j, 1, 1); } } }; put(1, '#2a1408'); put(0);
  },
  // Turf and a puff of white where the foot met the ball.
  thump(x, y) { for (let i = 0; i < 16; i++) { const a = i * 2.4, s = 1.5 + i % 4; this.parts.push({ x: x + .1, y: y + .1, vx: Math.cos(a) * s + 2, vy: -Math.abs(Math.sin(a)) * s * 1.6, g: 12, l: .2 + i % 5 * .06, k: i % 3 ? this.wx === 'snow' ? '#ffffff' : ['#3d7f35', '#8cc872', '#a08c5b'][i % 3] : '#ffffff' }); } this.shake = 1.5; },
  // The flight, with a fading trail: k is 0 to 1 along it, at(k) gives [x, y, height in pixels].
  drawFlight(k, at, turns, punt, peak) {
    const g = this.g; for (let i = 7; i > 0; i--) { const q = k - i * .012; if (q < 0) continue; const [x, y, h] = at(q); g.fillStyle = `rgba(255,255,255,${.42 - i * .05})`; g.fillRect(this.sx(x) - 1, this.sy(y) - Math.round(h) - 1, 3, 2); }
    const [x, y, h] = at(k), [x1, y1, h1] = at(Math.min(1, k + .01)), r = Math.round(3 + h / 40); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(this.sx(x) - r, this.sy(y), r * 2 + 1, 2);
    this.drawKicked(this.sx(x), this.sy(y) - Math.round(h), punt ? Math.atan2(this.sy(y1) - h1 - this.sy(y) + h, this.sx(x1) - this.sx(x) || -1) : k * turns, punt, h / peak > .6 ? 1 : 0);
  },
});

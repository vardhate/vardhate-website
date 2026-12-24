// How each part of the entry scene moves. Positions and sizes are pixels in the scene pictures.
// The weights picture holds one map per group (three per tile, tiles stacked top to bottom): it says
// which pixels belong to which character.
const GROUPS = { coat: 0, ads: 1, woman: 2, robot: 3, flyw: 4, flym: 5, s1: 6, s2: 7, s3: 8, strip: 9, villain: 10 };
const LOOP = 24; // seconds until every movement is back at its start
const ROTATE = 0, MOVE = 1, WAVE = 2, SCALE = 3;
const deg = Math.PI / 180;

// area: [centre x, centre y, radius x, radius y], or null for the whole character. every: seconds per cycle.
const part = (group, type, area, pivot, ampX, ampY, every, phase = 0) =>
  ({ group: GROUPS[group], type, area: area || [0, 0, 0, 0], pivot, ampX, ampY, cycles: Math.round(LOOP / every), phase });
const rotate = (group, area, pivot, degrees, every, phase) => part(group, ROTATE, area, pivot, degrees * deg, 0, every, phase);
const move = (group, area, x, y, every, phase) => part(group, MOVE, area, [0, 0], x, y, every, phase);
const wave = (group, area, from, x, y, every, phase) => part(group, WAVE, area, from, x, y, every, phase);
const scale = (group, area, from, x, y, every, phase) => part(group, SCALE, area, from, x, y, every, phase);

const WIDE = {
  width: 1920, height: 1074, top: 0,
  back: [
    scale('villain', null, [985, 860], 0.012, 0.022, 4.8),
    rotate('villain', null, [985, 900], 1.1, 8),
    rotate('villain', [985, 140, 130, 150], [985, 225], 3.2, 6, 1),
    rotate('villain', [725, 560, 150, 330], [775, 300], 3.6, 6, 2),
    rotate('villain', [1255, 560, 150, 330], [1200, 300], -3.6, 6, 2.6),
    rotate('villain', [715, 640, 90, 130], [720, 555], 7, 4, 0.5),
    rotate('villain', [1270, 650, 90, 130], [1265, 560], -7, 4, 1.4),
    wave('villain', [980, 760, 210, 190], [980, 520], 11, 3, 3),
  ],
  heroes: [
    scale('coat', [220, 720, 330, 420], [220, 1000], 0.004, 0.011, 4),
    rotate('coat', null, [200, 1074], 1.1, 8, 1),
    rotate('coat', [245, 490, 105, 110], [235, 560], 4, 6, 2),
    rotate('coat', [140, 330, 190, 250], [90, 520], 5, 4.8),
    rotate('coat', [190, 270, 120, 105], [115, 305], 13, 3),
    wave('coat', [60, 960, 190, 260], [130, 700], 11, 2, 3),
    wave('strip', null, [365, 845], 3, 15, 2.4),
    scale('ads', null, [430, 1074], 0.004, 0.011, 3.4, 1),
    rotate('ads', [470, 640, 250, 220], [420, 800], 2.6, 4.8, 0.6),
    move('ads', [560, 580, 170, 130], 5, 3, 2.4, 1),
    move('flyw', null, 13, 20, 4.8),
    rotate('flyw', null, [430, 270], 3.5, 6, 1),
    wave('flyw', [330, 205, 170, 90], [465, 200], 4, 17, 2),
    rotate('flyw', [370, 390, 130, 90], [430, 320], 5, 3.4, 2),
    move('flym', null, 13, 18, 6, 2),
    rotate('flym', null, [1640, 240], 3, 8),
    rotate('flym', [1530, 220, 90, 70], [1590, 215], 7, 3.4),
    rotate('flym', [1760, 370, 110, 110], [1670, 310], 4, 4, 1),
    move('s1', null, 9, 19, 4.8, 1), rotate('s1', null, [1204, 131], 10, 6),
    move('s2', null, 8, 23, 4, 3), rotate('s2', null, [1312, 158], 14, 4.8, 1),
    move('s3', null, 11, 16, 6, 2), rotate('s3', null, [1445, 200], 6, 4.8, 2),
    scale('woman', null, [1560, 1074], 0.003, 0.009, 4.2, 2),
    rotate('woman', null, [1540, 1074], 0.9, 8, 3),
    rotate('woman', [1555, 520, 95, 100], [1565, 590], 3.4, 6),
    wave('woman', [1610, 540, 50, 90], [1590, 480], 7, 2, 2.4),
    wave('woman', [1690, 960, 130, 260], [1610, 700], 12, 2, 3, 1),
    rotate('robot', null, [1800, 1074], 0.9, 6),
    rotate('robot', [1755, 465, 110, 85], [1762, 530], 7, 4.8, 1),
    rotate('robot', [1900, 720, 80, 220], [1880, 560], 4, 4, 2),
    rotate('robot', [1685, 650, 55, 170], [1690, 580], 4, 4, 0.5),
  ],
  blink: [[1737, 465, 58, 26]],
  glow: [[981, 170, 34, 95, 0.1, 1, 0.45, 0], [566, 184, 70, 70, 1, 0.25, 0.4, 1], [217, 300, 75, 75, 1, 0.5, 0.1, 2], [1445, 200, 150, 130, 0.05, 0.8, 0.6, 3]],
};

const TALL = {
  width: 900, height: 1953, top: 0.15,
  back: [
    scale('villain', null, [455, 1000], 0.014, 0.018, 4.8),
    rotate('villain', null, [455, 1050], 0.9, 8),
    rotate('villain', [455, 130, 90, 120], [455, 215], 3.6, 6, 1),
    rotate('villain', [170, 540, 170, 330], [290, 270], 3, 6, 2),
    rotate('villain', [745, 540, 170, 330], [610, 270], -3, 6, 2.6),
    rotate('villain', [130, 700, 90, 150], [130, 590], 7, 4, 0.5),
    rotate('villain', [780, 700, 90, 150], [785, 590], -7, 4, 1.4),
    wave('villain', [455, 860, 90, 230], [455, 580], 12, 2, 3),
  ],
  heroes: [
    scale('coat', null, [140, 1810], 0.004, 0.01, 4),
    rotate('coat', null, [150, 1810], 0.9, 8, 1),
    rotate('coat', [140, 1290, 75, 80], [145, 1350], 4, 6, 2),
    rotate('coat', [80, 1170, 170, 210], [70, 1340], 4.5, 4.8),
    rotate('coat', [100, 1100, 130, 115], [65, 1200], 9, 3),
    wave('coat', [60, 1640, 110, 190], [100, 1450], 9, 2, 3),
    wave('coat', [225, 1660, 50, 170], [200, 1480], 7, 2, 3, 1),
    scale('ads', null, [360, 1940], 0.005, 0.01, 3.4, 1),
    rotate('ads', [345, 1340, 190, 200], [370, 1530], 2.4, 4.8, 0.6),
    move('ads', [270, 1290, 110, 100], 4, 3, 2.4, 1),
    move('flyw', null, 8, 14, 4.8),
    rotate('flyw', null, [195, 200], 4, 6, 1),
    wave('flyw', [90, 85, 120, 70], [195, 125], 3, 12, 2),
    rotate('flyw', [110, 320, 75, 80], [160, 235], 5, 3.4, 2),
    move('flym', null, 8, 12, 6, 2),
    rotate('flym', null, [735, 200], 3.5, 8),
    rotate('flym', [760, 370, 100, 90], [740, 270], 5, 4, 1),
    move('s1', null, 6, 12, 4.8, 1), rotate('s1', null, [631, 104], 8, 6),
    move('s2', null, 5, 12, 4, 3), rotate('s2', null, [779, 104], 7, 4.8, 1),
    move('s3', null, 6, 12, 6, 2), rotate('s3', null, [837, 170], 6, 4.8, 2),
    scale('woman', null, [585, 1920], 0.003, 0.009, 4.2, 2),
    rotate('woman', null, [560, 1920], 0.8, 8, 3),
    rotate('woman', [588, 1300, 75, 85], [590, 1360], 3.6, 6),
    wave('woman', [570, 1380, 32, 90], [572, 1310], 5, 1, 2.4),
    wave('woman', [650, 1690, 80, 160], [610, 1500], 9, 1, 3, 1),
    rotate('robot', null, [770, 1830], 0.9, 6),
    rotate('robot', [765, 1275, 85, 70], [768, 1330], 7, 4.8, 1),
    rotate('robot', [880, 1490, 55, 170], [860, 1370], 4, 4, 2),
    rotate('robot', [668, 1470, 45, 130], [672, 1370], 3, 4, 0.5),
  ],
  blink: [[765, 1281, 46, 20]],
  glow: [[455, 148, 26, 75, 0.1, 1, 0.45, 0], [268, 134, 45, 45, 1, 0.3, 0.9, 1], [95, 1125, 60, 60, 1, 0.5, 0.1, 2], [760, 150, 160, 130, 0.05, 0.8, 0.6, 3]],
};

// The tablet picture is the tall one with a band of fog cut out of the middle.
const CUT_FROM = 703, CUT = 1005 - 703;
const up = (y) => (y > CUT_FROM ? y - CUT : y);
const TABLET = {
  ...TALL, height: 1651,
  heroes: TALL.heroes.map(p => ({ ...p, area: [p.area[0], up(p.area[1]), p.area[2], p.area[3]], pivot: [p.pivot[0], up(p.pivot[1])] })),
  blink: TALL.blink.map(([x, y, ...r]) => [x, up(y), ...r]),
  glow: TALL.glow.map(([x, y, ...r]) => [x, up(y), ...r]),
};

export const LOOP_SECONDS = LOOP;
export const GROUP_TILES = 4;
export const SCENES = [
  { name: 'tall', media: '(max-aspect-ratio: 62/100)', ...TALL },
  { name: 'tablet', media: '(max-aspect-ratio: 1/1)', ...TABLET },
  { name: 'wide', media: 'all', ...WIDE },
];

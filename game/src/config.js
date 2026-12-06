// config.js — 画布尺寸、配色、热点几何、物品定义。
// 热点三种形状：circle（圆盘）、rect（矩形）、ellipse（椭圆），
// 每个热点都带一个走近点（walkX / walkY），Mira 走到那儿再互动。

export const CANVAS_W = 1280;
export const CANVAS_H = 600;
export const FLOOR_Y = 470;
export const WALK_SPEED = 240; // 像素 / 秒
export const INTERACT_RADIUS = 70; // 离走近点多近算“到了”
export const INVENTORY_SIZE = 2; // 物品栏格子数：油壶、黄铜钥匙各一格
export const CHARS_PER_SECOND = 50; // 打字机速度
export const LINE_GAP_SECONDS = 1.4; // 台词行间停顿
export const MAX_DIALOGUE_QUEUE = 8; // 对话队列上限，防连点堆积

export const COLORS = {
  wall: '#3a2f2a',
  wallDark: '#2b2320',
  floor: '#5d4832',
  floorDark: '#4a3826',
  wood: '#6b4a2f',
  woodDark: '#54371f',
  woodLight: '#8a653d',
  brass: '#d9a441',
  brassDark: '#a87c2a',
  teal: '#2e7f7a',
  tealDark: '#22605d',
  scarfRed: '#c0392b',
  cream: '#f2e6c9',
  ink: '#241a14',
  duskSkyTop: '#4a3a6b',
  duskSkyBottom: '#c97e4a',
  sea: '#2c4a6b',
  seaDark: '#1e3348',
  warm: '#ffb347',
  warmSoft: '#ffd28a',
  rugRed: '#8e2f2f',
  rugGold: '#d9a441',
  catGrey: '#7a7268',
  stoveBlack: '#23201e',
};

export const ITEMS = {
  oil: {
    id: 'oil',
    name: '油壶',
    hint: '一壶灯油，可以给风暴灯加油',
  },
  key: {
    id: 'key',
    name: '黄铜钥匙',
    hint: '一把黄铜钥匙，能打开楼梯门',
  },
};

// 热点按绘制顺序排列：先画的在下层，命中检测从后往前（上层优先）。
export const HOTSPOTS = [
  {
    id: 'window',
    kind: 'circle',
    x: 640, y: 140, r: 100,
    walkX: 640, walkY: 440,
    label: '圆窗',
  },
  {
    id: 'cupboard',
    kind: 'rect',
    x: 110, y: 210, w: 150, h: 260,
    walkX: 285, walkY: 470,
    label: '橱柜',
  },
  {
    id: 'shelf',
    kind: 'rect',
    x: 720, y: 110, w: 180, h: 60,
    walkX: 810, walkY: 450,
    label: '高架子',
  },
  {
    id: 'lantern',
    kind: 'circle',
    x: 370, y: 360, r: 44,
    walkX: 370, walkY: 460,
    label: '风暴灯',
  },
  {
    id: 'rug',
    kind: 'ellipse',
    x: 470, y: 505, rx: 170, ry: 38,
    walkX: 470, walkY: 470,
    label: '祖母的地毯',
  },
  {
    id: 'cat',
    kind: 'circle',
    x: 470, y: 485, r: 48,
    walkX: 415, walkY: 470,
    label: '猫 Brine',
  },
  {
    id: 'stove',
    kind: 'rect',
    x: 880, y: 330, w: 120, h: 140,
    walkX: 940, walkY: 470,
    label: '小炉子',
  },
  {
    id: 'door',
    kind: 'rect',
    x: 1050, y: 170, w: 110, h: 300,
    walkX: 1030, walkY: 470,
    label: '楼梯门',
  },
  {
    id: 'droppedKey',
    kind: 'circle',
    x: 810, y: 505, r: 18,
    walkX: 810, walkY: 470,
    label: '黄铜钥匙',
  },
];

// world.js — 游戏状态与全部解谜规则、对话文本。
// 纯逻辑模块：不碰 DOM、不碰 Canvas、不碰音频，
// 自检（shots.js）直接在 Node 里调用这些函数就能跑。

import { HOTSPOTS, ITEMS, MAX_DIALOGUE_QUEUE } from './config.js';

export const LINES = {
  opening: [
    ['Mira', '暴风雨就要来了，灯塔的大灯却在今晚熄了。'],
    ['Mira', 'Wren 号正在海上摸索靠岸，我得把灯重新点亮。'],
    ['Mira', '先找找灯油——橱柜里好像有一壶。'],
  ],
  win: [
    ['Mira', '灯光穿过风暴，Wren 号平安靠岸了。今晚，灯塔又亮了。'],
  ],
};

export function createGame() {
  return {
    mira: { x: 640, y: 470, tx: 640, ty: 470, moving: false, face: 1, stepTimer: 0 },
    pendingAction: null, // 走到走近点后要执行的热点 id
    inventory: [], // 物品 id 数组，最多两格：['oil', 'key']
    selected: null, // 当前选中的物品 id
    hasOil: false,
    hasKey: false,
    lanternFueled: false,
    lanternLit: false,
    doorOpen: false,
    catPetted: false,
    keyDropped: false,
    keyTaken: false,
    won: false,
    started: false,
    startedAt: 0,
    clicks: 0,
    dialogue: [], // { speaker, text } 队列，交给 dialogue.js 逐行打出
    hintsOn: true,
    muted: false,
  };
}

export function hasItem(state, itemId) {
  return state.inventory.indexOf(itemId) !== -1;
}

// 说一句话进队列；超过上限时丢掉最老的一行，永远保留最新台词。
export function say(state, speaker, text) {
  state.dialogue.push({ speaker, text });
  while (state.dialogue.length > MAX_DIALOGUE_QUEUE) {
    state.dialogue.shift();
  }
}

export function openingLines(state) {
  for (const [speaker, text] of LINES.opening) {
    say(state, speaker, text);
  }
}

// 当前能点的热点：掉在地上的钥匙只有被猫拨下来、还没捡时才出现。
export function availableHotspots(state) {
  return HOTSPOTS.filter((h) => {
    if (h.id === 'droppedKey') return state.keyDropped && !state.keyTaken;
    return true;
  });
}

export function elapsedSeconds(state) {
  if (!state.startedAt) return 0;
  return Math.max(0, Math.floor((Date.now() - state.startedAt) / 1000));
}

// 胜利条件：楼梯门打开（钥匙开门即胜利）。
export function checkWin(state) {
  if (state.doorOpen) state.won = true;
  return state.won;
}

// 拿着某件物品点某个热点。返回 { ok }，ok 为 false 表示被拒绝。
// 未知物品 id 直接拒绝，防调用方传错。
export function useItem(state, itemId, hotspotId) {
  if (!ITEMS[itemId]) {
    say(state, 'Mira', '我手里没有这样东西。');
    return { ok: false };
  }
  if (itemId === 'oil' && hotspotId === 'lantern') {
    if (!hasItem(state, 'oil')) {
      say(state, 'Mira', '我手里没有油壶。');
      return { ok: false };
    }
    if (state.lanternFueled) {
      say(state, 'Mira', '灯里已经加过油了。');
      return { ok: false };
    }
    state.lanternFueled = true;
    say(state, 'Mira', '油加好了，现在可以点灯了。');
    return { ok: true };
  }

  if (itemId === 'key' && hotspotId === 'door') {
    if (!hasItem(state, 'key')) {
      say(state, 'Mira', '我手里没有钥匙。');
      return { ok: false };
    }
    if (state.doorOpen) {
      say(state, 'Mira', '门已经开了。');
      return { ok: false };
    }
    state.doorOpen = true;
    state.won = true;
    say(state, 'Mira', '门开了！上楼去点亮大灯，Wren 号就能靠岸了。');
    for (const [speaker, text] of LINES.win) {
      say(state, speaker, text);
    }
    return { ok: true };
  }

  // 用错物品的拒绝台词：每种错配尽量给一句贴切的。
  const refusals = {
    'oil:door': '油可打不开门锁。',
    'oil:cupboard': '橱柜里不需要加油。',
    'oil:cat': 'Brine 才不喝灯油呢。',
    'oil:window': '往窗外倒油有什么用？',
    'oil:stove': '炉子有柴火，不用灯油。',
    'oil:rug': '油会弄脏祖母的地毯。',
    'oil:shelf': '架子不需要油。',
    'key:lantern': '钥匙点不着灯。',
    'key:cupboard': '橱柜没上锁，不用钥匙。',
    'key:cat': 'Brine 不需要钥匙。',
    'key:window': '窗户没锁。',
    'key:stove': '炉子不用钥匙开。',
    'key:rug': '钥匙又不在地毯下面。',
    'key:shelf': '钥匙已经不在架子上了。',
  };
  say(state, 'Mira', refusals[`${itemId}:${hotspotId}`] || '这样用不对。');
  return { ok: false };
}

// 不拿物品直接点热点。选中物品时走 useItem，成功后放下物品。
export function interact(state, hotspotId) {
  if (state.selected) {
    const result = useItem(state, state.selected, hotspotId);
    if (result.ok) state.selected = null;
    return result;
  }

  switch (hotspotId) {
    case 'cupboard': {
      if (!state.hasOil) {
        state.hasOil = true;
        state.inventory.push('oil');
        say(state, 'Mira', '找到一壶灯油，正好给风暴灯用。');
        return { ok: true };
      }
      say(state, 'Mira', '橱柜里只剩些旧绳子和空罐子了。');
      return { ok: true };
    }
    case 'cat': {
      if (!state.catPetted) {
        state.catPetted = true;
        state.keyDropped = true;
        say(state, 'Brine', '喵——');
        say(state, 'Mira', '好孩子……咦！你把架子上的钥匙拨下来了！');
        return { ok: true };
      }
      say(state, 'Brine', '呼噜……（Brine 打了个哈欠，又睡着了。）');
      return { ok: true };
    }
    case 'shelf': {
      if (!state.catPetted) {
        say(state, 'Mira', '钥匙在高架子上，太高了，我够不着。');
      } else if (state.keyDropped && !state.keyTaken) {
        say(state, 'Mira', '钥匙已经掉在地上了。');
      } else {
        say(state, 'Mira', '架子上只剩几本旧航海日志。');
      }
      return { ok: true };
    }
    case 'droppedKey': {
      if (state.keyDropped && !state.keyTaken) {
        state.keyTaken = true;
        state.hasKey = true;
        state.inventory.push('key');
        say(state, 'Mira', '拿到黄铜钥匙了，楼梯门就靠它了。');
        return { ok: true };
      }
      return { ok: false };
    }
    case 'lantern': {
      if (!state.lanternFueled) {
        say(state, 'Mira', '灯壶是空的，点不着。得先给它加油。');
        return { ok: true };
      }
      if (!state.lanternLit) {
        state.lanternLit = true;
        say(state, 'Mira', '亮了！暖黄的光又回来了。');
        return { ok: true };
      }
      say(state, 'Mira', '灯亮着，暖暖的。');
      return { ok: true };
    }
    case 'door': {
      if (state.doorOpen) {
        say(state, 'Mira', '门已经开了，上楼去点亮大灯。');
        return { ok: true };
      }
      say(state, 'Mira', '门锁着，得用黄铜钥匙才打得开。');
      return { ok: true };
    }
    case 'window': {
      say(
        state,
        'Mira',
        state.lanternLit
          ? '海面上有光在晃——是 Wren 号吗？'
          : '海面黑沉沉的，Wren 号还在雾里摸索。'
      );
      return { ok: true };
    }
    case 'stove': {
      say(state, 'Mira', '小炉子还温着，今晚就靠它取暖了。');
      return { ok: true };
    }
    case 'rug': {
      say(state, 'Mira', '祖母织的地毯，Brine 最喜欢睡在上面。');
      return { ok: true };
    }
    default:
      return { ok: false };
  }
}

export { ITEMS };

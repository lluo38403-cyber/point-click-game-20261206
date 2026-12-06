// shots.js — 截图摆拍场景表与摆拍函数、自检函数。
// 摆拍直接改状态（不经过点击流程），方便截出指定局面。
// 自检只调 world.js 的纯逻辑，不碰 DOM、不碰 Canvas。

import { createGame, interact, useItem, checkWin, say, openingLines } from './world.js';

export const SCENES = {
  opening: {
    title: '开场',
    description: 'Mira 站在阁楼中央，开场台词逐行出现。',
  },
  dialogue: {
    title: '对话',
    description: 'Mira 在猫 Brine 身边，猫的台词在屏上。',
  },
  use: {
    title: '使用',
    description: '油壶已选中，Mira 站在风暴灯旁，灯已加油。',
  },
  win: {
    title: '胜利',
    description: '门已开、灯已亮，光束照向大海，胜利面板在屏上。',
  },
};

// 可用场景名列表（自检地址与帮助里共用）。
export function sceneNames() {
  return Object.keys(SCENES);
}

// 把游戏摆成指定场景；未知场景名返回 false 并打一条警告。
export function stageShot(state, name) {
  switch (name) {
    case 'opening': {
      state.started = true;
      state.startedAt = Date.now();
      openingLines(state);
      return true;
    }
    case 'dialogue': {
      state.mira.x = 430;
      state.mira.tx = 430;
      state.mira.y = 470;
      state.mira.ty = 470;
      state.catPetted = true;
      state.keyDropped = true;
      state.started = true;
      state.startedAt = Date.now() - 45000;
      say(state, 'Brine', '喵——');
      say(state, 'Mira', '好孩子……咦！你把架子上的钥匙拨下来了！');
      return true;
    }
    case 'use': {
      state.hasOil = true;
      state.inventory = ['oil'];
      state.selected = 'oil';
      state.lanternFueled = true;
      state.mira.x = 370;
      state.mira.tx = 370;
      state.mira.y = 470;
      state.mira.ty = 470;
      state.started = true;
      state.startedAt = Date.now() - 90000;
      say(state, 'Mira', '油加好了，现在可以点灯了。');
      return true;
    }
    case 'win': {
      state.hasOil = true;
      state.hasKey = true;
      state.inventory = ['oil', 'key'];
      state.lanternFueled = true;
      state.lanternLit = true;
      state.doorOpen = true;
      state.won = true;
      state.catPetted = true;
      state.keyDropped = true;
      state.keyTaken = true;
      state.mira.x = 1000;
      state.mira.tx = 1000;
      state.mira.y = 470;
      state.mira.ty = 470;
      state.clicks = 27;
      state.started = true;
      state.startedAt = Date.now() - 214000;
      say(state, 'Mira', '灯光穿过风暴，Wren 号平安靠岸了。今晚，灯塔又亮了。');
      return true;
    }
    default: {
      console.warn(`未知摆拍场景：${name}，可用场景：${sceneNames().join('、')}`);
      return false;
    }
  }
}

// 自检：覆盖 11 种情形，返回 { pass, results: [{ name, ok, error? }] }。
export function runSelftest() {
  const results = [];
  const check = (name, fn) => {
    try {
      results.push({ name, ok: fn() === true });
    } catch (err) {
      results.push({ name, ok: false, error: String((err && err.message) || err) });
    }
  };

  check('干灯点不亮', () => {
    const g = createGame();
    interact(g, 'lantern');
    return g.lanternLit === false;
  });
  check('无油点不亮', () => {
    const g = createGame();
    const r = useItem(g, 'oil', 'lantern');
    return r.ok === false && g.lanternFueled === false;
  });
  check('橱柜给油', () => {
    const g = createGame();
    interact(g, 'cupboard');
    return g.hasOil === true && g.inventory.indexOf('oil') !== -1;
  });
  check('错物被拒绝', () => {
    const g = createGame();
    interact(g, 'cupboard');
    const r = useItem(g, 'oil', 'door');
    return r.ok === false && g.doorOpen === false;
  });
  check('加油后点灯成功', () => {
    const g = createGame();
    interact(g, 'cupboard');
    useItem(g, 'oil', 'lantern');
    interact(g, 'lantern');
    return g.lanternFueled === true && g.lanternLit === true;
  });
  check('门锁着打不开', () => {
    const g = createGame();
    interact(g, 'door');
    return g.doorOpen === false && g.won === false;
  });
  check('抚摸猫掉下钥匙', () => {
    const g = createGame();
    interact(g, 'cat');
    return g.catPetted === true && g.keyDropped === true;
  });
  check('拾取钥匙', () => {
    const g = createGame();
    interact(g, 'cat');
    interact(g, 'droppedKey');
    return g.hasKey === true && g.inventory.indexOf('key') !== -1;
  });
  check('钥匙开门', () => {
    const g = createGame();
    interact(g, 'cat');
    interact(g, 'droppedKey');
    const r = useItem(g, 'key', 'door');
    return r.ok === true && g.doorOpen === true;
  });
  check('胜利', () => {
    const g = createGame();
    interact(g, 'cat');
    interact(g, 'droppedKey');
    useItem(g, 'key', 'door');
    return checkWin(g) === true && g.won === true;
  });
  check('猫记得被抚摸过', () => {
    const g = createGame();
    interact(g, 'cat');
    const droppedFirst = g.keyDropped;
    interact(g, 'cat'); // 再摸一次：不该重复掉钥匙
    interact(g, 'shelf'); // 架子该知道钥匙已掉下去了
    return droppedFirst === true && g.catPetted === true && g.keyDropped === true;
  });

  return { pass: results.every((r) => r.ok), results };
}

// random.js — 带种子的随机源（种子 20261207）。
// 只做纯数值计算，不碰 DOM、不碰网络，方便自检在 Node 里直接跑。

export const DEFAULT_SEED = 20261207;

// Mulberry32：小而稳定的 seeded PRNG，输出 [0, 1)。
export function createRng(seed = DEFAULT_SEED) {
  let s = (seed >>> 0) || 1;
  function next() {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  // [min, max) 区间浮点数；min > max 时自动换向，防调用方传反
  function range(min, max) {
    if (min > max) {
      const t = min;
      min = max;
      max = t;
    }
    return min + next() * (max - min);
  }
  // [min, max] 区间整数（两端都含）；min > max 时自动换向
  function int(min, max) {
    let lo = Math.ceil(min);
    let hi = Math.floor(max);
    if (lo > hi) {
      const t = lo;
      lo = hi;
      hi = t;
    }
    return lo + Math.floor(next() * (hi - lo + 1));
  }
  // 任选一个元素；空数组返回 undefined
  function pick(arr) {
    if (!arr || arr.length === 0) return undefined;
    return arr[int(0, arr.length - 1)];
  }
  // Fisher-Yates 洗牌：返回新数组，不动原数组
  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = int(0, i);
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }
  return { next, range, int, pick, shuffle };
}

// 全局默认实例：墙面纹理、雨丝等装饰性随机都走它。
export const rng = createRng(DEFAULT_SEED);

// dialogue.js — 对话栏与打字机效果。
// 每秒约 50 字，行与行之间停顿约 1.4 秒；点对话栏可快进。
// 队列最多攒 8 行（上限由 world.say 执行，这里再守一道）。

import { CHARS_PER_SECOND, LINE_GAP_SECONDS, MAX_DIALOGUE_QUEUE } from './config.js';

export class DialogueBox {
  constructor(speakerEl, textEl) {
    this.speakerEl = speakerEl;
    this.textEl = textEl;
    this.queue = [];
    this.current = null; // { speaker, text }
    this.shown = 0; // 已打出字数
    this.gap = 0; // 行间停顿剩余秒数
    this.done = true; // 当前行是否打完
  }

  enqueue(speaker, text) {
    if (this.queue.length >= MAX_DIALOGUE_QUEUE) this.queue.shift();
    this.queue.push({ speaker, text });
  }

  // 把 world 状态里的台词搬进本栏队列。
  pump(state) {
    while (state.dialogue.length > 0) {
      const line = state.dialogue.shift();
      this.enqueue(line.speaker, line.text);
    }
  }

  isBusy() {
    return this.current !== null || this.queue.length > 0;
  }

  clear() {
    this.queue = [];
    this.current = null;
    this.shown = 0;
    this.gap = 0;
    this.done = true;
    this.speakerEl.textContent = '';
    this.textEl.textContent = '';
  }

  update(dt) {
    // 当前行已打完：在停顿里等，停顿走完就清掉、取下一行。
    if (this.current && this.done) {
      this.gap -= dt;
      if (this.gap <= 0) this.current = null;
      return;
    }
    // 取下一行
    if (!this.current) {
      const next = this.queue.shift();
      if (!next) return;
      this.current = next;
      this.shown = 0;
      this.done = false;
      this.speakerEl.textContent = next.speaker;
      this.textEl.textContent = '';
    }
    // 打字机推进
    this.shown += dt * CHARS_PER_SECOND;
    const full = this.current.text.length;
    if (this.shown >= full) {
      this.shown = full;
      this.done = true;
      this.gap = LINE_GAP_SECONDS;
    }
    this.textEl.textContent = this.current.text.slice(0, Math.floor(this.shown));
  }

  // 点对话栏快进：正在打字就一次打完；已打完就跳过停顿、直接下一行。
  skip() {
    if (this.current && !this.done) {
      this.shown = this.current.text.length;
      this.done = true;
      this.gap = LINE_GAP_SECONDS;
      this.textEl.textContent = this.current.text;
    } else if (this.current && this.done) {
      this.gap = 0;
      this.current = null;
    }
  }

  // 立刻打完当前行并清空队列（胜利结算等场景用）。
  finishAll() {
    if (this.current) {
      this.textEl.textContent = this.current.text;
      this.shown = this.current.text.length;
      this.done = true;
      this.gap = 0;
      this.current = null;
    }
    this.queue = [];
  }
}

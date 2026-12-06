// The dialogue bar: one file, one job. Lines arrive as a queue, appear with a
// typewriter effect, and the bar always shows who is speaking, so a screenshot
// mid-conversation reads at a glance.

/**
 * Build the dialogue controller around the bar's DOM nodes.
 * say(lines) queues lines; update(now) advances the typewriter; skip() finishes the
 * line on screen at once (clicking the bar never makes the player wait).
 */
export function createDialogue(nameEl, textEl, barEl, statusEl) {
  const queue = [];
  let current = null; // {speaker, text, shown}
  let lastTick = 0;
  const CHARS_PER_MS = 0.045; // ~45 characters a second: readable, never slow

  function show(line) {
    current = { speaker: line.speaker, text: line.text, shown: 0 };
    nameEl.textContent = line.speaker;
    nameEl.classList.toggle('cat', line.speaker === 'Brine');
    textEl.textContent = '';
    barEl.classList.add('talking');
    statusEl.textContent = `${line.speaker}: ${line.text}`;
  }

  function finish() {
    if (!current) return;
    current.shown = current.text.length;
    current.finishedAt = performance.now();
    textEl.textContent = current.text;
  }

  function advance() {
    if (queue.length === 0) return;
    show(queue.shift());
  }

  return {
    say(lines) {
      for (const l of lines) queue.push(l);
      if (!current || current.shown >= current.text.length) {
        // The bar is idle, or its line is done: move on at once.
        if (!current || current.shown >= current.text.length) {
          if (current && current.shown >= current.text.length) current = null;
          advance();
        }
      }
    },
    update(now) {
      if (!current) {
        advance();
        return;
      }
      if (current.shown < current.text.length) {
        const dt = Math.min(100, now - (lastTick || now));
        lastTick = now;
        current.shown = Math.min(
          current.text.length,
          current.shown + dt * CHARS_PER_MS,
        );
        textEl.textContent = current.text.slice(0, Math.floor(current.shown));
        if (current.shown >= current.text.length) current.finishedAt = now;
      } else {
        // A finished line rests a breath, then the next queued line takes over.
        lastTick = now;
        if (queue.length > 0 && now - (current.finishedAt ?? now) > 1400) {
          current = null;
          advance();
        }
      }
    },
    /** Click the bar: finish the line, or move to the next queued one. */
    poke() {
      if (!current) return;
      if (current.shown < current.text.length) finish();
      else {
        current = null;
        advance();
      }
    },
    get busy() {
      return current !== null || queue.length > 0;
    },
    /** The line currently on screen, for screenshots and tests. */
    get currentText() {
      return current ? current.text : '';
    },
  };
}

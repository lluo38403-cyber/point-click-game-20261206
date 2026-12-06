// The dialogue bar: one file, one job. Lines arrive as a queue, appear with a
// typewriter effect, and the bar always shows who is speaking, so a screenshot
// mid-conversation reads at a glance.

const CPS = 50; // characters per second: readable, never slow
const REST_MS = 1400; // a finished line rests this long before the next one takes over

/**
 * Build the dialogue controller around the bar's DOM nodes.
 * say(lines) queues lines; update(now) advances the typewriter; poke() hurries
 * the line on screen along (clicking the bar never makes the player wait).
 */
export function createTalker(nameEl, textEl, barEl, liveEl) {
  const queue = [];
  let current = null; // {speaker, text, shown, doneAt}
  let prevTick = 0;

  function show(line) {
    current = { speaker: line.speaker, text: line.text, shown: 0, doneAt: 0 };
    nameEl.textContent = line.speaker;
    nameEl.classList.toggle('cat', line.speaker === 'Brine');
    textEl.textContent = '';
    barEl.classList.add('talking');
    liveEl.textContent = `${line.speaker}: ${line.text}`;
  }

  function nextLine() {
    if (queue.length === 0) return;
    show(queue.shift());
  }

  return {
    say(lines) {
      for (const l of lines) {
        // Cap the queue: a burst of clicks must never stack up a minute of
        // unread lines behind the one on screen.
        if (queue.length < 8) queue.push(l);
      }
      if (!current) nextLine();
    },
    update(now) {
      if (!current) {
        nextLine();
        prevTick = now;
        return;
      }
      if (current.shown < current.text.length) {
        const dt = Math.min(120, now - (prevTick || now));
        prevTick = now;
        current.shown = Math.min(current.text.length, current.shown + (dt / 1000) * CPS);
        textEl.textContent = current.text.slice(0, Math.floor(current.shown));
        if (current.shown >= current.text.length) current.doneAt = now;
      } else {
        prevTick = now;
        if (queue.length > 0 && now - current.doneAt > REST_MS) {
          current = null;
          nextLine();
        }
      }
    },
    /** Click the bar: finish the line, or move to the next queued one. */
    poke() {
      if (!current) return;
      if (current.shown < current.text.length) {
        current.shown = current.text.length;
        current.doneAt = performance.now();
        textEl.textContent = current.text;
      } else {
        current = null;
        nextLine();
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

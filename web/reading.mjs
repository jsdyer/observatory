// The only measured surface is the story inside the scroll box.
const short = [
  ['The 6,851-page reader', 'On Christmas Day, an automatic check opened 527 pages per round. Thirteen rounds added up to 6,851 page checks.'],
];
const full = [
  ['A very busy reader', 'Imagine seeing 6,851 page checks on Christmas Day. At one page a minute, a person would need nearly five days to get through them. Who had the time?'],
  ['Look at the clock', 'CoolCode has a timer that checks whether its tools work. If the regular check misses a turn, a second timer can ask for a replacement.'],
  ['Two ways to start', 'A person can also press a button to run a fresh test. The replacement timer used the same route as that button. Each time it did, CoolCode repeated the entire inspection.'],
  ['Count the pages', 'One round checked 527 tool pages. On December 25, 2026, the backup timer started thirteen rounds during the study period. Multiply those numbers and you get 6,851.'],
  ['Now count the screens', 'It also tried 93 tasks at two screen widths, one like a phone and one like a computer. That adds up to 2,418 browser tests in the same thirteen rounds.'],
  ['Where did the reader go?', 'Checking a page can prove it answered. Measuring how far the page moved can prove the bottom came into view. Neither tells us whether anybody understood a word.'],
];

const columns = 8, rows = 12;
const bounded = n => Math.min(1, Math.max(0, n));
export function tileIndex(x, y) {
  const col = Math.min(columns - 1, Math.floor(bounded(x) * columns));
  const row = Math.min(rows - 1, Math.floor(bounded(y) * rows));
  return row * columns + col;
}

export function coverage(scroll, height, total, sections) {
  if (height <= 0 || total <= 0) return null;
  const top = Math.max(0, Math.min(scroll, total - height));
  const bottom = top + height;
  // The browser rounds scrollHeight and clientHeight to CSS pixels.
  const percent = total - bottom <= 1 ? 100 : Math.floor(100 * bottom / total);
  const visible = sections.flatMap(([start, end], i) =>
    end > top && start < bottom ? [i] : []);
  return {percent, visible, y: bounded(top / total), h: bounded(height / total)};
}

function element(tag, cls, text) {
  const el = document.createElement(tag);
  el.className = 'rd-' + cls;
  if (text != null) el.textContent = text;
  return el;
}

export function mountReading(root) {
  root.classList.add('reading-lab');
  const button = (action, title, callback) => {
    const el = element('button', 'button', title);
    el.type = 'button';
    el.dataset.readingAction = action;
    el.addEventListener('click', callback);
    return el;
  };
  const intro = element('div', 'intro');
  const start = button('start', 'Start the experiment', run);
  const disclaimer = element('p', 'privacy', 'The demo measures only its story box. Your scroll depth and tap map stay in this tab. Stop to erase them.');
  const source = element('a', 'source', 'Read the Christmas Day study in Robot Watch');
  source.href = '/robotwatch/#check-study';
  function standby() {
    intro.replaceChildren(start);
    root.replaceChildren(intro, disclaimer, source);
  }
  standby();

  function run() {
    let story = short;
    let first, deepest;
    const blocks = new Set();
    const controls = element('div', 'controls');
    const note = button('short', 'Short note', () => load(short));
    const article = button('long', 'Full story', () => load(full));
    const jump = button('jump', 'Jump to the end', () => {
      box.scrollTop = box.scrollHeight;
      measure();
    });
    const reset = button('reset', 'Reset', () => load(story));
    const stop = button('stop', 'Stop and clear', () => {
      observer?.disconnect();
      box.removeEventListener('scroll', measure);
      box.removeEventListener('click', mark);
      standby();
      start.focus({preventScroll:true});
    });
    controls.append(note, article, jump, reset, stop);
    const panel = element('div', 'panel');
    const paper = element('div', 'paper');
    const box = element('div', 'box');
    box.tabIndex = 0;
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', 'Practice story. Use the arrow keys or scroll inside this box.');
    const storyBody = element('div', 'body');
    box.append(storyBody);
    const milestones = [25,50,75,100].map(n => element('span', 'step', n+'%'));
    const rail = element('div', 'rail');
    rail.setAttribute('aria-hidden', 'true');
    rail.append(...milestones);
    const numbers = element('p', 'numbers');
    const answer = element('p', 'answer');
    answer.setAttribute('role', 'status');
    paper.append(numbers, rail, box, answer);
    const tapPanel = element('div', 'taps');
    const tapMap = element('div', 'map');
    tapMap.setAttribute('aria-hidden', 'true');
    const cells = Array.from({length:rows*columns}, ()=>element('span', 'cell'));
    const frame = element('span', 'window');
    tapMap.append(...cells, frame);
    const tapHelp = element('div', 'help');
    const taps = element('strong', 'count');
    taps.setAttribute('role','status');
    tapHelp.append(taps,
      element('p', 'hint', 'Tap or click the story to light up squares. The outline marks the part in the box.'),
      element('p', 'hint', 'Each square covers one part of the whole story. No keys or text are recorded.'));
    tapPanel.append(tapMap, tapHelp);
    panel.append(paper,tapPanel);
    root.replaceChildren(controls,panel,
      element('p','explain','Depth tracks the furthest point shown inside the box. A section counts when any part enters the box. Changing stories starts a fresh trial.'),
      disclaimer,source);

    function measure() {
      const spans = Array.from(storyBody.children, el => [el.offsetTop, el.offsetTop + el.offsetHeight]);
      const reading = coverage(box.scrollTop, box.clientHeight, box.scrollHeight, spans);
      if (!reading) return;
      first ??= reading.percent;
      deepest = Math.max(deepest, reading.percent);
      for (const i of reading.visible) blocks.add(i);
      const label = story.length === 1 ? 'section' : 'sections';
      const status = `${first}% at start  ·  ${deepest}% reached  ·  ${blocks.size} of ${story.length} ${label}`;
      if (numbers.textContent !== status) numbers.textContent = status;
      milestones.forEach((el, i) => el.classList.toggle('rd-lit', deepest >= (i+1)*25));
      frame.style.top = reading.y * 100 + '%';
      frame.style.height = reading.h * 100 + '%';
      const missing = story.length - blocks.size;
      let text;
      if (first === 100) text = 'Already at 100% before you scrolled. The whole note fits. Try the full story and jump straight to the end.';
      else if (deepest < 100) text = 'Try jumping to the end. Can you reach 100% and miss a section?';
      else if (missing) text = `100% depth, yet ${missing} ${missing === 1 ? 'section' : 'sections'} never appeared. The bottom was enough.`;
      else text = 'Every section entered the box. Even now, a counter can’t tell whether you read the story.';
      if (answer.textContent !== text) answer.textContent = text;
    }
    let total = 0;
    function mark(event) {
      // Browser-generated primary clicks include taps but exclude scrolling and keyboard activation.
      if (!event.isTrusted || event.detail < 1 || event.button !== 0 || !storyBody.contains(event.target)) return;
      const rect = storyBody.getBoundingClientRect();
      if (!(rect.width > 0 && rect.height > 0)) return;
      const i = tileIndex((event.clientX-rect.left)/rect.width, (event.clientY-rect.top)/rect.height);
      cells[i].classList.add('rd-hit');
      total++;
      taps.textContent = total + (total === 1 ? ' story tap' : ' story taps');
    }
    function load(which) {
      story = which;
      note.setAttribute('aria-pressed', String(which === short));
      article.setAttribute('aria-pressed', String(which === full));
      jump.hidden = which === short;
      box.classList.toggle('rd-short', which === short);
      storyBody.replaceChildren(...story.map(([title, copy], i) => {
        const paragraph = element('div', 'block');
        paragraph.append(element('strong', 'title', `${i+1} / ${story.length}   ${title}`), element('p', 'copy', copy));
        return paragraph;
      }));
      box.scrollTop = 0;
      first = undefined;
      deepest = total = 0;
      blocks.clear();
      taps.textContent = '0 story taps';
      for (const cell of cells) cell.classList.remove('rd-hit');
      measure();
    }
    box.addEventListener('scroll', measure, {passive:true});
    box.addEventListener('click', mark);
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    observer?.observe(storyBody);
    observer?.observe(box);
    load(short);
    note.focus({preventScroll:true});
  }
}

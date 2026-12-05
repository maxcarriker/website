// Recipe pages: tap-to-check ingredients and steps, plus timers for timed steps.
(() => {
  const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);
  const sections = [...document.querySelectorAll('section')];
  const find = name => sections.find(s => s.querySelector('h2')?.textContent.trim() === name);
  const ingredients = find('Ingredients');
  const steps = find('Instructions');
  if (!steps) return;

  // ---- Checklists (remembered on this device) ----
  const key = `checks:${location.pathname}`;
  const saved = new Set(JSON.parse(localStorage.getItem(key) || '[]'));
  const items = [...(ingredients?.querySelectorAll('li') || []), ...steps.querySelectorAll('li')];
  const boxes = items.map(li => {
    const id = li.textContent.trim();
    const box = el('input', { type: 'checkbox', checked: saved.has(id) });
    const text = el('span');
    text.append(...li.childNodes);
    const label = el('label', { className: 'check' });
    label.append(box, text);
    li.append(label);
    li.classList.add('check-item');
    box.addEventListener('change', () => {
      box.checked ? saved.add(id) : saved.delete(id);
      localStorage.setItem(key, JSON.stringify([...saved]));
    });
    return box;
  });
  const clear = el('button', { type: 'button', className: 'recipe-button', textContent: 'Clear checkmarks' });
  clear.addEventListener('click', () => {
    boxes.forEach(b => (b.checked = false));
    saved.clear();
    localStorage.removeItem(key);
  });
  steps.append(clear);

  // ---- Keep the screen awake while cooking ----
  // Only shown where the browser supports it (needs https or localhost)
  if ('wakeLock' in navigator) {
    const awake = el('button', { type: 'button', className: 'recipe-button awake-button' });
    let wanted = false;
    let lock = null;
    const show = (text = wanted ? '☀️ Screen stays on (tap to turn off)' : 'Keep screen on') => {
      awake.textContent = text;
      awake.setAttribute('aria-pressed', String(wanted));
    };
    const request = async () => {
      try {
        const next = await navigator.wakeLock.request('screen');
        if (!wanted) return next.release(); // switched off while we waited
        lock = next;
        show();
      } catch {
        wanted = false;
        show("Couldn't keep screen on (check Low Power Mode)");
      }
    };
    awake.addEventListener('click', () => {
      wanted = !wanted;
      if (wanted) request();
      else { lock?.release(); lock = null; }
      show();
    });
    // The phone drops the lock when you switch apps, so ask again on return
    document.addEventListener('visibilitychange', () => {
      if (wanted && document.visibilityState === 'visible') request();
    });
    show();
    (ingredients || steps).before(awake);
  }

  // ---- Timers ----
  const tray = el('div', { className: 'timer-tray' });
  document.body.append(tray);
  let audio;

  const beep = () => [0, 0.35, 0.7].forEach(delay => {
    const osc = audio.createOscillator();
    osc.frequency.value = 880;
    osc.connect(audio.destination);
    osc.start(audio.currentTime + delay);
    osc.stop(audio.currentTime + delay + 0.2);
  });
  const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  function startTimer(name, seconds) {
    audio ||= new AudioContext(); // browsers only allow sound after a tap
    audio.resume();
    let end = Date.now() + seconds * 1000;
    let left = seconds;
    let paused = false;
    const row = el('div', { className: 'timer' });
    const label = el('span', { className: 'timer-name', textContent: name });
    const time = el('strong');
    time.setAttribute('role', 'timer');
    const pause = el('button', { type: 'button', textContent: 'Pause' });
    const more = el('button', { type: 'button', textContent: '+1 min' });
    const close = el('button', { type: 'button', textContent: '✕' });
    close.setAttribute('aria-label', `Remove ${name} timer`);
    row.append(label, time, pause, more, close);
    tray.append(row);
    let rang = false;

    const tick = () => {
      if (!paused) left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      time.textContent = left ? clock(left) : 'Done!';
      row.classList.toggle('done', !left);
      pause.hidden = !left;
      if (!left && !rang) { rang = true; beep(); }
    };
    const interval = setInterval(tick, 250);
    pause.addEventListener('click', () => {
      paused = !paused;
      if (!paused) end = Date.now() + left * 1000;
      pause.textContent = paused ? 'Resume' : 'Pause';
    });
    more.addEventListener('click', () => {
      left += 60;
      end = Date.now() + left * 1000;
      rang = false;
      tick();
    });
    close.addEventListener('click', () => { clearInterval(interval); row.remove(); });
    tick();
  }

  // Finds times like "30 seconds" or "3–4 minutes" in each step.
  // For a range, the timer uses the shorter time so you can check early.
  steps.querySelectorAll('li').forEach((li, i) => {
    const text = li.textContent;
    const name = li.querySelector('strong')?.textContent.replace(/:$/, '') || `Step ${i + 1}`;
    for (const m of text.matchAll(/(\d+)(?:\s*[–-]\s*(\d+))?\s*(second|minute)s?/gi)) {
      if (/last\s*$/i.test(text.slice(0, m.index))) continue; // "in the last 5 minutes"
      const seconds = Number(m[1]) * (m[3].toLowerCase() === 'minute' ? 60 : 1);
      const button = el('button', { type: 'button', className: 'recipe-button', textContent: `⏱ ${m[0]}` });
      button.addEventListener('click', () => startTimer(name, seconds));
      li.append(button);
    }
  });
})();

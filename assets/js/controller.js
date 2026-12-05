// Home page: playable keys and the "Surprise me" pad
(() => {
  const bed = document.getElementById('keybed');
  const screen = document.getElementById('screen');
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const keys = [];
  let audio, whites = 0;

  // Sound is only allowed after a tap or key press
  function wake() {
    audio ||= new AudioContext();
    if (audio.state !== 'running') audio.resume();
  }
  // Touchscreens only count a tap once the finger lifts, so unlock sound then too
  bed.addEventListener('pointerup', wake);
  bed.addEventListener('touchend', wake);

  function play(i) {
    wake();
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.value = 130.81 * 2 ** (i / 12); // starts at C3
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
    osc.connect(gain).connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.8);
    screen.textContent = names[i % 12] + (3 + Math.floor(i / 12));
    keys[i].classList.add('down');
    setTimeout(() => keys[i].classList.remove('down'), 160);
  }

  for (let i = 0; i < 25; i++) { // 25 keys: C3 to C5
    const sharp = names[i % 12].includes('#');
    const key = document.createElement('button');
    key.type = 'button';
    key.tabIndex = -1;
    key.className = `key ${sharp ? 'black' : 'white'}`;
    key.setAttribute('aria-label', names[i % 12] + (3 + Math.floor(i / 12)));
    if (sharp) key.style.left = `${(whites / 15) * 100}%`;
    else whites++;
    key.addEventListener('pointerdown', () => play(i));
    keys.push(key);
    bed.append(key);
  }

  const typing = 'awsedftgyhujk'; // one octave from C4
  document.addEventListener('keydown', e => {
    const i = typing.indexOf(e.key.toLowerCase());
    if (i >= 0 && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) play(12 + i);
  });

  const surprise = document.getElementById('surprise');
  const pages = [...document.querySelectorAll('.pad:not(#surprise)')].map(a => a.href);
  surprise.addEventListener('click', e => {
    e.preventDefault();
    location.href = pages[Math.floor(Math.random() * pages.length)];
  });
})();

// mySnowglobes — shake detection (phones only)

const Shake = (() => {
  const FORCE = 14;      // m/s² without gravity; walking stays well below
  const HITS = 3;        // strong back-and-forth moves needed…
  const WINDOW = 1000;   // …within this many ms
  const COOLDOWN = 2000; // pause between two shakes

  const supported = 'DeviceMotionEvent' in window;
  const needsPermission = supported && typeof DeviceMotionEvent.requestPermission === 'function';
  let onShake = null, asked = false;
  let hits = [], last = null, quietUntil = 0;

  function onMotion(e) {
    const a = e.acceleration;
    if (!a || a.x == null || document.hidden) return;
    const t = performance.now();
    if (t < quietUntil || Math.hypot(a.x, a.y, a.z) < FORCE) return;
    // a new hit only counts when the phone changed direction
    if (last && a.x * last.x + a.y * last.y + a.z * last.z > 0 && t - last.t < WINDOW) return;
    last = { x: a.x, y: a.y, z: a.z, t };
    hits = hits.filter(h => t - h < WINDOW).concat(t);
    if (hits.length < HITS) return;
    hits = []; last = null; quietUntil = t + COOLDOWN;
    if (navigator.vibrate) navigator.vibrate(40);
    onShake();
  }

  // Listens straight away: phones that need no permission send motion events immediately.
  function start(callback) {
    onShake = callback;
    if (supported) window.addEventListener('devicemotion', onMotion);
  }

  // iPhone (and some browsers) only send motion events once allowed, and only a tap may ask.
  // Resolves to true the first time access is granted.
  async function askPermission() {
    if (!needsPermission || asked) return false;
    asked = true;
    try { return await DeviceMotionEvent.requestPermission() === 'granted'; }
    catch (_) { asked = false; return false; }
  }

  return { start, askPermission, supported, needsPermission };
})();

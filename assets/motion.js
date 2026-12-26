const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const topBar = document.querySelector('.masthead');
let scrollEngine;

function configureScroll() {
  scrollEngine?.destroy();
  scrollEngine = null;
  if (!motionPreference.matches && window.Lenis) {
    scrollEngine = new window.Lenis({ autoRaf: true, lerp: .09, smoothWheel: true, syncTouch: false });
  }
}
configureScroll();
motionPreference.addEventListener('change', configureScroll);

function updateBar() {
  topBar.classList.toggle('scrolled', window.scrollY > 26);
}
window.addEventListener('scroll', updateBar, { passive: true });
updateBar();

// Leave touch gestures, modified clicks and browser history to the browser.
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || !scrollEngine || event.defaultPrevented || event.metaKey || event.shiftKey || event.ctrlKey || event.altKey) return;
  const target = document.getElementById(link.hash.slice(1));
  if (!target) return;
  event.preventDefault();
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  scrollEngine.scrollTo(target, {
    duration: .98,
    easing: t => 1 - (1 - t) ** 4,
    onComplete() {
      if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
      target.focus({preventScroll:true});
    },
  });
});

function mountPass(stage) {
  const ribbon = stage.querySelector('.lanyard');
  const card = stage.querySelector('.pass');
  let visible = false, frame = 0, last = 0, length = 1, previousY = window.scrollY;
  let angle = 0, angularSpeed = 0, twist = 0, spin = 0, stretch = 0, tension = 0;
  let drag = null;

  const clamp = (v, limit) => Math.min(limit, Math.max(-limit, v));

  function paint() {
    const radius = length + stretch;
    const dx = radius * Math.sin(angle);
    const dy = radius * Math.cos(angle) - length;
    const roll = -.065 - angle * .42 + twist;
    ribbon.style.transform = 'rotate(' + (-angle) + 'rad) scaleY(' + radius / length + ')';
    card.style.transform = 'translate3d(' + dx + 'px,' + dy + 'px,0) rotateZ(' + roll + 'rad) rotateY(' + (-angle * .62 - .1) + 'rad)';
    card.style.setProperty('--shine', (-24 + 120 * (twist + angle)) + '%');
  }

  function rest() {
    angle = angularSpeed = twist = spin = stretch = tension = 0;
    paint();
  }

  function wake() {
    if (frame || !visible || motionPreference.matches || drag) return;
    frame = requestAnimationFrame(step);
  }

  function step(now) {
    frame = 0;
    if (drag || !visible || motionPreference.matches) return;
    const interval = Math.min((now - last) / 1000, .04);
    last = now;
    // Small integration steps keep the clasp stable on low refresh rate screens.
    const steps = Math.max(1, Math.ceil(interval * 120));
    const dt = interval / steps;
    for (let i = 0; i < steps; i++) {
      angularSpeed += (-49 * Math.sin(angle) - 4.4 * angularSpeed) * dt;
      angle = clamp(angle + angularSpeed * dt, .76);
      spin += (-96 * twist - 6.4 * spin + 2.8 * angularSpeed) * dt;
      twist += spin * dt;
      tension += (-160 * stretch - 14 * tension) * dt;
      stretch += tension * dt;
    }
    const energy = Math.abs(angle) + Math.abs(angularSpeed) + Math.abs(twist) + Math.abs(spin)
      + (Math.abs(stretch) + Math.abs(tension)) / length;
    if (energy < .001) return rest();
    paint();
    wake();
  }

  new ResizeObserver(() => {
    length = Math.max(1, ribbon.offsetHeight);
    paint();
  }).observe(stage);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    previousY = window.scrollY;
    if (!visible || motionPreference.matches) return rest();
    angularSpeed = stage.getBoundingClientRect().top < 0 ? -1.35 : 1.35;
    wake();
  }).observe(stage);

  motionPreference.addEventListener('change', rest);
  window.addEventListener('scroll', () => {
    if (!visible || drag || motionPreference.matches) return;
    const delta = clamp(window.scrollY - previousY, 95);
    previousY = window.scrollY;
    angularSpeed = clamp(angularSpeed + delta * .006, 3.2);
    tension = clamp(tension + delta * .75, length * 1.8);
    wake();
  }, {passive:true});

  card.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return;
    card.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, angle, stretch, time: event.timeStamp };
    angularSpeed = tension = spin = 0;
  });
  card.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    const next = clamp(drag.angle + dx / length, .7);
    const nextStretch = clamp(drag.stretch + dy * .4, length * .18);
    const dt = Math.max(.008, (event.timeStamp - drag.time) / 1000);
    angularSpeed = clamp((next - angle) / dt, 3.2);
    tension = clamp((nextStretch - stretch) / dt, 240);
    drag.time = event.timeStamp;
    angle = next;
    stretch = nextStretch;
    twist = angle * .12;
    paint();
  });

  function release(event) {
    if (drag?.id !== event.pointerId) return;
    if (event.timeStamp - drag.time > 90) angularSpeed = tension = 0;
    drag = null;
    previousY = window.scrollY;
    if (motionPreference.matches || !visible) rest();
    else wake();
  }
  card.addEventListener('lostpointercapture', release);
  card.addEventListener('click', event => {
    if (motionPreference.matches || (event.detail && Math.abs(angle) > .09)) return;
    angularSpeed = angle > 0 ? -3.1 : 3.1;
    wake();
  });
}

mountPass(document.querySelector('.badge'));

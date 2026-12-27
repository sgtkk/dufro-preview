const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const topBar = document.querySelector('.masthead');
let scrollEngine;

function configureScroll() {
  scrollEngine?.destroy();
  scrollEngine = null;
  if (!motionPreference.matches && window.Lenis) {
    scrollEngine = new window.Lenis({ autoRaf: true, lerp: .09, smoothWheel: true, syncTouch: false });
    if (document.querySelector('.viewer[open]')) scrollEngine.stop();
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
  const section = stage.closest('section');
  const ribbon = stage.querySelector('.lanyard');
  const strap = ribbon.querySelector('.strap');
  const clasp = ribbon.querySelector('.clasp');
  const card = stage.querySelector('.pass');
  let visible = false, frame = 0, last = 0, length = 1, previousY = window.scrollY;
  let x = 0, y = 0, velocityX = 0, velocityY = 0;
  let drag = null, suppressClick = false;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function paint() {
    const drop = Math.max(length * .35, length + y);
    const angle = Math.atan2(x, drop);
    const radius = Math.hypot(x, drop);
    const roll = -.065 - angle * .27;
    ribbon.style.transform = 'rotate(' + (-angle) + 'rad)';
    strap.style.transform = 'scaleY(' + (1 + (radius - length) / (.79 * length)) + ')';
    clasp.style.transform = 'translateY(' + (radius - length) + 'px)';
    card.style.transform = 'translate3d(' + x + 'px,' + (drop - length) + 'px,0) rotateZ(' + roll + 'rad) rotateY(' + (-angle * .19 - .10) + 'rad)';
    card.style.setProperty('--shine', (-24 + 85 * angle) + '%');
  }

  function rest() {
    x = y = velocityX = velocityY = 0;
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
    const steps = Math.max(1, Math.ceil(interval * 120));
    const dt = interval / steps;
    for (let i = 0; i < steps; i++) {
      velocityX += (-49 * x - 5.4 * velocityX) * dt;
      x += velocityX * dt;
      velocityY += (-134 * y - 14 * velocityY) * dt;
      y += velocityY * dt;
    }
    if (Math.abs(x) + Math.abs(y) + Math.abs(velocityX) + Math.abs(velocityY) < .15) return rest();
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
    velocityX = (stage.getBoundingClientRect().top < 0 ? -.88 : .88) * length;
    wake();
  }).observe(stage);

  function release(keepVelocity) {
    if (!drag) return;
    const id = drag.id;
    drag = null;
    card.classList.remove('held');
    if (card.hasPointerCapture(id)) card.releasePointerCapture(id);
    if (!keepVelocity) velocityX = velocityY = 0;
    if (motionPreference.matches || !visible) rest();
    else wake();
  }

  window.addEventListener('blur', () => release(false));
  // Mobile toolbars can resize the viewport during a gesture.
  window.addEventListener('resize', () => {
    if (drag && drag.width !== document.documentElement.clientWidth) release(false);
  }, {passive: true});
  motionPreference.addEventListener('change', () => {
    release(false);
    rest();
  });

  window.addEventListener('scroll', () => {
    const currentY = window.scrollY;
    const delta = clamp(currentY - previousY, -95, 95);
    previousY = currentY;
    if (drag) {
      // A scroll ends the drag so the card never travels into another section.
      if (Math.abs(currentY - drag.scrollY) > 5) release(false);
      return;
    }
    if (!visible || motionPreference.matches) return;
    velocityX = clamp(velocityX + delta * length * .0038, -2.05 * length, 2.05 * length);
    velocityY = clamp(velocityY + delta * .48, -1.2 * length, 1.2 * length);
    wake();
  }, {passive: true});

  card.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return;
    const bounds = section.getBoundingClientRect();
    card.setPointerCapture(event.pointerId);
    suppressClick = false;
    drag = {
      id: event.pointerId, startX: event.clientX, startY: event.clientY,
      touch: event.pointerType === 'touch', width: document.documentElement.clientWidth,
      x, y, scrollY: window.scrollY, time: event.timeStamp,
      minY: Math.min(event.clientY, Math.max(bounds.top, topBar.getBoundingClientRect().bottom)),
      maxY: Math.max(event.clientY, Math.min(bounds.bottom, window.innerHeight)),
    };
    velocityX = velocityY = 0;
  });

  card.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const nextX = drag.x + clamp(event.clientX, 0, drag.width) - drag.startX;
    const shiftY = clamp(event.clientY, drag.minY, drag.maxY) - drag.startY;
    const nextY = drag.touch
      ? clamp(drag.y + shiftY, -length * .65, length)
      : clamp(drag.y + shiftY * .42, -length * .5, length * .65);
    const dt = Math.max(.008, (event.timeStamp - drag.time) / 1000);
    velocityX = clamp((nextX - x) / dt, -800, 800);
    velocityY = clamp((nextY - y) / dt, -240, 240);
    drag.time = event.timeStamp;
    x = nextX;
    y = nextY;
    if (Math.hypot(event.clientX - drag.startX, shiftY) > 4) {
      suppressClick = true;
      card.classList.add('held');
    }
    paint();
  });

  card.addEventListener('pointerup', event => {
    if (drag?.id === event.pointerId) release(event.timeStamp - drag.time < 90);
  });
  function cancelDrag(event) {
    if (drag?.id === event.pointerId) release(false);
  }
  card.addEventListener('lostpointercapture', cancelDrag);
  card.addEventListener('pointercancel', cancelDrag);
  card.addEventListener('click', event => {
    if (motionPreference.matches || (event.detail && suppressClick)) return;
    velocityX = (x > 0 ? -3.1 : 3.1) * length;
    wake();
  });
}

mountPass(document.querySelector('.badge'));

// Show the first screen immediately. Mount just the selected interactive project.
const viewer = document.querySelector('.viewer');
const viewerTitle = viewer.querySelector('#viewer-title');
const standalone = viewer.querySelector('.standalone');
const stage = viewer.querySelector('.viewer-stage');
const poster = stage.querySelector('.viewer-poster');
const statusLine = stage.querySelector('.viewer-status');
const staticView = matchMedia('(prefers-reduced-motion: reduce)');
let currentProject;
let transition;
let closing = false;
let noticeTimer;

// Interpolate from the visible card to the top layer. The page itself never scrolls.
function animateProject(back = false) {
  if (staticView.matches || !viewer.animate) return;
  const { cover } = currentProject;
  const { x, y, width, height } = cover.getBoundingClientRect();
  if (!width || !height) return;
  // Scale uniformly and crop to the card's aspect ratio, even on a tall phone.
  const scale = Math.max(width / viewer.offsetWidth, height / viewer.offsetHeight);
  const dx = (viewer.offsetWidth - width / scale) * .5;
  const dy = (viewer.offsetHeight - height / scale) * .5;
  const radius = parseFloat(getComputedStyle(cover).borderTopLeftRadius);
  const thumb = {
    transform: `translate(${x - dx * scale}px, ${y - dy * scale}px) scale(${scale})`,
    clipPath: `inset(${dy}px ${dx}px round ${radius / scale}px)`,
  };
  const full = {transform: 'none', clipPath: 'inset(0px 0px round 0px)'};
  return viewer.animate(back ? [full, thumb] : [thumb, full], {
    duration: back ? 340 : 480,
    easing: back ? 'cubic-bezier(.4,0,.2,1)' : 'cubic-bezier(.2,.8,.2,1)',
    fill: back ? 'forwards' : 'none',
  });
}


function expandProject(cover, link) {
  if (currentProject) return;
  const frame = document.createElement('iframe');
  currentProject = {cover, link, frame};
  viewerTitle.textContent = link.textContent.trim();
  standalone.href = link.href;
  const hero = cover.querySelector('img').src;
  const mobile = matchMedia('(max-width: 760px) and (orientation: portrait)').matches;
  // Keep the cached desktop cover visible until the portrait image is decoded.
  if (mobile) stage.style.backgroundImage = 'url("' + hero + '")';
  poster.fetchPriority = 'high';
  poster.src = mobile ? hero.replace(/\.webp$/, '-mobile.webp') : hero;
  frame.title = viewerTitle.textContent + ' — интерактивный прототип';
  frame.inert = true;
  statusLine.hidden = true;
  noticeTimer = setTimeout(() => { statusLine.hidden = false; }, 650);
  frame.addEventListener('load', () => {
    const doc = frame.contentDocument;
    if (frame !== currentProject?.frame) return;
    if (doc) {
      doc.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || event.defaultPrevented) return;
        if (doc.querySelector('dialog[open], [role="dialog"], [aria-expanded="true"]')) return;
        event.preventDefault();
        collapseProject();
      }, true);
    }
    requestAnimationFrame(() => {
      if (frame !== currentProject?.frame) return;
      clearTimeout(noticeTimer);
      statusLine.hidden = true;
      frame.inert = false;
      stage.classList.add('ready');
    });
  });
  if (typeof scrollEngine !== 'undefined') scrollEngine?.stop();
  viewer.showModal();
  frame.src = link.href;
  stage.append(frame);
  transition = animateProject();
}

function collapseProject() {
  if (!viewer.open || closing) return;
  closing = true;
  if (transition?.playState === 'running') transition.reverse();
  else transition = animateProject(true);
  if (!transition) viewer.close();
  else transition.onfinish = () => viewer.close();
}


viewer.querySelector('.back-project').addEventListener('click', collapseProject);
viewer.querySelector('.close-project').addEventListener('click', collapseProject);
viewer.addEventListener('cancel', event => {
  event.preventDefault();
  collapseProject();
});
viewer.addEventListener('close', () => {
  clearTimeout(noticeTimer);
  transition?.cancel();
  transition = null;
  const { frame, link } = currentProject;
  frame.remove();
  poster.removeAttribute('src');
  stage.style.backgroundImage = '';
  stage.classList.remove('ready');
  if (typeof scrollEngine !== 'undefined') scrollEngine?.start();
  link.focus({ preventScroll: true });
  currentProject = null;
  closing = false;
});

// Fetch portrait variants only for cards approaching the phone viewport.
const portraitCovers = matchMedia('(max-width: 760px) and (orientation: portrait)').matches &&
  !navigator.connection?.saveData && 'IntersectionObserver' in window
  ? new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      portraitCovers.unobserve(target);
      const hint = document.createElement('link');
      hint.rel = 'preload';
      hint.as = 'image';
      hint.href = target.src.replace(/\.webp$/, '-mobile.webp');
      document.head.append(hint);
    }
  }, {rootMargin: '140px'}) : null;

for (const figure of document.querySelectorAll('.project')) {
  const cover = figure.querySelector('.cover');
  const link = figure.querySelector('.open-project');
  portraitCovers?.observe(cover.querySelector('img'));
  // Warm the chosen document on intent without booting the app in the grid.
  let intent;
  let warmed = false;
  function warm() {
    if (warmed || navigator.connection?.saveData || currentProject) return;
    warmed = true;
    const hint = document.createElement('link');
    hint.rel = 'prefetch';
    hint.href = link.href;
    document.head.append(hint);
  }
  figure.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') intent = setTimeout(warm, 120);
  });
  figure.addEventListener('pointerleave', () => clearTimeout(intent));
  link.addEventListener('focus', warm);
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    expandProject(cover, link);
  });
}

// The grid only exposes one link per project. The frame becomes interactive in the dialog.
const viewer = document.querySelector('.viewer');
const viewerTitle = viewer.querySelector('#viewer-title');
const standalone = viewer.querySelector('.standalone');
const closeProject = viewer.querySelector('.close-project');
const staticView = matchMedia('(prefers-reduced-motion: reduce)');
let currentProject;
let transition;
let closing = false;

function moveFrame(frame, destination) {
  const preview = destination !== viewer;
  frame.inert = preview;
  frame.tabIndex = preview ? -1 : 0;
  if (preview) frame.setAttribute('aria-hidden', 'true');
  else frame.removeAttribute('aria-hidden');
  if (destination.moveBefore) destination.moveBefore(frame, null);
  else destination.append(frame);
  frame.contentDocument?.documentElement.toggleAttribute('data-mini', preview);
}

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

function expandProject(project) {
  if (currentProject) return;
  currentProject = project;
  viewerTitle.textContent = project.link.textContent.trim();
  standalone.href = project.link.href;
  scrollEngine?.stop();
  moveFrame(project.frame, viewer);
  viewer.showModal();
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

closeProject.addEventListener('click', collapseProject);
viewer.addEventListener('cancel', event => {
  event.preventDefault();
  collapseProject();
});
viewer.addEventListener('close', () => {
  transition?.cancel();
  transition = null;
  const { frame, cover, link } = currentProject;
  frame.contentDocument?.defaultView?.dispatchEvent(new Event('portfolio:collapse'));
  moveFrame(frame, cover);
  frame.contentDocument?.defaultView?.scrollTo({top: 0, behavior: 'instant'});
  scrollEngine?.start();
  link.focus({ preventScroll: true });
  currentProject = null;
  closing = false;
});

function wirePreview(frame) {
  const doc = frame.contentDocument;
  if (!doc?.head || doc.URL === 'about:blank') return;
  const sheet = doc.createElement('style');
  sheet.textContent = 'html[data-mini] { scrollbar-width: none; }';
  doc.head.append(sheet);
  doc.documentElement.toggleAttribute('data-mini', !viewer.contains(frame));
  doc.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented || !viewer.contains(frame)) return;
    if (doc.querySelector('dialog[open], [role="dialog"], [aria-expanded="true"]')) return;
    event.preventDefault();
    collapseProject();
  }, true);
}

const resizeProjects = new ResizeObserver(entries => {
  for (const {target, contentRect} of entries) {
    target.style.setProperty('--project-scale', contentRect.width / 1280);
  }
});

for (const figure of document.querySelectorAll('.project')) {
  const cover = figure.querySelector('.cover');
  const link = figure.querySelector('.open-project');
  const frame = cover.querySelector('iframe');
  resizeProjects.observe(cover);
  frame.addEventListener('load', () => wirePreview(frame));
  if (frame.contentDocument?.readyState === 'complete') wirePreview(frame);
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    expandProject({ cover, link, frame });
  });
}

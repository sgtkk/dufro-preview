// The same browsing context moves between a scaled desktop view and a responsive dialog.
const viewer = document.querySelector('.viewer');
const viewerTitle = viewer.querySelector('#viewer-title');
const standalone = viewer.querySelector('.standalone');
const closeProject = viewer.querySelector('.close-project');
const tapToOpen = matchMedia('(hover: none), (pointer: coarse), (max-width: 760px)');
let currentProject;

function moveFrame(frame, destination) {
  if (destination.moveBefore) destination.moveBefore(frame, null);
  else destination.append(frame);
  frame.contentDocument?.documentElement.toggleAttribute('data-mini', destination !== viewer);
}

function expandProject(project) {
  if (viewer.open) return;
  currentProject = project;
  viewerTitle.textContent = project.link.textContent.trim();
  standalone.href = project.link.href;
  project.frame.tabIndex = 0;
  project.frame.removeAttribute('aria-hidden');
  moveFrame(project.frame, viewer);
  viewer.showModal();
  scrollEngine?.stop();
}

closeProject.addEventListener('click', () => viewer.close());
viewer.addEventListener('close', () => {
  const { frame, cover, link } = currentProject;
  moveFrame(frame, cover);
  updateInputMode(frame);
  scrollEngine?.start();
  link.focus({ preventScroll: true });
  currentProject = null;
});

function updateInputMode(frame) {
  if (viewer.contains(frame)) return;
  frame.tabIndex = tapToOpen.matches ? -1 : 0;
  if (tapToOpen.matches) frame.setAttribute('aria-hidden', 'true');
  else frame.removeAttribute('aria-hidden');
}

function wirePreview(project) {
  const { frame, cover } = project;
  const doc = frame.contentDocument;
  if (!doc || doc === project.document) return;
  project.document = doc;
  const sheet = doc.createElement('style');
  sheet.textContent = 'html[data-mini] { scrollbar-width: none; }';
  doc.head.append(sheet);
  doc.documentElement.toggleAttribute('data-mini', !viewer.contains(frame));

  // The wheel keeps scrolling the portfolio until the visitor expands a project.
  doc.addEventListener('wheel', event => {
    if (viewer.contains(frame) || event.ctrlKey) return;
    event.preventDefault();
    const wheel = new WheelEvent('wheel', {
      deltaX: event.deltaX, deltaY: event.deltaY, deltaMode: event.deltaMode,
      bubbles: true, cancelable: true, composed: true,
    });
    if (cover.dispatchEvent(wheel)) {
      const multiplier = [1, 16, window.innerHeight][event.deltaMode];
      window.scrollBy({top: event.deltaY * multiplier, behavior: 'instant'});
    }
  }, {passive: false});

  doc.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !viewer.contains(frame) || event.defaultPrevented) return;
    if (doc.querySelector('dialog[open], [role="dialog"], [aria-expanded="true"]')) return;
    event.preventDefault();
    viewer.close();
  }, true);

  doc.addEventListener('click', event => {
    if (viewer.open || event.defaultPrevented || doc.getSelection()?.toString()) return;
    if (event.target.closest('a,button,input,label,select,textarea,summary,video,[role="button"],[role="dialog"],dialog,.hero-art,.research-art,.wordmark')) return;
    expandProject(project);
  });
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
  const project = {cover, link, frame};
  resizeProjects.observe(cover);
  updateInputMode(frame);
  tapToOpen.addEventListener('change', () => updateInputMode(frame));
  frame.addEventListener('load', () => wirePreview(project));
  if (frame.contentDocument?.readyState === 'complete' && frame.contentDocument.URL !== 'about:blank') {
    wirePreview(project);
  }
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    expandProject(project);
  });
}

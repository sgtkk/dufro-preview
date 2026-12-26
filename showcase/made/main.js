const header = document.querySelector('.site-header');
const menuButton = header.querySelector('.menu-toggle');

function setMenu(open) {
  header.classList.toggle('expanded', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  menuButton.querySelector('img').src = open ? 'assets/icons/x.svg' : 'assets/icons/list.svg';
}

menuButton.addEventListener('click', event => {
  const open = !header.classList.contains('expanded');
  setMenu(open);
  if (open && event.detail === 0) header.querySelector('nav a').focus();
});
document.addEventListener('click', event => {
  if (header.classList.contains('expanded') && !menuButton.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('expanded')) {
    setMenu(false);
    menuButton.focus();
  }
});
header.addEventListener('focusout', event => {
  if (header.classList.contains('expanded') && event.relatedTarget && !header.contains(event.relatedTarget)) {
    setMenu(false);
  }
});
matchMedia('(max-width: 1110px)').addEventListener('change', () => setMenu(false));

const slides = document.querySelectorAll('.cover picture');
const slideNames = ['Кожаное кресло', 'Сиденья автомобиля', 'Работа с кожей'];
const slideControls = document.querySelector('.hero-controls');
let currentSlide = 0;

function moveSlide(direction) {
  slides[currentSlide].classList.remove('current');
  currentSlide = (currentSlide + direction + slides.length) % slides.length;
  slides[currentSlide].classList.add('current');
  document.getElementById('slide-number').textContent = String(currentSlide + 1).padStart(2, '0');
  document.getElementById('slide-title').textContent = slideNames[currentSlide];
  slideControls.style.setProperty('--progress', (currentSlide + 1) / slides.length);
}

slideControls.hidden = false;
slideControls.querySelectorAll('button').forEach(button => {
  button.addEventListener('click', () => moveSlide(Number(button.dataset.move)));
});

const gallery = document.querySelector('.projects');
const filters = document.querySelector('.filters');
const projects = [...gallery.querySelectorAll('.project')];
const caseControls = document.querySelector('.case-controls');
const caseCount = document.getElementById('case-count');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
let group = [];
let active = 0;

function updateCase(index) {
  active = index;
  caseCount.textContent = (active + 1) + ' из ' + group.length;
  group.forEach((item, i) => { item.inert = i !== active; });
}

function showGroup(category) {
  filters.querySelectorAll('button').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.filter === category));
  });
  projects.forEach(item => { item.hidden = item.dataset.group !== category; });
  group = projects.filter(item => !item.hidden);
  gallery.scrollLeft = 0;
  caseControls.hidden = group.length < 2;
  updateCase(0);
}

function goToProject(index, smooth) {
  const next = (index + group.length) % group.length;
  gallery.scrollTo({
    left: next * gallery.getBoundingClientRect().width,
    behavior: smooth && !reduceMotion.matches ? 'smooth' : 'instant'
  });
  updateCase(next);
}

gallery.classList.add('enhanced');
filters.hidden = false;
showGroup('furniture');

filters.querySelectorAll('button').forEach(button => {
  button.addEventListener('click', () => showGroup(button.dataset.filter));
});
caseControls.querySelectorAll('button').forEach(button => {
  button.addEventListener('click', event => goToProject(active + Number(button.dataset.step), event.detail > 0));
});
function syncCurrentProject() {
  const position = gallery.scrollLeft / gallery.getBoundingClientRect().width;
  const nearest = Math.round(position);
  if (nearest !== active && group[nearest] && Math.abs(nearest - position) < .01) updateCase(nearest);
}
gallery.addEventListener('onscrollend' in gallery ? 'scrollend' : 'scroll', syncCurrentProject, { passive: true });
gallery.addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  goToProject(active + (event.key === 'ArrowLeft' ? -1 : 1), false);
  group[active].querySelector('.zoom').focus({preventScroll: true});
});
new ResizeObserver(() => goToProject(active, false)).observe(gallery);

document.querySelectorAll('[data-examples]').forEach(link => {
  link.addEventListener('click', () => showGroup(link.dataset.examples));
});
document.querySelectorAll('[data-service]').forEach(link => {
  link.addEventListener('click', () => {
    document.getElementById(link.dataset.service).open = true;
    showGroup(link.dataset.service);
  });
});

const viewer = document.querySelector('.viewer');
const enlarged = viewer.querySelector('.enlarged');
const photoButtons = viewer.querySelectorAll('[data-photo]');
let photos = [];
let photoIndex = 0;

function displayPhoto(index) {
  photoIndex = (index + photos.length) % photos.length;
  const photo = photos[photoIndex];
  enlarged.alt = photo.dataset.description || photo.querySelector('.sample').alt;
  enlarged.src = photo.href;
  viewer.querySelector('.viewer-tools span').textContent = photo.dataset.description || photo.querySelector('span').textContent;
}

document.querySelectorAll('.zoom, .zoom-link').forEach(link => {
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const pair = link.closest('.pair');
    photos = pair ? [...pair.querySelectorAll('.zoom')] : [link];
    photoButtons.forEach(button => { button.hidden = photos.length === 1; });
    displayPhoto(photos.indexOf(link));
    viewer.showModal();
  });
});
photoButtons.forEach(button => {
  button.addEventListener('click', () => displayPhoto(photoIndex + Number(button.dataset.photo)));
});
viewer.querySelector('.close').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', event => {
  if (event.target === viewer || event.target === enlarged) viewer.close();
});
viewer.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') displayPhoto(photoIndex - 1);
  if (event.key === 'ArrowRight') displayPhoto(photoIndex + 1);
});

const header = document.querySelector('.masthead');
const menu = header.querySelector('.menu');
const navigation = header.querySelector('nav');
const form = document.querySelector('#application');
const feedback = form.querySelector('.feedback');
const submit = form.querySelector('[type="submit"]');

document.querySelector('#year').textContent = new Date().getFullYear();

function setMenu(open) {
  navigation.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  if (open) navigation.querySelector('a').focus({ preventScroll: true });
}

menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click', event => {
  if (!menu.contains(event.target) && menu.getAttribute('aria-expanded') === 'true') setMenu(false);
});

header.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

header.addEventListener('focusout', event => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
});

window.matchMedia('(max-width: 760px)').addEventListener('change', () => setMenu(false));

// Interpolate the edges of the mark, splitting the inner cubic at its midpoint.
function followProcess(study) {
  const outer = [62, 1, 123, 1, 184, 1, 262, 1, 346, 45, 303, 158];
  const inner = [2.5, 77.5, 66.5, 95.5, 135.875, 105, 205.25, 114.5, 280, 115.5, 303, 158];
  const curves = [];
  for (let i = 1; i < 23; i++) {
    const t = (1 - Math.cos(Math.PI * i / 23)) / 2;
    const points = outer.map((n, j) => (n + (inner[j] - n) * t).toFixed(2));
    curves.push('M1 1C' + points.join(' '));
  }
  study.querySelector('#strands').setAttribute('d', curves.join(''));

  // On phones the mark scrolls away with the title, so draw it earlier.
  const steps = study.closest('.process').querySelector('ol');
  const narrow = matchMedia('(max-width: 760px)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  let visible = false;
  const ramp = n => Math.min(1, Math.max(0, n));

  function drawStudy() {
    frame = 0;
    const box = steps.getBoundingClientRect();
    const progress = narrow.matches
      ? (.94 * innerHeight - box.top) / (.56 * innerHeight)
      : (.62 * innerHeight - box.top) / box.height;
    const t = reduce.matches ? 1 : ramp(progress);
    study.style.setProperty('--draw', (.84 * (1 - ramp(t / .72))).toFixed(3));
    study.style.setProperty('--detail', (.08 + .92 * ramp((t - .2) / .68)).toFixed(3));
    study.style.setProperty('--handles', ramp((.84 - t) * 3).toFixed(3));
  }

  function update() {
    if (visible && !frame) frame = requestAnimationFrame(drawStudy);
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }, { rootMargin: '160px' }).observe(study);
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  reduce.addEventListener('change', update);
}
followProcess(document.querySelector('.study'));

// Preserve the original spacing and reading order while lighting up the sentence.
const statement = document.querySelector('.statement');
const words = statement.textContent.split(' ');
statement.replaceChildren();
words.forEach((word, index) => {
  const span = document.createElement('span');
  const start = 10 + index / words.length * 28;
  span.style.setProperty('--start', start + '%');
  span.style.setProperty('--end', start + 8 + '%');
  span.textContent = word;
  statement.append(span, ' ');
});

const types = form.elements.projectType;
const site = form.querySelector('.existing');
const estimate = form.querySelector('.estimate');
const description = form.elements.description;
const lengthHint = document.querySelector('#length');
const offers = new Map();

for (const service of document.querySelectorAll('.service-list details')) {
  const name = service.querySelector('summary span').textContent;
  const price = service.querySelector('.price').textContent;
  const duration = service.querySelector('.description span').textContent;
  offers.set(name, price + ', ' + duration);
  service.querySelector('a').addEventListener('click', () => {
    types.value = name;
    showEstimate();
    updateSubmit();
    notify('');
  });
}

function showEstimate() {
  for (const radio of types) radio.setCustomValidity('');
  estimate.textContent = offers.get(types.value) || (types.value ? 'Стоимость и сроки обсудим отдельно' : '');
  if (types.value === 'Редизайн') site.open = true;
}

function showLength() {
  const length = description.value.trim().length;
  const remaining = description.minLength - length;
  if (!length) {
    lengthHint.textContent = 'От ' + description.minLength + ' символов';
  } else if (remaining > 0) {
    const unit = remaining === 1 ? 'символ' : remaining < 5 ? 'символа' : 'символов';
    lengthHint.textContent = 'Ещё ' + remaining + ' ' + unit;
  } else {
    lengthHint.textContent = length + ' / ' + description.maxLength;
  }
}

const limitedFields = [...form.querySelectorAll('[required][minlength]')];
function updateSubmit() {
  const complete = form.matches(':valid') &&
    limitedFields.every(field => field.value.trim().length >= field.minLength);
  submit.disabled = form.hasAttribute('aria-busy') || !complete;
}

function refreshForm() {
  showEstimate();
  showLength();
  updateSubmit();
}

refreshForm();
window.addEventListener('pageshow', refreshForm);
form.addEventListener('reset', () => queueMicrotask(refreshForm));
form.addEventListener('change', updateSubmit);

function notify(message, error = false) {
  feedback.classList.toggle('error', error);
  feedback.textContent = message;
}

const missing = {
  name: 'Укажите ваше имя.',
  contact: 'Оставьте почту или имя пользователя в Telegram.',
  projectType: 'Выберите тип проекта.',
  budget: 'Выберите бюджет или вариант «Пока не определён».',
  timeline: 'Укажите желаемые сроки.',
  description: 'Расскажите о задаче в нескольких словах.',
};

form.addEventListener('invalid', event => {
  const field = event.target;
  if (field.validity.valueMissing) field.setCustomValidity(missing[field.name]);
  if (field.validity.tooShort) field.setCustomValidity('Введите не менее ' + field.minLength + ' символов.');
}, true);

form.addEventListener('input', event => {
  event.target.setCustomValidity('');
  if (event.target.name === 'projectType') showEstimate();
  if (event.target === description) showLength();
  updateSubmit();
  notify('');
});

form.addEventListener('submit', event => {
  event.preventDefault();
  notify('Отправка пока не подключена. Данные остались в форме.');
});

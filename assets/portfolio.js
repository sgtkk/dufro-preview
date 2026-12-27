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

// Each outline rotates around the point where the two pieces meet.
const study = document.querySelector('.study');
const outline = study.querySelector('use');
const layers = 20;
for (let index = 1; index <= layers; index++) {
  const layer = outline.cloneNode();
  const ratio = index / layers;
  layer.style.setProperty('--angle', ratio * 18 + 'deg');
  layer.style.opacity = 1 - ratio * .75;
  study.append(layer);
}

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

const budget = document.querySelector('#budget');
const field = budget.closest('.budget-field');
const label = field.querySelector('label');

const trigger = document.createElement('button');
trigger.type = 'button';
trigger.id = 'budget-trigger';
trigger.className = 'budget-trigger';
trigger.setAttribute('role', 'combobox');
trigger.setAttribute('aria-labelledby', 'budget-label budget-value');
trigger.setAttribute('aria-controls', 'budget-options');
trigger.setAttribute('aria-required', 'true');
trigger.setAttribute('aria-expanded', 'false');

const value = document.createElement('span');
value.id = 'budget-value';
trigger.append(value);

const list = document.createElement('div');
list.id = 'budget-options';
list.className = 'budget-options';
list.setAttribute('role', 'listbox');
list.setAttribute('aria-labelledby', 'budget-label');
list.setAttribute('data-lenis-prevent', '');
list.hidden = true;

const choices = Array.from(budget.options).filter(option => !option.disabled);
const rows = choices.map((choice, index) => {
  const row = document.createElement('div');
  row.id = 'budget-option-' + index;
  row.className = 'budget-option';
  row.setAttribute('role', 'option');
  row.textContent = choice.label;
  row.addEventListener('click', () => choose(index));
  return row;
});
list.append(...rows);

let active = -1;
let search = '';
let lastKeyTime = 0;

function syncSelection() {
  value.textContent = budget.selectedOptions[0]?.label ?? '';
  trigger.classList.toggle('placeholder', !budget.value);
  if (budget.validity.valid) trigger.removeAttribute('aria-invalid');
  for (const [index, row] of rows.entries()) {
    row.setAttribute('aria-selected', String(choices[index].value === budget.value));
  }
}

function placeList() {
  const bounds = trigger.getBoundingClientRect();
  const view = window.visualViewport;
  const top = view?.offsetTop ?? 0;
  const bottom = top + (view?.height ?? window.innerHeight);
  const spaceBelow = bottom - bounds.bottom - 16;
  const headerBottom = document.querySelector('.masthead').getBoundingClientRect().bottom;
  const spaceAbove = bounds.top - Math.max(top, headerBottom) - 16;
  const naturalHeight = list.scrollHeight + 2;
  const above = spaceBelow < naturalHeight && spaceAbove > spaceBelow;
  field.classList.toggle('opens-up', above);
  list.style.setProperty('--budget-list-offset', bounds.height + 8 + 'px');
  list.style.maxHeight = Math.max(64, above ? spaceAbove : spaceBelow) + 'px';
}

function setActive(index) {
  rows[active]?.classList.remove('active');
  active = Math.min(rows.length - 1, Math.max(0, index));
  const row = rows[active];
  row.classList.add('active');
  trigger.setAttribute('aria-activedescendant', row.id);
  // Keep the option visible without scrolling the page to it.
  const start = row.offsetTop - list.clientTop;
  const end = start + row.offsetHeight;
  if (start < list.scrollTop) list.scrollTop = start - 6;
  if (end > list.scrollTop + list.clientHeight) list.scrollTop = end - list.clientHeight + 6;
}

function openList(direction = 1) {
  const selected = choices.findIndex(choice => choice.value === budget.value);
  trigger.focus({ preventScroll: true });
  trigger.setAttribute('aria-expanded', 'true');
  list.hidden = false;
  placeList();
  setActive(selected >= 0 ? selected : direction > 0 ? 0 : rows.length - 1);
}

function closeList() {
  list.hidden = true;
  trigger.setAttribute('aria-expanded', 'false');
  trigger.removeAttribute('aria-activedescendant');
  rows[active]?.classList.remove('active');
  active = -1;
  search = '';
}

function choose(index) {
  if (!choices[index]) return;
  const previous = budget.value;
  budget.value = choices[index].value;
  closeList();
  if (budget.value === previous) return;
  budget.dispatchEvent(new Event('input', { bubbles: true }));
  budget.dispatchEvent(new Event('change', { bubbles: true }));
}

trigger.addEventListener('click', () => list.hidden ? openList() : closeList());
list.addEventListener('mousedown', event => event.preventDefault());

// Touch browsers can move focus before firing click. Close only on actual
// interaction outside the picker so tapping the trigger always toggles it.
function dismissOutside(event) {
  if (!list.hidden && !field.contains(event.target)) closeList();
}
document.addEventListener('pointerdown', dismissOutside);
document.addEventListener('click', dismissOutside);
document.addEventListener('focusin', dismissOutside);
window.addEventListener('resize', () => {
  if (!list.hidden) placeList();
});

trigger.addEventListener('keydown', event => {
  const { key } = event;
  if (event.ctrlKey || event.metaKey || event.altKey) return;

  if (key === 'Tab') {
    if (!list.hidden) choose(active);
    return;
  }
  if (key === 'Escape' && !list.hidden) {
    event.preventDefault();
    closeList();
    return;
  }
  if (key === 'Enter' || key === ' ') {
    event.preventDefault();
    if (list.hidden) openList();
    else choose(active);
    return;
  }
  if (key === 'ArrowDown' || key === 'ArrowUp') {
    event.preventDefault();
    const step = key === 'ArrowDown' ? 1 : -1;
    if (list.hidden) openList(step);
    else setActive(active + step);
    return;
  }
  if (key === 'Home' || key === 'End') {
    event.preventDefault();
    if (list.hidden) openList();
    setActive(key === 'Home' ? 0 : rows.length - 1);
    return;
  }
  if (key.length !== 1) return;
  event.preventDefault();
  if (list.hidden) openList();
  const now = performance.now();
  search = (now - lastKeyTime < 650 ? search : '') + key.toLocaleLowerCase('ru');
  lastKeyTime = now;
  const index = choices.findIndex(choice => choice.label.toLocaleLowerCase('ru').startsWith(search));
  if (index >= 0) setActive(index);
});

budget.addEventListener('change', syncSelection);
budget.addEventListener('invalid', event => {
  event.preventDefault();
  trigger.setAttribute('aria-invalid', 'true');
  const firstInvalid = budget.form.querySelector(':invalid:not(fieldset)');
  if (firstInvalid === budget) trigger.focus();
});
budget.form.addEventListener('reset', () => {
  closeList();
  queueMicrotask(syncSelection);
});
window.addEventListener('pageshow', syncSelection);

field.append(trigger, list);
label.htmlFor = trigger.id;
budget.hidden = true;
syncSelection();

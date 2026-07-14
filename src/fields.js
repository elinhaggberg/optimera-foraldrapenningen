import { el } from './dom.js';

export function field(labelText, inputNode, helpText) {
  const wrapper = el('div', { class: 'field' });
  wrapper.appendChild(el('label', { text: labelText }));
  wrapper.appendChild(inputNode);
  if (helpText) wrapper.appendChild(el('p', { class: 'help', text: helpText }));
  return wrapper;
}

export function numberInput({ value, onInput, min = 0, max, step = 1 }) {
  const props = { type: 'number', min: String(min), step: String(step) };
  if (max !== undefined) props.max = String(max);
  const input = el('input', props);
  input.value = value ?? '';
  input.addEventListener('input', () => {
    onInput(input.value === '' ? null : Number(input.value));
  });
  return input;
}

export function dateInput({ value, onInput }) {
  const input = el('input', { type: 'date' });
  input.value = value || '';
  input.addEventListener('change', () => onInput(input.value));
  return input;
}

export function selectInput({ value, options, onChange }) {
  const select = el('select', {});
  for (const opt of options) {
    const optionEl = el('option', { value: opt.value, text: opt.label });
    select.appendChild(optionEl);
  }
  select.value = value;
  select.addEventListener('change', () => onChange(select.value));
  return select;
}

export function textInput({ value, onInput, placeholder }) {
  const input = el('input', { type: 'text', placeholder: placeholder || '' });
  input.value = value || '';
  input.addEventListener('input', () => onInput(input.value));
  return input;
}

export function radioGroup({ name, value, options, onChange }) {
  const wrapper = el('div', { class: 'radio-group' });
  for (const opt of options) {
    const id = `${name}-${opt.value}`;
    const input = el('input', { type: 'radio', name, id, value: opt.value });
    input.checked = opt.value === value;
    input.addEventListener('change', () => {
      if (input.checked) onChange(opt.value);
    });
    const row = el('div', { class: 'radio-option' }, [input, el('label', { for: id, text: opt.label })]);
    wrapper.appendChild(row);
  }
  return wrapper;
}

export function checkboxInput({ checked, label, onChange }) {
  const id = 'chk-' + Math.random().toString(36).slice(2);
  const input = el('input', { type: 'checkbox', id });
  input.checked = !!checked;
  input.addEventListener('change', () => onChange(input.checked));
  return el('div', { class: 'checkbox-option' }, [input, el('label', { for: id, text: label })]);
}

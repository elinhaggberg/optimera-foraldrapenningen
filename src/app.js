import { steps } from './steps.js';
import { loadState, saveState, resetState } from './state.js';
import { el, clear } from './dom.js';

const LAST_STEP_KEY = 'foraldrapenning-last-step';

let state = loadState();
let currentStepId = safeGetLastStep() || steps[0].id;

function safeGetLastStep() {
  try {
    return localStorage.getItem(LAST_STEP_KEY);
  } catch (e) {
    return null;
  }
}

function persistStep() {
  try {
    localStorage.setItem(LAST_STEP_KEY, currentStepId);
  } catch (e) {
    // no-op
  }
}

function visibleSteps() {
  return steps.filter((s) => s.isRelevant(state));
}

function currentIndex(vis) {
  let idx = vis.findIndex((s) => s.id === currentStepId);
  if (idx === -1) {
    idx = 0;
    currentStepId = vis[0].id;
  }
  return idx;
}

let activeUpdateNav = () => {};

function onChange(mutator) {
  mutator(state);
  saveState(state);
  activeUpdateNav();
}

const appEl = document.getElementById('app');

function render() {
  clear(appEl);

  const vis = visibleSteps();
  const idx = currentIndex(vis);
  const step = vis[idx];

  const wizard = el('div', { class: 'wizard' });

  const header = el('div', { class: 'wizard-header' });
  header.appendChild(el('p', { class: 'step-counter', text: `Steg ${idx + 1} av ${vis.length}` }));
  header.appendChild(el('h2', { text: step.title }));
  wizard.appendChild(header);

  const body = el('div', { class: 'wizard-body' });
  wizard.appendChild(body);

  const nav = el('div', { class: 'wizard-nav' });
  const prevBtn = el('button', { class: 'btn-secondary', text: '← Föregående' });
  const nextBtn = el('button', {
    class: 'btn-primary',
    text: idx === vis.length - 1 ? 'Klar' : 'Nästa →',
  });

  function updateNav() {
    prevBtn.disabled = idx === 0;
    nextBtn.disabled = !step.isValid(state);
  }
  activeUpdateNav = updateNav;

  function rerenderStep() {
    clear(body);
    step.render(body, state, { onChange, rerenderStep });
    updateNav();
  }

  prevBtn.addEventListener('click', () => {
    const vis2 = visibleSteps();
    const i = vis2.findIndex((s) => s.id === currentStepId);
    if (i > 0) {
      currentStepId = vis2[i - 1].id;
      persistStep();
      render();
    }
  });

  nextBtn.addEventListener('click', () => {
    const vis2 = visibleSteps();
    const i = vis2.findIndex((s) => s.id === currentStepId);
    if (i < vis2.length - 1) {
      currentStepId = vis2[i + 1].id;
      persistStep();
      render();
    }
  });

  nav.appendChild(prevBtn);
  nav.appendChild(nextBtn);
  wizard.appendChild(nav);

  appEl.appendChild(wizard);

  rerenderStep();
}

document.getElementById('reset-link').addEventListener('click', (ev) => {
  ev.preventDefault();
  if (confirm('Vill du börja om från början? All ifylld information raderas.')) {
    state = resetState();
    currentStepId = steps[0].id;
    persistStep();
    render();
  }
});

render();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Offline-stöd är trevligt men inte kritiskt — misslyckas tyst.
    });
  });
}

import { el } from './dom.js';
import { optimeraLängstTid, optimeraMestPengar, optimeraMestTillsammans } from './calc.js';
import { formatKr, formatDatum, formatVeckor } from './format.js';
import { byggBarn, namnA, namnB, possessiv } from './helpers.js';

function varningBox(text) {
  return el('div', { class: 'varning', text });
}

function renderLängstTid(state) {
  const barn = byggBarn(state);
  const res = optimeraLängstTid(barn, state.pace.daysPerWeek);

  const container = el('div', { class: 'result-panel' });
  container.appendChild(el('h3', { text: 'Längst tid hemma' }));
  container.appendChild(
    el('p', {
      text:
        `Med era ${res.totalDagar} kvarvarande dagar och en uttagstakt på ` +
        `${state.pace.daysPerWeek} dagar/vecka räcker ledigheten i ${formatVeckor(res.kalenderveckor)}.`,
    })
  );
  container.appendChild(
    el('p', { text: `Beräknat slutdatum: ${formatDatum(res.slutdatum)}.` })
  );
  container.appendChild(
    el('p', {
      class: 'rekommendation',
      text:
        'Rekommendation: undvik dubbeldagar i det här läget — de förbrukar två dagar ur er ' +
        'gemensamma pool per kalenderdag och är alltså motsatsen till utspädning.',
    })
  );
  if (res.varning) container.appendChild(varningBox(res.varning));
  return container;
}

function renderMestPengar(state) {
  const barn = byggBarn(state);
  const res = optimeraMestPengar(barn);
  const namnFörHögre = res.högreFörälder === 'A' ? namnA(state) : res.högreFörälder === 'B' ? namnB(state) : null;

  const container = el('div', { class: 'result-panel' });
  container.appendChild(el('h3', { text: 'Mest pengar totalt' }));
  container.appendChild(
    el('p', {
      text:
        `${possessiv(namnA(state))} dagsersättning: ${formatKr(res.dagsersättningA)}/dag. ` +
        (state.household.twoParents
          ? `${possessiv(namnB(state))} dagsersättning: ${formatKr(res.dagsersättningB)}/dag.`
          : ''),
    })
  );
  if (state.household.twoParents) {
    const fördelningsnot = res.högreFörälder
      ? `Ge samtliga delbara sjukpenningdagar till ${namnFörHögre} (högst dagsersättning).`
      : res.fördelningsnot;
    container.appendChild(el('p', { class: 'rekommendation', text: fördelningsnot }));
    if (res.besparingMotJämn > 0) {
      container.appendChild(
        el('p', {
          text:
            `Det ger ${formatKr(res.besparingMotJämn)} mer än om ni delade de delbara dagarna 50/50 mellan ${namnA(
              state
            )} och ${namnB(state)}.`,
        })
      );
    }
  }
  container.appendChild(
    el('p', {
      class: 'total',
      text: `Total föräldrapenning för hela ledigheten: ${formatKr(res.totalErsättning)}.`,
    })
  );
  container.appendChild(
    el('p', {
      class: 'help',
      text:
        'Lägstanivådagar ger samma belopp oavsett vem som tar dem, så de påverkar inte totalsumman — ' +
        'men kan ändå vara värda att styra av andra skäl.',
    })
  );
  return container;
}

function renderMestTillsammans(state) {
  const container = el('div', { class: 'result-panel' });
  container.appendChild(el('h3', { text: 'Mest tid tillsammans' }));

  if (!state.household.twoParents) {
    container.appendChild(
      el('p', {
        text: 'Dubbeldagar kräver två föräldrar som delar på ledigheten, så det här läget är inte tillämpligt för er.',
      })
    );
    return container;
  }

  const barn = byggBarn(state);
  const res = optimeraMestTillsammans(barn);

  if (res.dubbeldagarAttTa === 0 && res.varning && res.varning.startsWith('Barnet är äldre')) {
    container.appendChild(el('p', { text: res.varning }));
    return container;
  }

  container.appendChild(
    el('p', {
      text:
        `Ni kan ta ut ${res.dubbeldagarAttTa} dubbeldagar, vilket ger ${res.kalenderdagarTillsammans} ` +
        'kalenderdagar där ni är hemma tillsammans.',
    })
  );
  container.appendChild(
    el('p', {
      text:
        `Dagar kvar efter det: ${namnA(state)} ${res.dagarKvarEfterA}, ${namnB(state)} ${res.dagarKvarEfterB} ` +
        '(av delbara/lägstanivådagar).',
    })
  );
  container.appendChild(
    el('p', {
      class: 'rekommendation',
      text: 'Rekommendation: lägg dubbeldagarna tidigt, innan barnet fyller 15 månader — därefter går kvoten förlorad.',
    })
  );
  if (res.varning) container.appendChild(varningBox(res.varning));
  return container;
}

export function renderResultPanel(scenarioId, state) {
  if (scenarioId === 'langst') return renderLängstTid(state);
  if (scenarioId === 'pengar') return renderMestPengar(state);
  if (scenarioId === 'tillsammans') return renderMestTillsammans(state);
  return el('div');
}

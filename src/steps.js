import { el } from './dom.js';
import { field, numberInput, dateInput, selectInput, textInput, radioGroup, checkboxInput } from './fields.js';
import { namnA, namnB, alderIManader, possessiv, objektsform, litet } from './helpers.js';
import { formatDatum } from './format.js';
import { renderResultPanel } from './results.js';

const FLERBARN_ALTERNATIV = [
  { value: 'enkelbarn', label: 'Ett barn' },
  { value: 'tvilling', label: 'Tvillingar' },
  { value: 'trilling', label: 'Trillingar eller fler' },
];

export const steps = [
  {
    id: 'welcome',
    title: 'Föräldrapenning-optimeraren',
    isRelevant: () => true,
    isValid: () => true,
    render(container) {
      container.appendChild(
        el('p', {
          text:
            'Den här appen hjälper er att se hur ni kan lägga upp föräldraledigheten utifrån vad ' +
            'som är viktigast för er: längst tid hemma, mest pengar totalt, eller mest tid tillsammans.',
        })
      );
      container.appendChild(
        el('p', {
          class: 'help',
          text:
            'OBS: Detta är en förenklad beräkning för planering, inte ett officiellt besked. ' +
            'Kontrollera alltid exakta belopp och dagar hos Försäkringskassan innan ni bestämmer er.',
        })
      );
      container.appendChild(el('p', { text: 'Svara på några frågor på vardera sida — bara det som är relevant för er visas.' }));
    },
  },

  {
    id: 'household',
    title: 'Ert hushåll',
    isRelevant: () => true,
    isValid: () => true,
    render(container, state, { onChange, rerenderStep }) {
      container.appendChild(
        radioGroup({
          name: 'household',
          value: state.household.twoParents ? 'two' : 'one',
          options: [
            { value: 'two', label: 'Vi är två föräldrar som delar på föräldraledigheten' },
            { value: 'one', label: 'Jag är ensamstående förälder (har hela dagskvoten)' },
          ],
          onChange: (value) => {
            onChange((s) => {
              s.household.twoParents = value === 'two';
            });
            rerenderStep();
          },
        })
      );

      if (state.household.twoParents) {
        container.appendChild(
          field(
            'Förälder 1:s namn (frivilligt)',
            textInput({
              value: state.household.nameA,
              placeholder: 'T.ex. ditt namn',
              onInput: (v) => onChange((s) => (s.household.nameA = v)),
            })
          )
        );
        container.appendChild(
          field(
            'Förälder 2:s namn (frivilligt)',
            textInput({
              value: state.household.nameB,
              placeholder: 'T.ex. partnerns namn',
              onInput: (v) => onChange((s) => (s.household.nameB = v)),
            })
          )
        );
      }
    },
  },

  {
    id: 'child',
    title: 'Barnet',
    isRelevant: () => true,
    isValid: (state) => !!state.child.birthDate,
    render(container, state, { onChange, rerenderStep }) {
      container.appendChild(
        field(
          'Barnets födelsedatum (eller beräknat datum)',
          dateInput({
            value: state.child.birthDate,
            onInput: (v) => {
              onChange((s) => (s.child.birthDate = v));
              rerenderStep();
            },
          })
        )
      );
      container.appendChild(
        field(
          'Antal barn i den här förlossningen',
          selectInput({
            value: state.child.multipleType,
            options: FLERBARN_ALTERNATIV,
            onChange: (v) => onChange((s) => (s.child.multipleType = v)),
          })
        )
      );
    },
  },

  {
    id: 'days-A',
    title: 'Dagar kvar',
    isRelevant: () => true,
    isValid: (state) =>
      state.days.A.reserved !== null && state.days.A.shared !== null && state.days.A.lowest !== null,
    render(container, state, { onChange }) {
      const namn = namnA(state);
      container.appendChild(
        el('p', {
          class: 'help',
          text: `Hittas under "Mina sidor" hos Försäkringskassan → Föräldrapenning → dagar kvar, för ${objektsform(namn)}.`,
        })
      );
      container.appendChild(
        field(
          `Reserverade sjukpenningnivådagar kvar (${namn})`,
          numberInput({
            value: state.days.A.reserved,
            onInput: (v) => onChange((s) => (s.days.A.reserved = v)),
          })
        )
      );
      container.appendChild(
        field(
          `Delbara sjukpenningnivådagar kvar (${namn})`,
          numberInput({
            value: state.days.A.shared,
            onInput: (v) => onChange((s) => (s.days.A.shared = v)),
          })
        )
      );
      container.appendChild(
        field(
          `Lägstanivådagar kvar (${namn})`,
          numberInput({
            value: state.days.A.lowest,
            onInput: (v) => onChange((s) => (s.days.A.lowest = v)),
          })
        )
      );
    },
  },

  {
    id: 'days-B',
    title: 'Dagar kvar',
    isRelevant: (state) => state.household.twoParents,
    isValid: (state) =>
      state.days.B.reserved !== null && state.days.B.shared !== null && state.days.B.lowest !== null,
    render(container, state, { onChange }) {
      const namn = namnB(state);
      container.appendChild(
        el('p', {
          class: 'help',
          text: `Hittas under "Mina sidor" hos Försäkringskassan → Föräldrapenning → dagar kvar, för ${objektsform(namn)}.`,
        })
      );
      container.appendChild(
        field(
          `Reserverade sjukpenningnivådagar kvar (${namn})`,
          numberInput({
            value: state.days.B.reserved,
            onInput: (v) => onChange((s) => (s.days.B.reserved = v)),
          })
        )
      );
      container.appendChild(
        field(
          `Delbara sjukpenningnivådagar kvar (${namn})`,
          numberInput({
            value: state.days.B.shared,
            onInput: (v) => onChange((s) => (s.days.B.shared = v)),
          })
        )
      );
      container.appendChild(
        field(
          `Lägstanivådagar kvar (${namn})`,
          numberInput({
            value: state.days.B.lowest,
            onInput: (v) => onChange((s) => (s.days.B.lowest = v)),
          })
        )
      );
    },
  },

  {
    id: 'double-days',
    title: 'Dubbeldagar',
    isRelevant: (state) => {
      if (!state.household.twoParents) return false;
      const ålder = alderIManader(state.child.birthDate);
      return ålder === null || ålder < 15;
    },
    isValid: (state) => state.doubleDaysLeft !== null,
    render(container, state, { onChange }) {
      container.appendChild(
        el('p', {
          class: 'help',
          text:
            'Dubbeldagar gör att ni kan vara föräldralediga samtidigt (max 60 dagar, tills barnet fyller ' +
            '15 månader). Hittas på Mina sidor hos Försäkringskassan.',
        })
      );
      container.appendChild(
        field(
          'Dubbeldagar kvar av er kvot',
          numberInput({
            value: state.doubleDaysLeft,
            max: 60,
            onInput: (v) => onChange((s) => (s.doubleDaysLeft = v)),
          })
        )
      );
    },
  },

  {
    id: 'income-A',
    title: 'Inkomst',
    isRelevant: () => true,
    isValid: (state) => {
      if (state.income.A.salary === null) return false;
      if (state.income.A.sgiProtection.active && state.income.A.sgiProtection.earlierSalary === null) return false;
      return true;
    },
    render(container, state, { onChange, rerenderStep }) {
      const namn = namnA(state);
      container.appendChild(
        field(
          `${possessiv(namn)} månadslön före skatt (kr)`,
          numberInput({
            value: state.income.A.salary,
            onInput: (v) => onChange((s) => (s.income.A.salary = v)),
          }),
          'Används för att räkna dagsersättning upp till SGI-taket (592 000 kr/år).'
        )
      );

      const barnDatum = state.child.birthDate ? formatDatum(state.child.birthDate) : 'detta barns födelse';
      container.appendChild(
        checkboxInput({
          checked: state.income.A.sgiProtection.active,
          label: `Fick ${litet(namn)} ett barn under de 30 månaderna innan ${barnDatum}?`,
          onChange: (checked) => {
            onChange((s) => (s.income.A.sgiProtection.active = checked));
            rerenderStep();
          },
        })
      );
      container.appendChild(
        el('p', {
          class: 'help',
          text:
            'SGI-skydd: om syskon föds inom 30 månader sjunker inte SGI:n bara för att ni varit föräldralediga ' +
            'med minskad inkomst. Vi använder då det högsta av nuvarande lön och tidigare SGI-underlag.',
        })
      );

      if (state.income.A.sgiProtection.active) {
        container.appendChild(
          field(
            `${possessiv(namn)} månadslön/SGI-underlag innan den föregående föräldraledigheten (kr)`,
            numberInput({
              value: state.income.A.sgiProtection.earlierSalary,
              onInput: (v) => onChange((s) => (s.income.A.sgiProtection.earlierSalary = v)),
            })
          )
        );
      }
    },
  },

  {
    id: 'income-B',
    title: 'Inkomst',
    isRelevant: (state) => state.household.twoParents,
    isValid: (state) => {
      if (state.income.B.salary === null) return false;
      if (state.income.B.sgiProtection.active && state.income.B.sgiProtection.earlierSalary === null) return false;
      return true;
    },
    render(container, state, { onChange, rerenderStep }) {
      const namn = namnB(state);
      container.appendChild(
        field(
          `${possessiv(namn)} månadslön före skatt (kr)`,
          numberInput({
            value: state.income.B.salary,
            onInput: (v) => onChange((s) => (s.income.B.salary = v)),
          }),
          'Används för att räkna dagsersättning upp till SGI-taket (592 000 kr/år).'
        )
      );

      const barnDatum = state.child.birthDate ? formatDatum(state.child.birthDate) : 'detta barns födelse';
      container.appendChild(
        checkboxInput({
          checked: state.income.B.sgiProtection.active,
          label: `Fick ${litet(namn)} ett barn under de 30 månaderna innan ${barnDatum}?`,
          onChange: (checked) => {
            onChange((s) => (s.income.B.sgiProtection.active = checked));
            rerenderStep();
          },
        })
      );
      container.appendChild(
        el('p', {
          class: 'help',
          text:
            'SGI-skydd: om syskon föds inom 30 månader sjunker inte SGI:n bara för att ni varit föräldralediga ' +
            'med minskad inkomst. Vi använder då det högsta av nuvarande lön och tidigare SGI-underlag.',
        })
      );

      if (state.income.B.sgiProtection.active) {
        container.appendChild(
          field(
            `${possessiv(namn)} månadslön/SGI-underlag innan den föregående föräldraledigheten (kr)`,
            numberInput({
              value: state.income.B.sgiProtection.earlierSalary,
              onInput: (v) => onChange((s) => (s.income.B.sgiProtection.earlierSalary = v)),
            })
          )
        );
      }
    },
  },

  {
    id: 'pace',
    title: 'Uttagstakt',
    isRelevant: () => true,
    isValid: (state) => state.pace.daysPerWeek >= 1 && state.pace.daysPerWeek <= 7,
    render(container, state, { onChange }) {
      container.appendChild(
        el('p', {
          class: 'help',
          text:
            'Hur många dagar i veckan tänker ni ta ut föräldrapenning som utgångspunkt? Detta används för att ' +
            'räkna ut hur länge dagarna räcker i läget "Längst tid". Ni kan alltid ändra takten längre fram.',
        })
      );
      container.appendChild(
        field(
          'Uttagstakt (dagar per vecka)',
          numberInput({
            value: state.pace.daysPerWeek,
            min: 1,
            max: 7,
            onInput: (v) => onChange((s) => (s.pace.daysPerWeek = v)),
          })
        )
      );
    },
  },

  {
    id: 'summary',
    title: 'Välj vad ni vill optimera för',
    isRelevant: () => true,
    isValid: () => true,
    render(container, state, { onChange, rerenderStep }) {
      const ålder = alderIManader(state.child.birthDate);
      const tillsammansOtillgänglig = !state.household.twoParents || (ålder !== null && ålder >= 15);

      const scenarier = [
        {
          id: 'langst',
          titel: 'Längst tid',
          beskrivning: 'Sprid ut dagarna så länge som möjligt.',
          disabled: false,
        },
        {
          id: 'pengar',
          titel: 'Mest pengar',
          beskrivning: 'Maximera den totala utbetalda föräldrapenningen.',
          disabled: false,
        },
        {
          id: 'tillsammans',
          titel: 'Mest tillsammans',
          beskrivning: 'Maximera antal dubbeldagar ni är lediga samtidigt.',
          disabled: tillsammansOtillgänglig,
          disabledText: !state.household.twoParents
            ? 'Kräver två föräldrar'
            : 'Barnet är äldre än 15 månader',
        },
      ];

      const cardRow = el('div', { class: 'card-row' });
      for (const sc of scenarier) {
        const card = el('div', { class: 'card' + (state.chosenScenario === sc.id ? ' card-active' : '') });
        card.appendChild(el('h3', { text: sc.titel }));
        card.appendChild(el('p', { text: sc.beskrivning }));
        if (sc.disabled) {
          card.appendChild(el('p', { class: 'help', text: sc.disabledText }));
        }
        const button = el('button', {
          class: 'btn-secondary',
          text: state.chosenScenario === sc.id ? 'Visas nedan' : 'Visa resultat',
        });
        if (sc.disabled) {
          button.setAttribute('disabled', 'disabled');
        } else {
          button.addEventListener('click', () => {
            onChange((s) => (s.chosenScenario = sc.id));
            rerenderStep();
          });
        }
        card.appendChild(button);
        cardRow.appendChild(card);
      }
      container.appendChild(cardRow);

      if (state.chosenScenario) {
        container.appendChild(renderResultPanel(state.chosenScenario, state));
      }
    },
  },
];

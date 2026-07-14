const STORAGE_KEY = 'foraldrapenning-state-v1';

function defaultState() {
  return {
    household: { twoParents: true },
    child: { birthDate: '', multipleType: 'enkelbarn' },
    days: {
      A: { reserved: null, shared: null, lowest: null },
      B: { reserved: null, shared: null, lowest: null },
    },
    doubleDaysLeft: null,
    income: {
      A: { salary: null, sgiProtection: { active: false, earlierSalary: null } },
      B: { salary: null, sgiProtection: { active: false, earlierSalary: null } },
    },
    pace: { daysPerWeek: 5 },
    chosenScenario: null,
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    // Grund-merge så nya fält i defaultState() alltid finns, även om
    // användaren har gammal state sparad i sin webbläsare.
    const base = defaultState();
    return deepMerge(base, parsed);
  } catch (e) {
    return defaultState();
  }
}

function deepMerge(base, override) {
  const result = { ...base };
  for (const key of Object.keys(override || {})) {
    if (
      override[key] &&
      typeof override[key] === 'object' &&
      !Array.isArray(override[key]) &&
      base[key] &&
      typeof base[key] === 'object'
    ) {
      result[key] = deepMerge(base[key], override[key]);
    } else {
      result[key] = override[key];
    }
  }
  return result;
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    // localStorage kan vara otillgängligt (privat läge m.m.) — då sparas inte
    // state mellan sessioner, men appen fungerar ändå under sessionen.
  }
}

export function resetState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    // no-op
  }
  return defaultState();
}

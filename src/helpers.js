import { månaderMellan } from './calc.js';

export function namnA(state) {
  const namn = state.household.nameA && state.household.nameA.trim();
  if (namn) return namn;
  return state.household.twoParents ? 'Förälder 1' : 'Du';
}

export function namnB(state) {
  const namn = state.household.nameB && state.household.nameB.trim();
  return namn || 'Förälder 2';
}

// Possessivform ("Annas", men "Din" istället för "Dus" när ensamstående).
export function possessiv(namn) {
  return namn === 'Du' ? 'Din' : `${namn}s`;
}

// Objektsform ("Anna", men "dig" istället för "Du" när ensamstående), t.ex. "för dig".
export function objektsform(namn) {
  return namn === 'Du' ? 'dig' : namn;
}

// Gemen form för mitt-i-mening-bruk ("Anna", men "du" istället för "Du").
export function litet(namn) {
  return namn === 'Du' ? 'du' : namn;
}

export function alderIManader(birthDateStr) {
  if (!birthDateStr) return null;
  return månaderMellan(birthDateStr, new Date());
}

export function byggBarn(state) {
  const twoParents = state.household.twoParents;

  const A = {
    reserverade: state.days.A.reserved ?? 0,
    delbara: state.days.A.shared ?? 0,
    lägsta: state.days.A.lowest ?? 0,
    lön: state.income.A.salary ?? 0,
    sgiSkydd: {
      aktiv: !!state.income.A.sgiProtection.active,
      tidigareLön: state.income.A.sgiProtection.earlierSalary,
    },
  };

  const B = twoParents
    ? {
        reserverade: state.days.B.reserved ?? 0,
        delbara: state.days.B.shared ?? 0,
        lägsta: state.days.B.lowest ?? 0,
        lön: state.income.B.salary ?? 0,
        sgiSkydd: {
          aktiv: !!state.income.B.sgiProtection.active,
          tidigareLön: state.income.B.sgiProtection.earlierSalary,
        },
      }
    : { reserverade: 0, delbara: 0, lägsta: 0, lön: 0, sgiSkydd: { aktiv: false, tidigareLön: null } };

  return {
    födelsedatum: state.child.birthDate,
    flerbarnstyp: state.child.multipleType,
    dubbeldagarKvar: state.doubleDaysLeft ?? 0,
    A,
    B,
  };
}

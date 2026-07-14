export function formatKr(belopp) {
  return Math.round(belopp).toLocaleString('sv-SE') + ' kr';
}

export function formatDatum(datum) {
  const d = new Date(datum);
  return d.toLocaleDateString('sv-SE', { year: 'numeric', month: 'long', day: 'numeric' });
}

export function formatVeckor(veckor) {
  const helaVeckor = Math.floor(veckor);
  const dagarRest = Math.round((veckor - helaVeckor) * 7);
  if (dagarRest === 0) return `${helaVeckor} veckor`;
  return `${helaVeckor} veckor och ${dagarRest} dagar`;
}

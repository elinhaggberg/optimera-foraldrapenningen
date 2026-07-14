// Beräkningsmotor för föräldrapenning-optimering.
// Portad direkt från pseudokoden i underlaget (foraldrapenningalgoritmer.md).

export const KONSTANTER = {
  SGI_TAK: 592000,
  DAGSTAK: 1259,
  DAGSGOLV: 250,
  LAGSTA_DAGSBELOPP: 180,
  DUBBELDAGAR_MAX: 60,
  DUBBELDAGAR_ALDERSGRANS_MANADER: 15,
  SPARGRANS_EFTER_4AR: { enkelbarn: 96, tvilling: 132, trilling: 132 },
  SJP_DAGAR_INNAN_LAGSTA_LÅS_UPP: 180,
  SGI_SKYDD_MANADER: 30,
};

function clamp(v, min, max) {
  return Math.min(Math.max(v, min), max);
}

export function beräknaDagsersättning(månadslön) {
  const årsinkomst = Math.min(månadslön * 12, KONSTANTER.SGI_TAK);
  const dagsersättning = Math.round((årsinkomst * 0.97 / 365) * 0.8);
  return clamp(dagsersättning, KONSTANTER.DAGSGOLV, KONSTANTER.DAGSTAK);
}

// SGI-skydd vid syskon inom 30 månader: SGI:n får inte sjunka p.g.a. att man
// varit föräldraledig, om nästa barn föds inom SGI_SKYDD_MANADER månader.
// Förenkling: vi jämför månadslön mot tidigare känd lön/SGI-underlag och
// använder det högsta av de två.
export function skyddadMånadslön(månadslön, sgiSkydd) {
  if (sgiSkydd && sgiSkydd.aktiv && typeof sgiSkydd.tidigareLön === 'number') {
    return Math.max(månadslön, sgiSkydd.tidigareLön);
  }
  return månadslön;
}

export function månaderMellan(startDatum, slutDatum) {
  const start = new Date(startDatum);
  const slut = new Date(slutDatum);
  let månader = (slut.getFullYear() - start.getFullYear()) * 12 + (slut.getMonth() - start.getMonth());
  if (slut.getDate() < start.getDate()) månader -= 1;
  return månader;
}

function läggTillDagar(datum, dagar) {
  const d = new Date(datum);
  d.setDate(d.getDate() + Math.round(dagar));
  return d;
}

/**
 * Läge 1: Längst tid.
 * Maximerar antal kalenderveckor barnet är täckt av föräldraledighet,
 * givet återstående dagpool och en vald uttagstakt (dagar/vecka).
 * Dubbeldagar räknas medvetet inte in (de späder ut poolen dubbelt så fort).
 */
export function optimeraLängstTid(barn, uttagstaktDagarPerVecka) {
  const totalDagar =
    barn.A.reserverade + barn.A.delbara + barn.A.lägsta +
    barn.B.reserverade + barn.B.delbara + barn.B.lägsta;

  const kalenderveckor = totalDagar / uttagstaktDagarPerVecka;
  const slutdatum = läggTillDagar(barn.födelsedatum, kalenderveckor * 7);

  const totalSjpDagar = barn.A.reserverade + barn.A.delbara + barn.B.reserverade + barn.B.delbara;
  const idag = new Date();
  const fyraÅrsdag = new Date(barn.födelsedatum);
  fyraÅrsdag.setFullYear(fyraÅrsdag.getFullYear() + 4);
  const veckorKvarTill4år = Math.max(0, (fyraÅrsdag - idag) / (1000 * 60 * 60 * 24 * 7));
  const sjpDagarSomHinnerTasUt = veckorKvarTill4år * uttagstaktDagarPerVecka;

  let varning = null;
  if (totalSjpDagar > sjpDagarSomHinnerTasUt) {
    const överskott = Math.ceil(totalSjpDagar - sjpDagarSomHinnerTasUt);
    const spargräns = KONSTANTER.SPARGRANS_EFTER_4AR[barn.flerbarnstyp] ?? KONSTANTER.SPARGRANS_EFTER_4AR.enkelbarn;
    varning =
      `Vid denna uttagstakt hinner ni inte ta ut alla sjukpenningnivådagar innan barnet fyller 4 år ` +
      `(cirka ${överskott} dagar för mycket). Sänk uttagstakten, eller acceptera att överskjutande dagar ` +
      `omvandlas till sparade dagar på lägstanivå efter 4 år (max ${spargräns} sparade dagar).`;
  }

  return { totalDagar, kalenderveckor, slutdatum, varning };
}

/**
 * Läge 2: Mest pengar.
 * Maximerar hushållets totala utbetalda föräldrapenning. Reserverade dagar
 * måste tas av respektive förälder. Delbara sjukpenningdagar bör gå till
 * den med högst dagsersättning. Lägstanivådagar ger samma belopp oavsett
 * vem som tar dem.
 */
export function optimeraMestPengar(barn) {
  const dagsersättningA = beräknaDagsersättning(skyddadMånadslön(barn.A.lön, barn.A.sgiSkydd));
  const dagsersättningB = beräknaDagsersättning(skyddadMånadslön(barn.B.lön, barn.B.sgiSkydd));

  const reserveradErsättning =
    barn.A.reserverade * dagsersättningA + barn.B.reserverade * dagsersättningB;

  const totalDelbaraSjp = barn.A.delbara + barn.B.delbara;
  let delbaraErsättning;
  let fördelningsnot;
  let högreFörälder = null;

  if (dagsersättningA === dagsersättningB) {
    delbaraErsättning = totalDelbaraSjp * dagsersättningA;
    fördelningsnot =
      'Ni ligger på samma dagsersättning (troligen båda över SGI-taket) — fördelningen av delbara ' +
      'dagar mellan er påverkar inte totalsumman.';
  } else {
    högreFörälder = dagsersättningA > dagsersättningB ? 'A' : 'B';
    delbaraErsättning = totalDelbaraSjp * Math.max(dagsersättningA, dagsersättningB);
    fördelningsnot = `Ge samtliga delbara sjukpenningdagar till förälder ${högreFörälder} (högst dagsersättning).`;
  }

  const totalLägsta = barn.A.lägsta + barn.B.lägsta;
  const lägstaErsättning = totalLägsta * KONSTANTER.LAGSTA_DAGSBELOPP;

  const totalErsättning = reserveradErsättning + delbaraErsättning + lägstaErsättning;

  const jämnDelbaraErsättning =
    (totalDelbaraSjp / 2) * dagsersättningA + (totalDelbaraSjp / 2) * dagsersättningB;
  const besparingMotJämn = delbaraErsättning - jämnDelbaraErsättning;

  return {
    dagsersättningA,
    dagsersättningB,
    reserveradErsättning,
    delbaraErsättning,
    lägstaErsättning,
    totalErsättning,
    fördelningsnot,
    högreFörälder,
    besparingMotJämn,
  };
}

/**
 * Läge 3: Mest tillsammans.
 * Maximerar antal dubbeldagar som används inom deras giltighetsfönster
 * (15 månader från födsel). Dubbeldagar kan inte tas ur reserverade dagar.
 */
export function optimeraMestTillsammans(barn) {
  const månaderKvarTill15 =
    KONSTANTER.DUBBELDAGAR_ALDERSGRANS_MANADER - månaderMellan(barn.födelsedatum, new Date());

  if (månaderKvarTill15 <= 0) {
    return {
      dubbeldagarAttTa: 0,
      varning: 'Barnet är äldre än 15 månader — inga dubbeldagar kan längre tas ut.',
    };
  }

  const tillgängligtA = barn.A.delbara + barn.A.lägsta;
  const tillgängligtB = barn.B.delbara + barn.B.lägsta;

  const dubbeldagarAttTa = Math.min(
    barn.dubbeldagarKvar,
    KONSTANTER.DUBBELDAGAR_MAX,
    tillgängligtA,
    tillgängligtB
  );

  return {
    dubbeldagarAttTa,
    kalenderdagarTillsammans: dubbeldagarAttTa,
    dagarKvarEfterA: tillgängligtA - dubbeldagarAttTa,
    dagarKvarEfterB: tillgängligtB - dubbeldagarAttTa,
    varning:
      dubbeldagarAttTa < barn.dubbeldagarKvar
        ? 'Ni har fler dubbeldagar kvar i er kvot än ni har delbara/lägstanivådagar att belägga dem med.'
        : null,
  };
}

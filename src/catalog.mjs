export const VERSION = "2.0.0";

export const DEPARTMENTS = [
  {
    id: "websites",
    naam: "Websites",
    kort: "Pagina, Plus en Onderhoud",
    kleur: "#22d3ee"
  },
  {
    id: "snelscan",
    naam: "SnelScan",
    kort: "Korte websitecheck",
    kleur: "#38bdf8"
  },
  {
    id: "beveiliging",
    naam: "Beveiliging & .env Hardening",
    kort: "Quickscan en hardening",
    kleur: "#fb7185"
  },
  {
    id: "backend-qa",
    naam: "Backend Testing & QA",
    kort: "Test- en stabiliteitspakket",
    kleur: "#a78bfa"
  },
  {
    id: "legacy",
    naam: "Legacy Modernisering",
    kort: "Maatwerk op offerte",
    kleur: "#fbbf24"
  },
  {
    id: "leadgeneratie",
    naam: "Leadgeneratie & Sales",
    kort: "Concepten, niets wordt verstuurd",
    kleur: "#34d399"
  },
  {
    id: "directie",
    naam: "Directie",
    kort: "Offerte, financiën en kluis",
    kleur: "#f59e0b"
  }
];

export const PACKAGES = [
  {
    id: "pagina",
    naam: "Pagina",
    afdeling: "websites",
    prijs: 349,
    eenheid: "eenmalig",
    weergave: "€349",
    paypalUrl: "https://www.paypal.com/ncp/payment/9WN28VY66UVGW"
  },
  {
    id: "plus",
    naam: "Plus",
    afdeling: "websites",
    prijs: 549,
    eenheid: "eenmalig",
    weergave: "€549",
    paypalUrl: "https://www.paypal.com/ncp/payment/9KE9HH6LLW7J6"
  },
  {
    id: "onderhoud",
    naam: "Onderhoud",
    afdeling: "websites",
    prijs: 29,
    eenheid: "maand",
    weergave: "€29/mnd"
  },
  {
    id: "snelscan",
    naam: "SnelScan",
    afdeling: "snelscan",
    prijs: 29,
    eenheid: "eenmalig",
    weergave: "€29",
    paypalUrl: "https://www.paypal.com/ncp/payment/PLB-AFD5DCCXFW7V"
  },
  {
    id: "hardening-basis",
    naam: "Quickscan & Hardening Basis",
    afdeling: "beveiliging",
    prijs: 349,
    eenheid: "eenmalig",
    weergave: "€349",
    paypalUrl: "https://www.paypal.com/ncp/payment/8FZPN9YS7XMP4"
  },
  {
    id: "backend-test",
    naam: "Backend Test- & Stabiliteitspakket",
    afdeling: "backend-qa",
    prijs: 695,
    eenheid: "eenmalig",
    weergave: "€695",
    paypalUrl: "https://www.paypal.com/ncp/payment/DWTMNGSXNK5UW"
  },
  {
    id: "legacy",
    naam: "Legacy Modernisering",
    afdeling: "legacy",
    prijs: null,
    eenheid: "offerte",
    weergave: "op offerte"
  }
];

export const DEPARTMENT_IDS = DEPARTMENTS.map((d) => d.id);

export const TASK_STATUSES = ["open", "bezig", "klaar"];

export const REVENUE = {
  bedrag: 0,
  valuta: "EUR",
  weergave: "€0",
  toelichting: "Omzet blijft €0 tot er echt betaald is. Geen verzonnen klanten, reviews of cijfers."
};

export const ZERO_STATE = {
  leads: 0,
  offertes: 0,
  klanten: 0,
  omzet: REVENUE
};

export function seedTasks() {
  const now = "2026-01-15T09:00:00.000Z";
  return [
    {
      id: "taak-health",
      titel: "API-health van het kantoor controleren",
      afdeling: "backend-qa",
      status: "open",
      bron: "intern",
      gemaaktOp: now,
      bijgewerktOp: now
    },
    {
      id: "taak-headers",
      titel: "Security headers van het kantoor nalopen",
      afdeling: "beveiliging",
      status: "open",
      bron: "intern",
      gemaaktOp: now,
      bijgewerktOp: now
    },
    {
      id: "taak-env",
      titel: ".env-encryptieworkflow intern nalopen",
      afdeling: "beveiliging",
      status: "open",
      bron: "intern",
      gemaaktOp: now,
      bijgewerktOp: now
    },
    {
      id: "taak-snelscan",
      titel: "SnelScan-checklist intern nalopen",
      afdeling: "snelscan",
      status: "open",
      bron: "intern",
      gemaaktOp: now,
      bijgewerktOp: now
    },
    {
      id: "taak-pakketten",
      titel: "Websitepakketten Pagina, Plus en Onderhoud tonen",
      afdeling: "websites",
      status: "open",
      bron: "intern",
      gemaaktOp: now,
      bijgewerktOp: now
    },
    {
      id: "taak-leads",
      titel: "Leadconcepten lokaal houden — niets versturen",
      afdeling: "leadgeneratie",
      status: "open",
      bron: "intern",
      gemaaktOp: now,
      bijgewerktOp: now
    },
    {
      id: "taak-legacy",
      titel: "Legacy-modernisering alleen op offerte beschrijven",
      afdeling: "legacy",
      status: "open",
      bron: "intern",
      gemaaktOp: now,
      bijgewerktOp: now
    }
  ];
}

export function summarizeTasks(tasks) {
  const list = Array.isArray(tasks) ? tasks : [];
  return {
    totaal: list.length,
    open: list.filter((t) => t.status === "open").length,
    bezig: list.filter((t) => t.status === "bezig").length,
    klaar: list.filter((t) => t.status === "klaar").length
  };
}

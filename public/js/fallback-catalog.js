export const FALLBACK_STATE = {
  ok: true,
  studio: "Studio Velo",
  versie: "2.0.0-static",
  waarheid: "Geen verzonnen klanten, reviews of omzet. Omzet blijft €0.",
  cijfers: {
    leads: 0,
    offertes: 0,
    klanten: 0,
    omzet: { bedrag: 0, valuta: "EUR", weergave: "€0" }
  },
  afdelingen: [
    { id: "websites", naam: "Websites", kort: "Pagina, Plus en Onderhoud", kleur: "#22d3ee" },
    { id: "snelscan", naam: "SnelScan", kort: "Korte websitecheck", kleur: "#38bdf8" },
    { id: "beveiliging", naam: "Beveiliging & .env Hardening", kort: "Quickscan en hardening", kleur: "#fb7185" },
    { id: "backend-qa", naam: "Backend Testing & QA", kort: "Test- en stabiliteitspakket", kleur: "#a78bfa" },
    { id: "legacy", naam: "Legacy Modernisering", kort: "Maatwerk op offerte", kleur: "#fbbf24" },
    { id: "leadgeneratie", naam: "Leadgeneratie & Sales", kort: "Concepten, niets wordt verstuurd", kleur: "#34d399" },
    { id: "directie", naam: "Directie", kort: "Offerte, financiën en kluis", kleur: "#f59e0b" }
  ],
  pakketten: [
    { id: "pagina", naam: "Pagina", afdeling: "websites", weergave: "€349", paypalUrl: "https://www.paypal.com/ncp/payment/9WN28VY66UVGW" },
    { id: "plus", naam: "Plus", afdeling: "websites", weergave: "€549", paypalUrl: "https://www.paypal.com/ncp/payment/9KE9HH6LLW7J6" },
    { id: "onderhoud", naam: "Onderhoud", afdeling: "websites", weergave: "€29/mnd" },
    { id: "snelscan", naam: "SnelScan", afdeling: "snelscan", weergave: "€29", paypalUrl: "https://www.paypal.com/ncp/payment/PLB-AFD5DCCXFW7V" },
    { id: "hardening-basis", naam: "Quickscan & Hardening Basis", afdeling: "beveiliging", weergave: "€349", paypalUrl: "https://www.paypal.com/ncp/payment/8FZPN9YS7XMP4" },
    { id: "backend-test", naam: "Backend Test- & Stabiliteitspakket", afdeling: "backend-qa", weergave: "€695", paypalUrl: "https://www.paypal.com/ncp/payment/DWTMNGSXNK5UW" },
    { id: "legacy", naam: "Legacy Modernisering", afdeling: "legacy", weergave: "op offerte" }
  ],
  taken: { totaal: 7, open: 7, bezig: 0, klaar: 0 }
};

export const FALLBACK_TASKS = [
  { id: "taak-health", titel: "API-health van het kantoor controleren", afdeling: "backend-qa", status: "open" },
  { id: "taak-headers", titel: "Security headers van het kantoor nalopen", afdeling: "beveiliging", status: "open" },
  { id: "taak-env", titel: ".env-encryptieworkflow intern nalopen", afdeling: "beveiliging", status: "open" },
  { id: "taak-snelscan", titel: "SnelScan-checklist intern nalopen", afdeling: "snelscan", status: "open" },
  { id: "taak-pakketten", titel: "Websitepakketten Pagina, Plus en Onderhoud tonen", afdeling: "websites", status: "open" },
  { id: "taak-leads", titel: "Leadconcepten lokaal houden — niets versturen", afdeling: "leadgeneratie", status: "open" },
  { id: "taak-legacy", titel: "Legacy-modernisering alleen op offerte beschrijven", afdeling: "legacy", status: "open" }
];

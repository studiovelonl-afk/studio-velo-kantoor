# Studio Velo kantoor

3D-kantoor van Studio Velo, met een kleine API voor taken, health en lokale headerchecks. Omzet blijft **€0**. Er zijn geen verzonnen klanten, reviews of omzetcijfers. Niets wordt naar buiten verstuurd.

Live: [https://studio-velo-kantoor.netlify.app/](https://studio-velo-kantoor.netlify.app/)

## Wat erin zit

- 3D-kantoor met de afdelingen Websites, SnelScan, Beveiliging & .env Hardening, Backend Testing & QA, Legacy Modernisering, Leadgeneratie & Sales en Directie
- Pakketten: Pagina €349, Plus €549, Onderhoud €29/mnd, SnelScan €29, Quickscan & Hardening Basis €349, Backend Test- & Stabiliteitspakket €695, Legacy Modernisering op offerte
- Paneel **Taken & backend**: praat met `/api/*`, of valt terug op de statische catalogus
- Node-server, Netlify Functions én Cloudflare Pages Functions / Workers
- AES-256-GCM versleuteling voor `.env`

## Lokaal starten

```bash
npm start
```

Daarna: [http://127.0.0.1:8787](http://127.0.0.1:8787)

Ontwikkelen met herladen: `npm run dev`

Tests: `npm test`

## API

| Methode | Pad | Doel |
|---|---|---|
| GET | `/api/health` | Status, uptime, versie, opslag (`cloudflare-d1` of `geheugen`) en of versleutelde env geladen is. Nooit geheime waarden. |
| GET | `/api/office/state` | Afdelingen, pakketten, €0-cijfers, takensamenvatting |
| GET | `/api/tasks` | Takenlijst |
| POST | `/api/tasks` | Taak maken (`titel`, `afdeling`) |
| PATCH | `/api/tasks/:id` | Status of titel bijwerken |
| DELETE | `/api/tasks/:id` | Taak verwijderen |
| POST | `/api/security/headers-check` | Lokale score van aangeleverde headers. Geen externe scan. |

Op Netlify gaan `/api/*` via `netlify.toml` naar `/.netlify/functions/api/...`.
Op Cloudflare Pages gaan `/api` en `/api/*` naar `functions/api/`. De Worker-entrypoint `src/worker.mjs` gebruikt dezelfde API-logica.

## `.env` versleutelen

1. Kopieer `.env.example` naar `.env` en vul alleen echte waarden in als je die hebt.
2. Maak een sleutel: `npm run env:keygen` → schrijft `.velo-env.key` (niet committen).
3. Versleutel: `npm run env:encrypt` → `.env.enc`
4. Controleer: `npm run env:verify`
5. Terugzetten alleen lokaal: `npm run env:decrypt -- --out .env`

Runtime: de server leest `.env.enc` als `VELO_ENV_KEY` of `.velo-env.key` aanwezig is. Ontbrekende `process.env`-waarden worden aangevuld. Bestaande cloud-variabelen (Netlify) blijven leidend. Zonder sleutel valt de app terug op gewone omgevingsvariabelen.

`.env`, `.env.local`, `.env.*.local`, `*.key` en `.velo-env.key` staan in `.gitignore`.

Voorbeeld zonder echte geheimen: `fixtures/demo.env` en `.env.enc.example`. De demosleutel voor dat voorbeeld is 64 keer `a` en hoort **niet** bij een echte omgeving.

## Netlify

1. Import deze repository.
2. Build command: `npm test` (staat in `netlify.toml`).
3. Publish directory: `public`
4. Functions: `netlify/functions`

Zet `VELO_ENV_KEY` alleen in het Netlify-dashboard als je een versleuteld bestand gebruikt. Commit nooit de sleutel of een plaintext `.env`.

## Cloudflare Pages / Workers

Pages (aanbevolen):

1. Import deze repository in Cloudflare Pages.
2. Build command: `npm test`
3. Output directory: `public`
4. Functions staan in `functions/` en gebruiken dezelfde backend als de Node-server.

Of met Wrangler, als je Cloudflare-account gekoppeld is:

```bash
npx wrangler pages deploy public
```

Workers met static assets:

```bash
npx wrangler deploy
```

`wrangler.toml` wijst naar `src/worker.mjs` en `public`, met D1-binding `DB` naar `studio-velo-db`. `public/_headers` zet dezelfde security headers als de Node-server.

Op Cloudflare Pages/Workers gaan taken naar D1 (`migrations/0001_init.sql`). Als de tabel leeg is, zet de API de 7 interne starttaken. `GET /api/health` meldt `"opslag": "cloudflare-d1"`. Lokaal (`npm start`) en in tests zonder D1 blijft de opslag in geheugen of het lokale bestand, met `"opslag": "geheugen"`.

Migratie toepassen (eenmalig, als de tabel nog ontbreekt):

```bash
npx wrangler d1 execute studio-velo-db --remote --file=migrations/0001_init.sql
```

Omzet blijft €0.

## Waarheid

Omzet, leads, offertes en klanten blijven 0 tot er echte, bevestigde gegevens zijn.

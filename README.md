# Studio Velo kantoor

Gratis statische 3D-kantoorpagina. Omzet blijft €0. Niets wordt verstuurd.

Elke bot heeft een checklist van 3 stappen en een bewerkbaar concept. Afgeronde verslagen gaan via de Leider naar de lokale Kluis. Alles blijft in de browser.

De pagina gebruikt alleen `index.html` en laadt Three.js vanaf jsDelivr. Er is geen buildstap.

## GitHub Pages

Live zetten (eenmalig, gratis):

1. Open deze repository op GitHub.
2. Settings, dan Pages.
3. Branch: main, map: / (root). Save.

Daarna staat het kantoor op https://studiovelonl-afk.github.io/studio-velo-kantoor/

## Netlify

1. Ga naar [Netlify](https://app.netlify.com/) en kies **Add new site** → **Import an existing project**.
2. Koppel deze repository.
3. Laat het build command leeg. Zet de publish directory op `.` (de root).
4. Deploy.

Netlify serveert daarna dezelfde statische `index.html`.

## Lokaal bekijken

Open `index.html` via een lokale server, bijvoorbeeld:

```bash
python3 -m http.server 8000
```

Ga daarna naar http://127.0.0.1:8000

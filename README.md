# IronMiles – Rechtstexte

Öffentliche Fassung von Impressum und Datenschutzerklärung der App (GitHub Pages).
Quelle sind die Texte in der App (`src/legal/texts.ts` im Repo fitness-planning); die HTML-Dateien entstehen dort mit `npm run build:legal` (`docs/legal/`) und werden hierher kopiert. Hier nicht von Hand ändern.

## Admin-Cockpit

`cockpit/` ist die Verwaltungsseite unter ironmiles.de/cockpit/ (noindex). Sie enthält keine Daten: Zugang und Zahlen kommen aus der Datenbank (`admin_cockpit` in fitness-planning, `supabase/migrations/20261228220000_admin_cockpit.sql`) und nur nach Anmeldung mit zweitem Faktor. `cockpit/supabase.js` ist die unveränderte Datei `dist/umd/supabase.js` aus @supabase/supabase-js 2.119.0.

In `cockpit/index.html` steht hinter den Dateien eine Nummer (`?v=40`). Bei jeder Änderung an CSS oder JS erhöhen, sonst zeigen Browser bis zu zehn Minuten lang noch die alte Seite.

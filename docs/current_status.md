# Aktueller Stand

**Status:** Portfolio MVP v1.0 candidate - final UX review
**Aktualisiert:** 2026-08-09

## Implementiert

- klar erklärte Arbeitsweise von Datenübernahme bis Entscheidung
- vollständig deutschsprachige Benutzeroberfläche
- KPI-Berechnung aus Fahrzeug-, Fahrer-, Transport-, Touren-, Kraftstoff- und Kostendaten
- Flottenstatus, Routenprofitabilität und Kraftstoffkostentrend
- Fahrerübersicht mit Transporten, Strecke, Pünktlichkeit, Verspätung, Verbrauch und Vorfällen
- filterbares, per Tastatur bedienbares Transport- und Tourenregister
- direkt in der gewählten Tabellenzeile aufklappbare, kompakte Detailansicht mit Tour, Umsatz, Kosten und Marge
- schwellenwertbasierte Risikoliste für Verspätung, Kraftstoffkosten und schwache Routen
- kombinierbare Filter nach Status, Route, Fahrer, Kunde, Datum und Region
- validierter CSV-Import mit Beispiel-Datei und Wiederherstellung der Demodaten
- isolierter CSV-Analyseumfang ohne Beimischung alter Demo-Fahrzeuge oder -Fahrer
- fehlende optionale Werte als `Keine Daten` statt irreführender Nullwerte
- eigene Suche, Filterung, Sortierung und Paginierung in beiden operativen Tabellen
- zugängliche Tooltips für Flottenstatus und Kraftstoffkosten
- JSON-Snapshot sowie druckoptimierter PDF-Bericht
- responsive Desktop- und Mobile-Darstellung mit einklappbarer Navigation,
  kompakten Zwei-Spalten-Karten und drei Tabellenzeilen je mobiler Seite
- SEO-, Open-Graph-, robots- und Sitemap-Konfiguration für GitHub Pages

## Technische Grenze

Die Anwendung ist eine statische, clientseitige Portfolio-Demo. Importierte
Daten bleiben nur im aktuellen Browser-Arbeitsspeicher. Es gibt keine Anmeldung,
keine persistente Datenbank und keine Live-Verbindung zu einem TMS, ERP oder
Telematiksystem.

## Verifikation

Vor der Veröffentlichung werden JavaScript-Syntax, JSON-Struktur,
Datenbeziehungen, interne Dateipfade, SEO-Metadaten und die öffentliche
GitHub-Pages-Version geprüft.

## Mögliche Produktstufe nach v1.0

- authentifizierter Unternehmensbereich
- persistente Imports und Berichtshistorie
- konfigurierbare KPI-Grenzwerte
- TMS-, ERP- und Telematikadapter
- geplante PDF- und E-Mail-Berichte

Diese Punkte sind bewusst nicht Bestandteil des Portfolio-MVP v1.0.

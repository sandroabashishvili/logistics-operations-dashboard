# Logistics Operations Dashboard

![Northline Logistics Operations Dashboard](assets/images/dashboard-preview.jpg)

Ein interaktiver Portfolio-Prototyp eines maßgeschneiderten Operations- und
BI-Dashboards. Er verwandelt realistisch strukturierte, aber simulierte
Transport-, Touren-, Kraftstoff-, Fahrzeug- und Kostendaten in eine klare
Grundlage für operative Entscheidungen.

Das Dashboard beantwortet fünf zentrale Fragen: Welche Transporte benötigen
Aufmerksamkeit? Welche Routen sind profitabel? Wo sind Kosten ungewöhnlich
hoch? Wie ist der Flottenstatus? Was sollte ein Operations Manager zuerst
prüfen?

**Live-Demo:** [Dashboard öffnen](https://sandroabashishvili.github.io/logistics-operations-dashboard/)

- automatische Hell-/Dunkeldarstellung nach Systemeinstellung und bündige mobile Navigation

## Nutzen im Arbeitsalltag

Die CSV ist nur eine mögliche Datenquelle, zum Beispiel ein Export aus Excel,
einem TMS oder einem ERP. Das Dashboard ersetzt die wiederholte manuelle
Auswertung mit Formeln und Pivot-Tabellen: Es verbindet operative Datensätze,
berechnet Kennzahlen, markiert Risiken und stellt eine gefilterte
Entscheidungs- und Berichtssicht bereit.

## Was das Projekt demonstriert

- vollständig deutschsprachige Benutzeroberfläche
- KPI-Berechnung aus realistisch strukturierten Betriebsdaten
- Flottenstatus und Profitabilität einzelner Routen
- Kraftstoffkosten und operative Fahrerübersicht
- schwellenwertbasierte Erkennung verspäteter oder auffälliger Transporte
- kombinierbare Filter nach Status, Route, Fahrer, Kunde, Datum und Region
- aufklappbares Transportregister mit integrierter Touren-, Margen- und Kostenanalyse
- Tabellen mit eigener Suche, Filterung, Sortierung und 5/10/Alle-Paginierung
- zugängliche Diagramm-Tooltips mit Kosten-, Mengen- und Vergleichswerten
- validierter CSV-Import als realistischer Übergabeprozess
- Export der gefilterten Ansicht als JSON-Snapshot
- druckoptimierter Bericht für PDF oder Papier
- responsive Desktop- und Mobile-Ansicht mit kompakter Navigation und mobilen Tabellenkarten
- verständliche Leer-, Filter- und Bestätigungszustände
- SEO-, Open-Graph-, robots- und Sitemap-Konfiguration

## Lokal ansehen

Das Projekt hat weder Build-Schritt noch Paketabhängigkeiten:

```bash
git clone https://github.com/sandroabashishvili/logistics-operations-dashboard.git
cd logistics-operations-dashboard
python3 -m http.server 8000
```

Danach `http://127.0.0.1:8000/` öffnen.

## Projekt prüfen

Die Validierung benötigt keine zusätzlichen Pakete:

```bash
node tools/validate-project.mjs
```

Sie prüft Datenbeziehungen, KPI-Ausgabe, Risikoschwellen, isolierten CSV-Import,
fehlende optionale Werte, ID-Normalisierung und sicheres HTML-Escaping.

## CSV-Import testen

Die Datei [data/sample_import.csv](data/sample_import.csv) enthält einen
passenden Beispieldatensatz. Benötigte Spalten:

```text
load_id, client_name, pickup_city, delivery_city, driver_name,
vehicle_id, contract_price, status, fuel_cost, driver_cost
```

Fehlende Pflichtspalten werden vor dem Import verständlich gemeldet. Importierte
Einträge ersetzen den vollständigen Demo-Analyseumfang im Arbeitsspeicher;
Demo-Fahrzeuge oder -Fahrer werden nicht beigemischt. Fehlende optionale Werte
erscheinen als `Keine Daten` und werden nicht als Nullwerte interpretiert.
Der mitgelieferte Ausgangsdatensatz kann ohne Neuladen der
Seite wiederhergestellt werden.

## Berichte und Export

- **JSON-Snapshot exportieren** speichert sichtbaren Datenumfang, aktive Filter,
  Kennzahlen und gefilterte Transporte.
- **Drucken / als PDF speichern** aktiviert ein A4-Querformat und öffnet den Druckdialog
  des Browsers.

## Projektstruktur

```text
.
├── assets/
│   ├── css/
│   ├── images/
│   └── js/
├── data/
│   ├── mock_operations.json
│   └── sample_import.csv
├── docs/
├── tools/validate-project.mjs
├── robots.txt
├── sitemap.xml
└── index.html
```

## Status und Grenzen

Der aktuelle Stand ist ein abgeschlossenes Portfolio-MVP v1.0 mit
realistischen Mock-Daten und clientseitigen Berechnungen. Das Projekt behauptet keine
Live-Anbindung und ersetzt kein TMS- oder ERP-System. Sein Zweck ist die
Demonstration einer fokussierten, unternehmensspezifischen Analyse- und
Entscheidungssicht auf vorhandene operative Daten.

Eine nächste Produktstufe würde ein kleines Backend, authentifizierte
Arbeitsbereiche, persistierte Importe, geplante Berichte und Adapter für echte
TMS-/ERP-Daten benötigen.

## Dokumentation

- [Aktueller Stand](docs/current_status.md)
- [Datenübersicht](docs/data_map.md)
- [MVP-Schema](docs/mvp_schema.md)
- [Dashboard-Logik](docs/dashboard_logic.md)

## Autor

Sandro Abashishvili

[Portfolio](https://sandroabashishvili.github.io/) ·
[GitHub](https://github.com/sandroabashishvili) ·
[LinkedIn](https://www.linkedin.com/in/aleksandre-abashishvili-03417617a/)

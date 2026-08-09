# Dashboard-Logik

**Version:** 1.0
**Aktualisiert:** 2026-08-09

## Ziel

Das Dashboard beantwortet fünf operative Fragen:

1. Welche Transporte benötigen Aufmerksamkeit?
2. Welche Routen erwirtschaften eine gute oder schwache Marge?
3. Wo sind Kraftstoff- oder Betriebskosten ungewöhnlich hoch?
4. Wie ist der aktuelle Status der sichtbaren Fahrzeuge?
5. Was sollte ein Operations Manager zuerst prüfen?

## Kennzahlen

### Umsatz abgeschlossener Transporte

Summe von `loads.contract_price` für Transporte mit Status `DELIVERED` im
aktuell gefilterten Datenumfang.

### Fahrzeuge mit Status Aktiv

`Fahrzeuge mit Status ACTIVE / sichtbare Fahrzeuge * 100`.

Diese Kennzahl beschreibt den **Flottenstatus**, nicht die tatsächliche
Kapazitätsauslastung. Für eine echte Auslastungsquote wären beladene Tonnage,
freie Kapazität oder produktive Einsatzzeit erforderlich.

### Kraftstoffkosten je Tour

Summe von `fuel_events.total_cost` geteilt durch die Touren mit vorhandenem
Kraftstoffdatensatz. Der Trend zeigt ausschließlich tatsächlich vorhandene
Datentage und bezeichnet einen fehlenden Zeitraum nicht als Sieben-Tage-Trend.

### Verspätete Transporte

Anzahl sichtbarer Transporte mit Status `DELAYED`.

## Routenprofitabilität

Für jede Route werden Umsatz und alle bekannten Kosten zusammengeführt:

`Marge = (Umsatz - Gesamtkosten) / Umsatz * 100`.

Die Gesamtkosten umfassen Kraftstoff, Maut, Fahrer, Wartung und Vertragsstrafen.

## Fahrerübersicht

Je Fahrer werden Tourenzahl, Pünktlichkeitsquote, Liter je 100 Kilometer und
Vorfälle zusammengefasst. Die Zustände `Unauffällig`, `Beobachten`, `Prüfen`
und `Keine Daten` sind operative Hinweise. Sie sind ausdrücklich keine
Personalbewertung; bei nur wenigen Touren wäre eine belastbare Bewertung nicht
möglich.

## Operative Risiken

Die Risikoliste zeigt nur Fälle, die definierte Schwellen überschreiten:

- Transporte mit mindestens 120 Minuten Verspätung
- Touren mit Kraftstoffkosten von mehr als 125 % des Durchschnitts
- Routen mit weniger als 10 % Marge, sofern alle Kostendaten vorliegen

Die Hinweise sind Entscheidungshilfen für die Demo und keine automatischen
Dispositionsempfehlungen eines produktiven TMS. Fehlen optionale Kosten,
erscheint die berechnete Marge als vorläufig und wird nicht als Risikofall
gewertet.

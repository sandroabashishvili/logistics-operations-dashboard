# MVP-Schema und CSV-Importvertrag

**Version:** 1.0
**Aktualisiert:** 2026-08-09

## Pflichtspalten

Eine importierte CSV benötigt mindestens:

```text
load_id,client_name,pickup_city,delivery_city,driver_name,
vehicle_id,contract_price,status,fuel_cost,driver_cost
```

Fehlende Pflichtspalten werden vor der Berechnung gemeldet. Weitere unterstützte
Spalten stehen in `data/sample_import.csv`.

## Unterstützte Zusatzspalten

- `trip_id`, `plate_number`, `vehicle_status`, `route_name`
- `distance_km`, `departure_at`, `arrival_at`, `delay_minutes`
- `scheduled_delivery_at`, `actual_delivery_at`
- `toll_cost`, `maintenance_cost`, `penalty_cost`
- `liters`, `total_fuel_cost`, `fuel_date`
- `incident_count`, `capacity_tons`, `vehicle_type`

## Importverhalten

- CSV-Werte werden im Browser gelesen und nicht an einen Server gesendet
- Statuswerte werden intern in Großbuchstaben normalisiert
- fehlende optionale Werte bleiben `null` und erscheinen als `Keine Daten`
- die importierten Daten bilden einen isolierten Analyseumfang im Arbeitsspeicher
- Fahrzeuge und Fahrer werden ausschließlich aus der aktuellen Importdatei aufgebaut
- alte Demo-Fahrzeuge und -Fahrer werden nicht mit Importdaten vermischt
- mit Demodaten wiederherstellen wird der Ausgangszustand erneut geladen

## Nicht Bestandteil des MVP

- persistente Uploads
- Benutzerrechte
- serverseitige Validierung
- TMS- oder ERP-Synchronisation
- automatische Berichtsverteilung

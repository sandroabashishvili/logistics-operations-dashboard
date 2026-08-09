# Datenmodell

**Version:** 1.0
**Aktualisiert:** 2026-08-09

Die kanonische Beispieldatei ist `data/mock_operations.json`.

## vehicles

`vehicle_id`, `plate_number`, `type`, `status`, `capacity_tons`,
`assigned_driver_id`

## drivers

`driver_id`, `full_name`, `assigned_vehicle_id`, `active_status`,
`incident_count`

## loads

`load_id`, `client_name`, `pickup_city`, `delivery_city`, `contract_price`,
`status`, `scheduled_delivery_at`, `actual_delivery_at`

## trips

`trip_id`, `load_id`, `driver_id`, `vehicle_id`, `route_name`, `distance_km`,
`departure_at`, `arrival_at`, `delay_minutes`

## fuel_events

`fuel_event_id`, `trip_id`, `vehicle_id`, `date`, `liters`, `total_cost`

## cost_summary

`trip_id`, `fuel_cost`, `toll_cost`, `driver_cost`, `maintenance_cost`,
`penalty_cost`

## Fehlende Werte

Pflichtwerte des Importvertrags müssen vorhanden sein. Optionale Werte wie
Distanz, Verspätung, Liter, Kapazität oder einzelne Kostenarten bleiben bei
fehlender Quelle `null`. Die Oberfläche zeigt dafür `Keine Daten`; sie leitet
daraus weder Pünktlichkeit noch eine Null-Kosten-Aussage ab. Ein fehlender
Fahrzeugstatus wird intern als `UNKNOWN` geführt.

## Beziehungen

- jede Tour verweist auf einen Transport, einen Fahrer und ein Fahrzeug
- jeder Kraftstoffeintrag verweist auf eine Tour und ein Fahrzeug
- jeder Kostensatz verweist auf eine Tour
- Dashboard-Werte werden aus diesen Beziehungen abgeleitet und nicht im HTML fest berechnet

## Mögliche spätere Erweiterungen

Wartungsaufträge, Rechnungen, Kundenverträge, Telematikdaten und Benutzerkonten
gehören nicht zum v1.0-Datensatz.

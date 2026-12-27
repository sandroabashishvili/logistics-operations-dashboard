import assert from "node:assert/strict";
import fs from "node:fs";
import { buildDashboardData } from "../assets/js/modules/dashboard-data.js";
import {
  buildImportedDataset,
  parseCsv,
  safeIdentifier,
} from "../assets/js/modules/import-flow.js";

const rawData = JSON.parse(fs.readFileSync(new URL("../data/mock_operations.json", import.meta.url), "utf8"));
const sampleCsv = fs.readFileSync(new URL("../data/sample_import.csv", import.meta.url), "utf8");
const indexHtml = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");

const tripIds = new Set(rawData.trips.map((item) => item.trip_id));
const loadIds = new Set(rawData.loads.map((item) => item.load_id));
const driverIds = new Set(rawData.drivers.map((item) => item.driver_id));
const vehicleIds = new Set(rawData.vehicles.map((item) => item.vehicle_id));

rawData.trips.forEach((trip) => {
  assert(loadIds.has(trip.load_id), `Unbekannter Transport: ${trip.load_id}`);
  assert(driverIds.has(trip.driver_id), `Unbekannter Fahrer: ${trip.driver_id}`);
  assert(vehicleIds.has(trip.vehicle_id), `Unbekanntes Fahrzeug: ${trip.vehicle_id}`);
});
rawData.fuel_events.forEach((item) => assert(tripIds.has(item.trip_id)));
rawData.cost_summary.forEach((item) => assert(tripIds.has(item.trip_id)));

const dashboard = buildDashboardData(rawData);
assert.equal(dashboard.kpis.length, 4);
assert(dashboard.overview.overallMarginPct > 0);
assert(dashboard.routes.length > 0);
assert(dashboard.loads.length > 0);
assert(dashboard.drivers.every((driver) => typeof driver.distance === "string"));
assert(dashboard.drivers.every((driver) => typeof driver.delay === "string"));
assert(dashboard.kpis.some((item) => item.label === "Umsatz abgeschlossener Transporte"));
assert(dashboard.kpis.some((item) => item.label === "Fahrzeuge mit Status Aktiv"));
assert(dashboard.utilization.some((item) => item.key === "ACTIVE" && item.label === "Aktiv"));
assert.equal(dashboard.fuelTrend.length, 30);
assert(dashboard.risks.every((item) => !item.tags.includes("Niedrige Marge")));

const parsed = parseCsv(sampleCsv);
const requiredColumns = [
  "load_id", "client_name", "pickup_city", "delivery_city", "driver_name",
  "vehicle_id", "contract_price", "status", "fuel_cost", "driver_cost",
];
requiredColumns.forEach((column) => assert(parsed.headers.includes(column)));
const imported = buildImportedDataset(rawData, parsed.rows);
assert.equal(imported.loads.length, parsed.rows.length);
assert.equal(imported.trips.length, parsed.rows.length);
assert.equal(imported.vehicles.length, new Set(parsed.rows.map((row) => row.vehicle_id)).size);
assert.equal(imported.drivers.length, new Set(parsed.rows.map((row) => row.driver_name)).size);
assert.equal(safeIdentifier("A <bad> ID", "fallback"), "A-bad-ID");

const missingOptional = buildImportedDataset(rawData, [{
  load_id: "MISSING-1",
  client_name: "Testkunde",
  pickup_city: "Kassel",
  delivery_city: "Berlin",
  driver_name: "Testfahrer",
  vehicle_id: "TEST-V-1",
  contract_price: "500",
  status: "IN_TRANSIT",
  fuel_cost: "120",
  driver_cost: "180",
}]);
const missingDashboard = buildDashboardData(missingOptional);
assert.equal(missingDashboard.loads[0].distanceKm, null);
assert.equal(missingDashboard.loads[0].delayMinutes, null);
assert.equal(missingDashboard.loads[0].tollCost, null);
assert.equal(missingDashboard.drivers[0].onTime, "Keine Daten");
assert.equal(missingDashboard.utilization[0].key, "UNKNOWN");

const hostile = structuredClone(rawData);
hostile.loads[0].client_name = "<img src=x onerror=alert(1)>";
const escaped = buildDashboardData(hostile);
assert(escaped.loads.some((item) => item.client.includes("&lt;img")));
assert(indexHtml.includes("Transport- und Tourenregister"));
assert(!indexHtml.includes("data-load-drawer"));
assert(indexHtml.includes('data-table-controls="drivers"'));
assert(indexHtml.includes('data-table-controls="loads"'));
assert(indexHtml.includes("data-chart-tooltip"));
assert(!indexHtml.includes(">7 Tage<"));

console.log(`OK: ${rawData.loads.length} Transporte, ${rawData.trips.length} Touren, ${parsed.rows.length} CSV-Zeilen`);

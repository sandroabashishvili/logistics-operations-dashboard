import { UTILIZATION_COLORS } from "./constants.js";
import { euro, percent, dayLabel, statusLabel, escapeHtml } from "./formatters.js";
import { filterRawData } from "./filters.js";

const COST_FIELDS = [
  "fuel_cost",
  "toll_cost",
  "driver_cost",
  "maintenance_cost",
  "penalty_cost",
];

function summarizeCosts(costs = {}) {
  const values = COST_FIELDS.map((field) => costs[field]);
  return {
    total: values.reduce(
      (sum, value) =>
        value === null || value === undefined || value === ""
          ? sum
          : sum + Number(value),
      0,
    ),
    complete: values.every(
      (value) => value !== null && value !== undefined && value !== "",
    ),
  };
}

export function buildDashboardData(rawData) {
  const filteredRawData = filterRawData(rawData);
  const vehicles = filteredRawData.vehicles || [];
  const drivers = filteredRawData.drivers || [];
  const loads = filteredRawData.loads || [];
  const trips = filteredRawData.trips || [];
  const fuelEvents = filteredRawData.fuel_events || [];
  const costSummary = filteredRawData.cost_summary || [];

  const loadById = Object.fromEntries(loads.map((load) => [load.load_id, load]));
  const driverById = Object.fromEntries(drivers.map((driver) => [driver.driver_id, driver]));
  const vehicleById = Object.fromEntries(vehicles.map((vehicle) => [vehicle.vehicle_id, vehicle]));
  const costByTripId = Object.fromEntries(costSummary.map((item) => [item.trip_id, item]));
  const fuelByTripId = fuelEvents.reduce((acc, item) => {
    acc[item.trip_id] = (acc[item.trip_id] || 0) + Number(item.total_cost || 0);
    return acc;
  }, {});
  const litersByTripId = fuelEvents.reduce((acc, item) => {
    if (item.liters === null || item.liters === undefined || item.liters === "") {
      return acc;
    }
    acc[item.trip_id] = (acc[item.trip_id] || 0) + Number(item.liters);
    return acc;
  }, {});

  const deliveredLoads = loads.filter((load) => load.status === "DELIVERED");
  const delayedLoads = loads.filter((load) => load.status === "DELAYED");
  const monthlyRevenue = deliveredLoads.reduce(
    (sum, load) => sum + Number(load.contract_price || 0),
    0,
  );
  const fuelTotal = fuelEvents.reduce((sum, item) => sum + Number(item.total_cost || 0), 0);
  const fueledTripCount = new Set(
    fuelEvents.filter((item) => Number.isFinite(Number(item.total_cost))).map((item) => item.trip_id),
  ).size;
  const utilizationPct = vehicles.length
    ? (vehicles.filter((vehicle) => vehicle.status === "ACTIVE").length / vehicles.length) * 100
    : 0;

  const routeMap = new Map();
  trips.forEach((trip) => {
    const load = loadById[trip.load_id];
    const costs = costByTripId[trip.trip_id] || {};
    if (!load) return;
    const key = trip.route_name;
    const revenue = Number(load.contract_price || 0);
    const costState = summarizeCosts(costs);
    const current = routeMap.get(key) || {
      lane: key,
      revenue: 0,
      cost: 0,
      costComplete: true,
    };
    current.revenue += revenue;
    current.cost += costState.total;
    current.costComplete = current.costComplete && costState.complete;
    routeMap.set(key, current);
  });

  const routeTotals = Array.from(routeMap.values()).reduce(
    (totals, route) => ({
      revenue: totals.revenue + route.revenue,
      cost: totals.cost + route.cost,
    }),
    { revenue: 0, cost: 0 },
  );
  const overallMarginPct = routeTotals.revenue
    ? ((routeTotals.revenue - routeTotals.cost) / routeTotals.revenue) * 100
    : 0;

  const routes = Array.from(routeMap.values())
    .map((route) => ({
      lane: route.lane,
      margin: route.revenue > 0 ? ((route.revenue - route.cost) / route.revenue) * 100 : 0,
      costComplete: route.costComplete,
    }))
    .sort((a, b) => b.margin - a.margin)
    .slice(0, 6);

  const utilizationCounts = vehicles.reduce((acc, vehicle) => {
    acc[vehicle.status] = (acc[vehicle.status] || 0) + 1;
    return acc;
  }, {});
  const utilization = Object.entries(utilizationCounts).map(([label, count]) => ({
    label: statusLabel(label),
    key: label,
    count,
    color: UTILIZATION_COLORS[label] || "#8ea5b6",
    vehicles: vehicles
      .filter((vehicle) => vehicle.status === label)
      .map((vehicle) => escapeHtml(vehicle.plate_number || vehicle.vehicle_id)),
  }));

  const fuelTrendMap = fuelEvents.reduce((acc, item) => {
    if (!item.date) return acc;
    const current = acc[item.date] || { value: 0, liters: 0, hasLiters: false, trips: new Set() };
    current.value += Number(item.total_cost || 0);
    if (item.liters !== null && item.liters !== undefined && item.liters !== "") {
      current.liters += Number(item.liters);
      current.hasLiters = true;
    }
    current.trips.add(item.trip_id);
    acc[item.date] = current;
    return acc;
  }, {});
  const fuelTrend = Object.entries(fuelTrendMap)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, item]) => ({
      day: dayLabel(date),
      date,
      value: item.value,
      liters: item.hasLiters ? item.liters : null,
      tripCount: item.trips.size,
    }));
  const avgFuel = fuelTrend.length
    ? fuelTrend.reduce((sum, item) => sum + item.value, 0) / fuelTrend.length
    : 0;
  const bestFuelDay = fuelTrend.reduce(
    (best, item) => (item.value < best.value ? item : best),
    fuelTrend[0] || { day: "—", value: 0 },
  );
  const worstFuelDay = fuelTrend.reduce(
    (worst, item) => (item.value > worst.value ? item : worst),
    fuelTrend[0] || { day: "—", value: 0 },
  );

  const driverRows = drivers
    .map((driver) => {
      const driverTrips = trips.filter((trip) => trip.driver_id === driver.driver_id);
      const loadsCompleted = driverTrips.length;
      const onTimeTrips = driverTrips.filter(
        (trip) =>
          trip.delay_minutes !== null &&
          trip.delay_minutes !== undefined &&
          Number(trip.delay_minutes) <= 15,
      ).length;
      const tripsWithDelay = driverTrips.filter(
        (trip) => trip.delay_minutes !== null && trip.delay_minutes !== undefined,
      );
      const onTimeRatio = tripsWithDelay.length
        ? (onTimeTrips / tripsWithDelay.length) * 100
        : null;
      const tripsWithDistance = driverTrips.filter(
        (trip) => trip.distance_km !== null && trip.distance_km !== undefined,
      );
      const totalDistance = driverTrips.reduce(
        (sum, trip) => sum + Number(trip.distance_km ?? 0),
        0,
      );
      const totalDelayMinutes = tripsWithDelay.reduce(
        (sum, trip) => sum + Number(trip.delay_minutes),
        0,
      );
      const tripsWithFuel = driverTrips.filter(
        (trip) => litersByTripId[trip.trip_id] !== undefined,
      );
      const totalFuelLiters = tripsWithFuel.reduce(
        (sum, trip) => sum + Number(litersByTripId[trip.trip_id]),
        0,
      );
      const fuelPer100Km =
        tripsWithDistance.length && tripsWithFuel.length && totalDistance
          ? (totalFuelLiters / totalDistance) * 100
          : null;
      const incidentCount =
        driver.incident_count === null || driver.incident_count === undefined
          ? null
          : Number(driver.incident_count);
      let status = "Unauffällig";
      if (!tripsWithDelay.length && incidentCount === null) {
        status = "Keine Daten";
      } else if (
        (incidentCount !== null && incidentCount >= 2) ||
        tripsWithDelay.some((trip) => Number(trip.delay_minutes) >= 120)
      ) {
        status = "Prüfen";
      } else if (
        incidentCount === 1 ||
        tripsWithDelay.some((trip) => Number(trip.delay_minutes) > 15)
      ) {
        status = "Beobachten";
      }
      return {
        name: escapeHtml(driver.full_name),
        truck: escapeHtml(vehicleById[driver.assigned_vehicle_id]?.plate_number || "—"),
        loads: loadsCompleted,
        distance: tripsWithDistance.length
          ? Math.round(totalDistance).toLocaleString("de-DE") + " km"
          : "Keine Daten",
        distanceValue: tripsWithDistance.length ? totalDistance : null,
        onTime: onTimeRatio === null ? "Keine Daten" : percent(onTimeRatio),
        delay:
          !tripsWithDelay.length
            ? "Keine Daten"
            : totalDelayMinutes >= 60
            ? Math.floor(totalDelayMinutes / 60) + " h " + (totalDelayMinutes % 60 ? totalDelayMinutes % 60 + " min" : "")
            : totalDelayMinutes
              ? totalDelayMinutes + " min"
              : "—",
        delayMinutes: tripsWithDelay.length ? totalDelayMinutes : null,
        fuel: fuelPer100Km,
        incidents: incidentCount === null ? "Keine Daten" : incidentCount,
        status,
      };
    })
    .sort((a, b) => b.loads - a.loads);

  const risks = [];
  delayedLoads.forEach((load) => {
    const trip = trips.find((item) => item.load_id === load.load_id);
    if (!trip || trip.delay_minutes === null || trip.delay_minutes === undefined || Number(trip.delay_minutes) < 120) return;
    const driver = driverById[trip.driver_id];
    risks.push({
      title: "Transport #" + load.load_id,
      text: "Die ETA auf " + trip.route_name + " hat sich um " + Math.round(Number(trip.delay_minutes || 0) / 60) + " Stunden verschoben. Bei weiterer Verzögerung drohen Vertragsstrafen und Margenverlust.",
      tags: [trip.route_name, "ETA-Risiko", "Fahrer: " + (driver?.full_name || "Unbekannt")],
    });
  });

  const highFuelTrip = trips
    .map((trip) => ({ trip, fuelCost: Number(fuelByTripId[trip.trip_id] || 0) }))
    .sort((a, b) => b.fuelCost - a.fuelCost)[0];
  const avgFuelPerFueledTrip = fueledTripCount ? fuelTotal / fueledTripCount : 0;
  if (highFuelTrip && highFuelTrip.fuelCost > avgFuelPerFueledTrip * 1.25) {
    const vehicle = vehicleById[highFuelTrip.trip.vehicle_id];
    const deviationPct = avgFuelPerFueledTrip
      ? ((highFuelTrip.fuelCost - avgFuelPerFueledTrip) / avgFuelPerFueledTrip) * 100
      : 0;
    risks.push({
      title: "Fahrzeug " + (vehicle?.plate_number || highFuelTrip.trip.vehicle_id),
      text: "Die Kraftstoffkosten dieser Tour liegen " + deviationPct.toFixed(0) + "% über dem Durchschnitt je betankter Tour. Route, Verbrauch und Wartungszustand prüfen.",
      tags: ["Kraftstoffabweichung", highFuelTrip.trip.route_name, euro(highFuelTrip.fuelCost)],
    });
  }

  const weakRoute = routes.filter((route) => route.costComplete && route.margin < 10).at(-1);
  if (weakRoute) {
    risks.push({
      title: "Route " + weakRoute.lane,
      text: "Diese Route hat im aktuellen Datenumfang die schwächste Marge. Preis, Maut und Verzögerungsrisiko sollten geprüft werden.",
      tags: ["Niedrige Marge", weakRoute.lane, "Preisprüfung"],
    });
  }

  const loadRows = trips
    .map((trip) => {
      const load = loadById[trip.load_id];
      const driver = driverById[trip.driver_id];
      const vehicle = vehicleById[trip.vehicle_id];
      const costs = costByTripId[trip.trip_id] || {};
      const costState = summarizeCosts(costs);
      if (!load) return null;
      return {
        loadId: escapeHtml(load.load_id),
        tripId: escapeHtml(trip.trip_id),
        client: escapeHtml(load.client_name),
        lane: escapeHtml(trip.route_name),
        truck: escapeHtml(vehicle?.plate_number || "—"),
        driver: escapeHtml(driver?.full_name || "Unbekannt"),
        status: String(load.status || "").toLowerCase(),
        statusLabel: escapeHtml(statusLabel(load.status || "UNBEKANNT")),
        revenue: euro(Number(load.contract_price || 0)),
        revenueValue: Number(load.contract_price || 0),
        delayMinutes:
          trip.delay_minutes === null || trip.delay_minutes === undefined
            ? null
            : Number(trip.delay_minutes),
        pickup: escapeHtml(load.pickup_city),
        delivery: escapeHtml(load.delivery_city),
        distanceKm:
          trip.distance_km === null || trip.distance_km === undefined
            ? null
            : Number(trip.distance_km),
        departureAt: escapeHtml(trip.departure_at || "—"),
        arrivalAt: escapeHtml(trip.arrival_at || "—"),
        fuelCost:
          costs.fuel_cost === null || costs.fuel_cost === undefined
            ? null
            : Number(costs.fuel_cost),
        tollCost:
          costs.toll_cost === null || costs.toll_cost === undefined
            ? null
            : Number(costs.toll_cost),
        driverCost:
          costs.driver_cost === null || costs.driver_cost === undefined
            ? null
            : Number(costs.driver_cost),
        maintenanceCost:
          costs.maintenance_cost === null || costs.maintenance_cost === undefined
            ? null
            : Number(costs.maintenance_cost),
        penaltyCost:
          costs.penalty_cost === null || costs.penalty_cost === undefined
            ? null
            : Number(costs.penalty_cost),
        totalCost: costState.total,
        costComplete: costState.complete,
        marginPct:
          Number(load.contract_price || 0) > 0
            ? ((Number(load.contract_price || 0) - costState.total) / Number(load.contract_price || 0)) *
              100
            : 0,
      };
    })
    .filter(Boolean)
    .sort((a, b) => (b.delayMinutes ?? -1) - (a.delayMinutes ?? -1));

  return {
    overview: {
      activeVehicles: vehicles.filter((vehicle) => vehicle.status === "ACTIVE").length,
      totalVehicles: vehicles.length,
      openLoads: loads.filter((load) => load.status !== "DELIVERED").length,
      overallMarginPct,
    },
    kpis: [
      { label: "Umsatz abgeschlossener Transporte", value: euro(monthlyRevenue), tone: "good" },
      {
        label: "Fahrzeuge mit Status Aktiv",
        value: percent(utilizationPct),
        tone: utilizationPct >= 75 ? "good" : "warn",
      },
      {
        label: "Kraftstoffkosten je Tour",
        value: euro(fueledTripCount ? fuelTotal / fueledTripCount : 0),
        tone: fueledTripCount && fuelTotal / fueledTripCount > 380 ? "warn" : "good",
      },
      {
        label: "Verspätete Transporte",
        value: String(delayedLoads.length),
        tone: delayedLoads.length ? "bad" : "good",
      },
    ],
    routes: routes.map((route) => ({ ...route, lane: escapeHtml(route.lane) })),
    utilization,
    fuelTrend,
    fuelSummary: [
      { label: "Ø pro Datentag", value: euro(avgFuel) },
      { label: "Günstigster Tag", value: bestFuelDay.day },
      { label: "Teuerster Tag", value: worstFuelDay.day },
    ],
    drivers: driverRows,
    loads: loadRows,
    risks: risks.slice(0, 3).map((risk) => ({
      ...risk,
      title: escapeHtml(risk.title),
      text: escapeHtml(risk.text),
      tags: risk.tags.map(escapeHtml),
    })),
  };
}

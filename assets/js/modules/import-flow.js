const REQUIRED_COLUMNS = [
  "load_id",
  "client_name",
  "pickup_city",
  "delivery_city",
  "driver_name",
  "vehicle_id",
  "contract_price",
  "status",
  "fuel_cost",
  "driver_cost",
];

export function parseCsv(text) {
  const rows = [];
  let current = "";
  let row = [];
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const nextChar = text[index + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        current += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === "," && !inQuotes) {
      row.push(current.trim());
      current = "";
      continue;
    }

    if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && nextChar === "\n") {
        index += 1;
      }
      row.push(current.trim());
      if (row.some((cell) => cell !== "")) {
        rows.push(row);
      }
      row = [];
      current = "";
      continue;
    }

    current += char;
  }

  if (current !== "" || row.length) {
    row.push(current.trim());
    if (row.some((cell) => cell !== "")) {
      rows.push(row);
    }
  }

  if (!rows.length) {
    return { headers: [], rows: [] };
  }

  const headers = rows[0].map((header) => header.trim().toLowerCase());
  return {
    headers,
    rows: rows.slice(1).map((cells) =>
      Object.fromEntries(headers.map((header, index) => [header, cells[index] ?? ""])),
    ),
  };
}

function numberValue(value, fallback = 0) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
}

function optionalNumberValue(value) {
  if (value === null || value === undefined || String(value).trim() === "") {
    return null;
  }
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

export function safeIdentifier(value, fallback) {
  const normalized = String(value || "")
    .trim()
    .replace(/[^A-Za-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  return normalized || fallback;
}

function csvDriverId(name, index) {
  return `CSV-D-${String(index + 1).padStart(2, "0")}`;
}

function normalizeStatus(status) {
  return String(status || "PLANNED").trim().toUpperCase() || "PLANNED";
}

export function buildImportedDataset(_baseData, rows) {
  const drivers = [];
  const vehicles = [];
  const driverIdByName = new Map();
  const vehicleById = new Map();

  const loads = [];
  const trips = [];
  const fuelEvents = [];
  const costSummary = [];

  rows.forEach((row, index) => {
    const driverName = row.driver_name || `Importierter Fahrer ${index + 1}`;
    const driverKey = String(driverName).trim().toLowerCase();
    let driverId = driverIdByName.get(driverKey);
    const vehicleId = safeIdentifier(row.vehicle_id, `CSV-V-${String(index + 1).padStart(3, "0")}`);
    const plateNumber = row.plate_number || vehicleId;

    if (!driverId) {
      driverId = csvDriverId(driverName, driverIdByName.size);
      driverIdByName.set(driverKey, driverId);
      drivers.push({
        driver_id: driverId,
        full_name: driverName,
        assigned_vehicle_id: vehicleId,
        active_status: true,
        incident_count: optionalNumberValue(row.incident_count),
      });
    }

    if (!vehicleById.has(vehicleId)) {
      vehicleById.set(vehicleId, {
        vehicle_id: vehicleId,
        plate_number: plateNumber,
        type: row.vehicle_type || "Sattelzug",
        status: row.vehicle_status || "UNKNOWN",
        capacity_tons: optionalNumberValue(row.capacity_tons),
        assigned_driver_id: driverId,
      });
      vehicles.push(vehicleById.get(vehicleId));
    }

    const loadId = safeIdentifier(row.load_id, `CSV-L-${String(index + 1).padStart(4, "0")}`);
    const tripId = safeIdentifier(row.trip_id, `CSV-T-${String(index + 1).padStart(3, "0")}`);
    const pickupCity = row.pickup_city || "Unbekannt";
    const deliveryCity = row.delivery_city || "Unbekannt";
    const departureAt = row.departure_at || "";
    const arrivalAt = row.arrival_at || "";
    const scheduledDeliveryAt = row.scheduled_delivery_at || arrivalAt || "";
    const actualDeliveryAt = normalizeStatus(row.status) === "DELIVERED" ? arrivalAt : "";
    const routeName = row.route_name || `${pickupCity} -> ${deliveryCity}`;
    const fuelDate = row.fuel_date || departureAt.slice(0, 10) || "2026-04-04";

    loads.push({
      load_id: loadId,
      client_name: row.client_name || `Importierter Kunde ${index + 1}`,
      pickup_city: pickupCity,
      delivery_city: deliveryCity,
      contract_price: numberValue(row.contract_price, 0),
      status: normalizeStatus(row.status),
      scheduled_delivery_at: scheduledDeliveryAt,
      actual_delivery_at: actualDeliveryAt,
    });

    trips.push({
      trip_id: tripId,
      load_id: loadId,
      driver_id: driverId,
      vehicle_id: vehicleId,
      route_name: routeName,
      distance_km: optionalNumberValue(row.distance_km),
      departure_at: departureAt,
      arrival_at: arrivalAt,
      delay_minutes: optionalNumberValue(row.delay_minutes),
    });

    fuelEvents.push({
      fuel_event_id: row.fuel_event_id || `CSV-F-${String(index + 1).padStart(3, "0")}`,
      trip_id: tripId,
      vehicle_id: vehicleId,
      date: fuelDate,
      liters: optionalNumberValue(row.liters),
      total_cost: numberValue(row.total_fuel_cost || row.fuel_cost, 0),
    });

    costSummary.push({
      trip_id: tripId,
      fuel_cost: numberValue(row.fuel_cost, 0),
      toll_cost: optionalNumberValue(row.toll_cost),
      driver_cost: numberValue(row.driver_cost, 0),
      maintenance_cost: optionalNumberValue(row.maintenance_cost),
      penalty_cost: optionalNumberValue(row.penalty_cost),
    });
  });

  return {
    vehicles,
    drivers,
    loads,
    trips,
    fuel_events: fuelEvents,
    cost_summary: costSummary,
  };
}

function renderImportPreview(rows) {
  const previewNode = document.querySelector("[data-import-preview]");
  if (!previewNode) return;
  if (!rows.length) {
    previewNode.innerHTML = "";
    return;
  }

  const clientCount = new Set(rows.map((row) => row.client_name || "")).size;
  const laneCount = new Set(
    rows.map((row) => row.route_name || `${row.pickup_city || "Unbekannt"} -> ${row.delivery_city || "Unbekannt"}`),
  ).size;
  const driverCount = new Set(rows.map((row) => row.driver_name || "")).size;
  const revenue = rows.reduce((sum, row) => sum + numberValue(row.contract_price, 0), 0);

  previewNode.innerHTML = `
    <article class="import-preview-card">
      <span>Importierte Zeilen</span>
      <strong>${rows.length}</strong>
    </article>
    <article class="import-preview-card">
      <span>Kunden</span>
      <strong>${clientCount}</strong>
    </article>
    <article class="import-preview-card">
      <span>Routen</span>
      <strong>${laneCount}</strong>
    </article>
    <article class="import-preview-card">
      <span>Umsatz</span>
      <strong>EUR ${Math.round(revenue).toLocaleString()}</strong>
    </article>
    <article class="import-preview-card">
      <span>Fahrer</span>
      <strong>${driverCount}</strong>
    </article>
  `;
}

function setImportStatus(message) {
  const statusNode = document.querySelector("[data-import-status]");
  if (!statusNode) return;
  statusNode.textContent = message;
}

export function bindCsvImport({ getBaseRawData, onImport, onRestore }) {
  const fileInput = document.querySelector("[data-import-file]");
  const fileNameNode = document.querySelector("[data-import-file-name]");
  const restoreButton = document.querySelector("[data-restore-mock]");
  if (!fileInput || !restoreButton) return;

  fileInput.addEventListener("change", async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    if (fileNameNode) {
      fileNameNode.textContent = file.name;
    }

    try {
      const text = await file.text();
      const { headers, rows } = parseCsv(text);
      if (!rows.length) {
        setImportStatus("Die hochgeladene CSV ist leer oder konnte nicht gelesen werden.");
         renderImportPreview([]);
        return;
      }

      const missingColumns = REQUIRED_COLUMNS.filter((column) => !headers.includes(column));
      if (missingColumns.length) {
        setImportStatus("Fehlende Pflichtspalten: " + missingColumns.join(", ") + ".");
        renderImportPreview([]);
        return;
      }

      const importedData = buildImportedDataset(getBaseRawData(), rows);
      renderImportPreview(rows);
      setImportStatus(
        rows.length + " CSV-Zeilen importiert. Das Dashboard zeigt jetzt die hochgeladenen Transport-, Touren-, Kraftstoff- und Kostendaten.",
      );
      onImport(importedData, file.name);
    } catch (error) {
      console.error("CSV-Import fehlgeschlagen", error);
      setImportStatus("Import fehlgeschlagen. Prüfen Sie die CSV-Struktur und versuchen Sie es erneut.");
      renderImportPreview([]);
    }
  });

  restoreButton.addEventListener("click", () => {
    fileInput.value = "";
    if (fileNameNode) {
      fileNameNode.textContent = "Keine Datei ausgewählt";
    }
    renderImportPreview([]);
    setImportStatus("Mitgelieferte Demodaten wurden wiederhergestellt.");
    onRestore();
  });
}

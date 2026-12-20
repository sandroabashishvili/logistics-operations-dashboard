export function renderKpis(dashboardData) {
  const root = document.querySelector("[data-kpi-grid]");
  if (!root) return;
  root.innerHTML = dashboardData.kpis
    .map(
      (item) => `
        <article class="kpi-card">
          <span>${item.label}</span>
          <strong class="${item.tone}">${item.value}</strong>
        </article>
      `,
    )
    .join("");
}

export function renderRoutes(dashboardData) {
  const root = document.querySelector("[data-route-bars]");
  if (!root) return;
  if (!dashboardData.routes.length) {
    root.innerHTML = `<div class="empty-state">Keine Routendaten entsprechen den aktuellen Filtern.</div>`;
    return;
  }
  root.innerHTML = dashboardData.routes
    .map(
      (route) => `
        <div class="route-row">
          <div class="route-label">${route.lane}</div>
          <div class="route-track">
            <div class="route-fill" style="width: ${Math.max(4, Math.min(route.margin, 30) / 30 * 100)}%"></div>
          </div>
          <div
            class="route-margin"
            title="${route.costComplete ? "Vollständige Kostendaten" : "Vorläufig: optionale Kostendaten fehlen"}"
          >${route.costComplete ? "" : "vorl. "}${route.margin.toFixed(1).replace(".", ",")} %</div>
        </div>
      `,
    )
    .join("");
}

export function renderUtilization(dashboardData) {
  const stack = document.querySelector("[data-utilization]");
  const legend = document.querySelector("[data-utilization-legend]");
  if (!stack || !legend) return;
  const total = dashboardData.utilization.reduce((sum, item) => sum + item.count, 0);
  if (!total) {
    stack.innerHTML = `<div class="empty-state compact">Keine Flottendaten verfügbar.</div>`;
    legend.innerHTML = "";
    return;
  }

  let start = 0;
  const gradient = dashboardData.utilization
    .map((item) => {
      const end = start + (item.count / total) * 100;
      const segment = `${item.color} ${start}% ${end}%`;
      start = end;
      return segment;
    })
    .join(", ");
  const active = dashboardData.utilization.find((item) => item.key === "ACTIVE")?.count || 0;
  const tooltipLines = dashboardData.utilization
    .map(
      (item) =>
        `${item.label}: ${item.count} Fahrzeuge (${((item.count / total) * 100).toFixed(0)}%) · ${item.vehicles.join(", ") || "Keine Kennung"}`,
    )
    .join("||");

  stack.innerHTML = `
    <div
      class="utilization-donut"
      style="background: conic-gradient(${gradient})"
      tabindex="0"
      role="img"
      aria-label="Flottenstatus: ${active} von ${total} Fahrzeugen mit Status Aktiv"
      data-chart-tooltip-title="Flottenstatus"
      data-chart-tooltip-lines="${tooltipLines}"
    >
      <div>
        <strong>${active} / ${total}</strong>
        <span>Status Aktiv</span>
      </div>
    </div>
  `;

  legend.innerHTML = dashboardData.utilization
    .map(
      (item) => `
        <div class="legend-item">
          <div class="legend-label">
            <span class="swatch" style="background:${item.color}"></span>
            <span>${item.label}</span>
          </div>
          <strong>${item.count} <small>${((item.count / total) * 100).toFixed(0)}%</small></strong>
        </div>
      `,
    )
    .join("");
}

export function renderFuelTrend(dashboardData) {
  const spark = document.querySelector("[data-fuel-spark]");
  const notes = document.querySelector("[data-fuel-notes]");
  const period = document.querySelector("[data-fuel-period]");
  if (!spark || !notes) return;
  if (!dashboardData.fuelTrend.length) {
    spark.innerHTML = `<div class="empty-state">Keine Kraftstoffdaten entsprechen den aktuellen Filtern.</div>`;
    notes.innerHTML = "";
    if (period) period.textContent = "Keine Daten";
    return;
  }
  if (period) {
    period.textContent =
      dashboardData.fuelTrend.length +
      (dashboardData.fuelTrend.length === 1 ? " Datentag" : " Datentage");
  }
  const max = Math.max(...dashboardData.fuelTrend.map((item) => item.value), 1);
  const average =
    dashboardData.fuelTrend.reduce((sum, item) => sum + item.value, 0) /
    dashboardData.fuelTrend.length;

  spark.innerHTML = dashboardData.fuelTrend
    .map((item) => {
      const date = new Intl.DateTimeFormat("de-DE", {
        dateStyle: "medium",
        timeZone: "UTC",
      }).format(new Date(`${item.date}T00:00:00Z`));
      const delta = average ? ((item.value - average) / average) * 100 : 0;
      const deltaText = `${delta >= 0 ? "+" : ""}${delta.toFixed(1).replace(".", ",")} % zum Durchschnitt`;
      const litersText =
        item.liters === null
          ? "Liter: Keine Daten"
          : `Liter: ${Math.round(item.liters).toLocaleString("de-DE")} L`;
      return `
        <div
          class="spark-col"
          tabindex="0"
          role="img"
          aria-label="${date}: Kraftstoffkosten EUR ${Math.round(item.value)}"
          data-chart-tooltip-title="${date}"
          data-chart-tooltip-lines="Kosten: EUR ${Math.round(item.value).toLocaleString("de-DE")}||${litersText}||Touren: ${item.tripCount}||${deltaText}"
        >
          <div class="spark-bar" style="height:${(item.value / max) * 170}px"></div>
          <div class="spark-label">${item.day}</div>
        </div>
      `;
    })
    .join("");

  notes.innerHTML = dashboardData.fuelSummary
    .map(
      (item) => `
        <div>
          <span>${item.label}</span>
          <strong>${item.value}</strong>
        </div>
      `,
    )
    .join("");
}

export function renderDrivers(dashboardData) {
  const root = document.querySelector("[data-driver-table]");
  if (!root) return;
  if (!dashboardData.drivers.length) {
    root.innerHTML = `<tr data-render-empty><td colspan="9"><div class="empty-state">Keine Fahrerdaten entsprechen den aktuellen Filtern.</div></td></tr>`;
    return;
  }
  root.innerHTML = dashboardData.drivers
    .map((driver) => {
      const statusClass =
        driver.status === "Unauffällig"
          ? "ok"
          : driver.status === "Beobachten"
            ? "watch"
            : driver.status === "Prüfen"
              ? "risk"
              : "";
      return `
        <tr
          data-managed-item
          data-table-search="${driver.name} ${driver.truck}"
          data-table-status="${driver.status}"
          data-sort-name="${driver.name}"
          data-sort-distance="${driver.distanceValue ?? -1}"
          data-sort-delay="${driver.delayMinutes ?? -1}"
        >
          <td>${driver.name}</td>
          <td>${driver.truck}</td>
          <td>${driver.loads}</td>
          <td>${driver.distance}</td>
          <td>${driver.onTime}</td>
          <td>${driver.delay}</td>
          <td>${driver.fuel === null ? "Keine Daten" : driver.fuel.toFixed(1).replace(".", ",") + " L"}</td>
          <td>${driver.incidents}</td>
          <td><strong class="${statusClass}">${driver.status}</strong></td>
        </tr>
      `;
    })
    .join("");
}

export function renderLoads(dashboardData, selectedLoadId = null) {
  const root = document.querySelector("[data-load-table]");
  if (!root) return;
  if (!dashboardData.loads.length) {
    root.innerHTML = `<tr data-render-empty><td colspan="8"><div class="empty-state">Keine Transporte entsprechen den aktuellen Filtern.</div></td></tr>`;
    return;
  }
  root.innerHTML = dashboardData.loads
    .map((load) => {
      const delayText =
        load.delayMinutes === null
          ? "Keine Daten"
          : load.delayMinutes > 0
            ? `${Math.round(load.delayMinutes / 60)}h`
            : "Pünktlich";
      const delayClass =
        load.delayMinutes === null
          ? ""
          : load.delayMinutes >= 120
            ? "risk"
            : load.delayMinutes > 0
              ? "watch"
              : "ok";
      const isSelected = load.loadId === selectedLoadId;
      return `
        <tr
          class="load-row${isSelected ? " is-selected" : ""}"
          data-managed-item
          data-load-row
          data-load-id="${load.loadId}"
          data-table-search="${load.loadId} ${load.client} ${load.lane} ${load.driver} ${load.truck}"
          data-table-status="${load.statusLabel}"
          data-sort-id="${load.loadId}"
          data-sort-client="${load.client}"
          data-sort-delay="${load.delayMinutes ?? -1}"
          data-sort-revenue="${load.revenueValue}"
          role="button"
          tabindex="0"
          aria-expanded="${String(isSelected)}"
          aria-label="Details für Transport ${load.loadId} ${isSelected ? "schließen" : "öffnen"}"
        >
          <td><span class="load-id-cell"><strong>${load.loadId}</strong><span class="load-row-toggle" aria-hidden="true">⌄</span></span></td>
          <td>${load.client}</td>
          <td>${load.lane}</td>
          <td>${load.truck}</td>
          <td>${load.driver}</td>
          <td><span class="status-chip status-${load.status}">${load.statusLabel}</span></td>
          <td>${load.revenue}</td>
          <td><strong class="${delayClass}">${delayText}</strong></td>
        </tr>
        <tr class="load-detail-row" data-load-detail data-load-id="${load.loadId}" ${isSelected ? "" : "hidden"}>
          <td colspan="8">
            <div class="drawer-shell load-inline-detail">
              ${renderLoadDetailContent(load)}
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

function formatDateTime(value) {
  if (!value || value === "—") return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat("de-DE", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(parsed);
}

function formatOptionalEuro(value) {
  return value === null || value === undefined
    ? "Keine Daten"
    : "EUR " + Math.round(value).toLocaleString("de-DE");
}

function renderLoadDetailContent(load) {
  const delayText =
    load.delayMinutes === null
      ? "Keine Daten"
      : load.delayMinutes > 0
        ? `${Math.round(load.delayMinutes / 60)}h verspätet`
        : "Pünktlich";
  const profitValue = load.revenueValue - load.totalCost;
  const costLabel = load.costComplete ? "Gesamtkosten" : "Bekannte Kosten";
  const resultLabel = load.costComplete
    ? "Geschätzter Gewinn"
    : "Ergebnis aus bekannten Kosten";
  const marginLabel = load.costComplete
    ? "Gewinnanteil"
    : "Anteil aus bekannten Kosten";

  return `
    <div class="drawer-head">
      <div>
        <p class="drawer-eyebrow">Transportdetail & Kostenanalyse</p>
        <h3>${load.loadId} · ${load.client}</h3>
      </div>
      <div class="drawer-head-badges">
        ${load.costComplete ? "" : '<span class="status-chip">Teilweise Kostendaten</span>'}
        <span class="status-chip status-${load.status}">${load.statusLabel}</span>
      </div>
    </div>

    <div class="drawer-summary load-detail-kpis">
      <div>
        <span>Umsatz</span>
        <strong>EUR ${Math.round(load.revenueValue).toLocaleString("de-DE")}</strong>
      </div>
      <div>
        <span>${costLabel}</span>
        <strong>EUR ${Math.round(load.totalCost).toLocaleString("de-DE")}</strong>
      </div>
      <div>
        <span>${resultLabel}</span>
        <strong class="${profitValue >= 0 ? "ok" : "risk"}">EUR ${Math.round(profitValue).toLocaleString("de-DE")}</strong>
      </div>
      <div>
        <span>${marginLabel}</span>
        <strong class="${load.marginPct >= 12 ? "ok" : "watch"}">${load.marginPct.toFixed(1).replace(".", ",")} %</strong>
      </div>
    </div>

    <div class="load-detail-columns">
      <section>
        <h4>Tour</h4>
        <dl class="load-detail-list">
          <div><dt>Route</dt><dd>${load.pickup} → ${load.delivery}</dd></div>
          <div><dt>Einsatz</dt><dd>${load.driver} · ${load.truck}</dd></div>
          <div><dt>Strecke / Status</dt><dd>${load.distanceKm === null ? "Keine Daten" : load.distanceKm + " km"} · ${delayText}</dd></div>
          <div><dt>Zeitfenster</dt><dd>${formatDateTime(load.departureAt)} → ${formatDateTime(load.arrivalAt)}</dd></div>
        </dl>
      </section>
      <section>
        <h4>Kosten</h4>
        <dl class="load-detail-list">
          <div><dt>Kraftstoff</dt><dd>${formatOptionalEuro(load.fuelCost)}</dd></div>
          <div><dt>Maut</dt><dd>${formatOptionalEuro(load.tollCost)}</dd></div>
          <div><dt>Fahrer / Personal</dt><dd>${formatOptionalEuro(load.driverCost)}</dd></div>
          <div><dt>Wartung</dt><dd>${formatOptionalEuro(load.maintenanceCost)}</dd></div>
          <div><dt>Vertragsstrafe</dt><dd>${formatOptionalEuro(load.penaltyCost)}</dd></div>
        </dl>
      </section>
    </div>
  `;
}

export function renderRisks(dashboardData) {
  const root = document.querySelector("[data-risk-cards]");
  if (!root) return;
  if (!dashboardData.risks.length) {
    root.innerHTML = `<div class="empty-state">Im aktuellen Datenumfang wurden keine operativen Risiken erkannt.</div>`;
    return;
  }
  root.innerHTML = dashboardData.risks
    .map(
      (risk) => `
        <article class="risk-card">
          <h3>${risk.title}</h3>
          <p>${risk.text}</p>
          <div class="risk-meta">
            ${risk.tags.map((tag) => `<span>${tag}</span>`).join("")}
          </div>
        </article>
      `,
    )
    .join("");
}

export function renderHero(dashboardData) {
  const { activeVehicles, totalVehicles, openLoads, overallMarginPct } = dashboardData.overview;

  document.querySelector("[data-hero-active]").textContent = activeVehicles + " von " + totalVehicles;
  document.querySelector("[data-hero-loads]").textContent = String(openLoads);
  document.querySelector("[data-hero-margin]").textContent = overallMarginPct.toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " %";
}

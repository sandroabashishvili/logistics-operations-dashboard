import { loadRawData } from "./modules/data.js";
import {
  renderFilterOptions,
  bindFilters,
  resetFilterState,
  syncFilterControls,
} from "./modules/filters.js";
import { buildDashboardData } from "./modules/dashboard-data.js";
import { bindCsvImport } from "./modules/import-flow.js";
import { bindReporting, updateReportMeta } from "./modules/reporting.js";
import { enhanceResponsiveTables } from "./modules/responsive-tables.js";
import { bindChartTooltips } from "./modules/chart-tooltips.js";
import { setupManagedTables } from "./modules/table-controls.js";
import { bindMobileMenu } from "./modules/mobile-menu.js";
import {
  renderHero,
  renderKpis,
  renderRoutes,
  renderUtilization,
  renderFuelTrend,
  renderDrivers,
  renderLoads,
  renderRisks,
} from "./modules/renderers.js";

let selectedLoadId = null;
const appState = {
  baseRawData: null,
  currentRawData: null,
  currentDashboardData: null,
  datasetLabel: "Mitgelieferte Demodaten",
};

function syncSelectedLoadRow() {
  document.querySelectorAll("[data-load-row]").forEach((row) => {
    const isSelected = row.getAttribute("data-load-id") === selectedLoadId;
    row.classList.toggle("is-selected", isSelected);
    row.setAttribute("aria-expanded", String(isSelected));
    row.setAttribute(
      "aria-label",
      `Details für Transport ${row.getAttribute("data-load-id")} ${isSelected ? "schließen" : "öffnen"}`,
    );
  });
  document.querySelectorAll("[data-load-detail]").forEach((row) => {
    row.hidden = row.getAttribute("data-load-id") !== selectedLoadId;
  });
}

function selectLoad(loadId, dashboardData) {
  const exists = dashboardData.loads.some((load) => load.loadId === loadId);
  const row = Array.from(document.querySelectorAll("[data-load-row]")).find(
    (item) => item.getAttribute("data-load-id") === loadId,
  );
  const isOpen = row?.getAttribute("aria-expanded") === "true";
  selectedLoadId = exists && !isOpen ? loadId : null;
  syncSelectedLoadRow();
}

function bindLoadRegister(dashboardData) {
  document.querySelectorAll("[data-load-row]").forEach((row) => {
    const activate = () => selectLoad(row.getAttribute("data-load-id"), dashboardData);
    row.addEventListener("click", activate);
    row.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      activate();
    });
  });
}

function updateScopeSummary(dashboardData) {
  const filters = Array.from(document.querySelectorAll("[data-filter-status], [data-filter-lane], [data-filter-driver], [data-filter-client], [data-filter-date], [data-filter-region]"));
  const activeCount = filters.filter((control) => control.value !== "ALL").length;
  const summary = document.querySelector("[data-filter-summary]");
  const resetButton = document.querySelector("[data-reset-filters]");
  if (summary) {
    summary.textContent = activeCount
      ? dashboardData.loads.length + " Transporte entsprechen " + activeCount + (activeCount === 1 ? " aktivem Filter." : " aktiven Filtern.")
      : dashboardData.loads.length + " Transporte im aktuellen Datensatz.";
  }
  if (resetButton) resetButton.disabled = activeCount === 0;
}

function rerender(rawData) {
  const dashboardData = buildDashboardData(rawData);
  appState.currentDashboardData = dashboardData;

  const selectedExists = dashboardData.loads.some(
    (load) => load.loadId === selectedLoadId,
  );
  if (!selectedExists) {
    selectedLoadId = null;
  }

  renderHero(dashboardData);
  renderKpis(dashboardData);
  renderRoutes(dashboardData);
  renderUtilization(dashboardData);
  renderFuelTrend(dashboardData);
  renderDrivers(dashboardData);
  renderLoads(dashboardData, selectedLoadId);
  bindLoadRegister(dashboardData);
  renderRisks(dashboardData);
  enhanceResponsiveTables();
  setupManagedTables();
  bindChartTooltips();
  updateReportMeta(dashboardData, appState.datasetLabel);
  updateScopeSummary(dashboardData);
}

async function main() {
  bindMobileMenu();
  const rawData = await loadRawData();
  appState.baseRawData = rawData;
  appState.currentRawData = rawData;

  renderFilterOptions(appState.currentRawData);
  resetFilterState();
  syncFilterControls();
  bindFilters(() => appState.currentRawData, rerender);
  bindReporting(() => ({
    dashboardData: appState.currentDashboardData,
    datasetLabel: appState.datasetLabel,
  }));
  bindCsvImport({
    getBaseRawData: () => appState.baseRawData,
    onImport(nextData, fileName = "Importierter CSV-Datensatz") {
      appState.currentRawData = nextData;
      appState.datasetLabel = fileName;
      selectedLoadId = null;
      renderFilterOptions(appState.currentRawData);
      resetFilterState();
      syncFilterControls();
      rerender(appState.currentRawData);
    },
    onRestore() {
      appState.currentRawData = appState.baseRawData;
      appState.datasetLabel = "Mitgelieferte Demodaten";
      selectedLoadId = null;
      renderFilterOptions(appState.currentRawData);
      resetFilterState();
      syncFilterControls();
      rerender(appState.currentRawData);
    },
  });
  rerender(appState.currentRawData);
}

main().catch((error) => {
  console.error("Logistik-Dashboard konnte nicht geladen werden", error);
});

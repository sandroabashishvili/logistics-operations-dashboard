const pageByTable = new Map();

function controlsFor(tableId) {
  return {
    search: document.querySelector(`[data-table-search="${tableId}"]`),
    status: document.querySelector(`[data-table-status="${tableId}"]`),
    sort: document.querySelector(`[data-table-sort="${tableId}"]`),
    size: document.querySelector(`[data-table-size="${tableId}"]`),
    previous: document.querySelector(`[data-table-prev="${tableId}"]`),
    next: document.querySelector(`[data-table-next="${tableId}"]`),
    pageStatus: document.querySelector(`[data-table-page-status="${tableId}"]`),
    toolbar: document.querySelector(`[data-table-controls="${tableId}"]`),
  };
}

function bodyFor(tableId) {
  return tableId === "drivers"
    ? document.querySelector("[data-driver-table]")
    : document.querySelector("[data-load-table]");
}

function rowPairs(tableId) {
  const body = bodyFor(tableId);
  if (!body) return [];
  return Array.from(body.querySelectorAll("tr[data-managed-item]")).map((row, index) => {
    if (!row.dataset.defaultIndex) row.dataset.defaultIndex = String(index);
    const detail =
      tableId === "loads" && row.nextElementSibling?.matches("[data-load-detail]")
        ? row.nextElementSibling
        : null;
    return { row, detail, index: Number(row.dataset.defaultIndex) };
  });
}

function closePair(pair) {
  pair.row.classList.remove("is-selected");
  if (pair.detail) {
    pair.row.setAttribute("aria-expanded", "false");
    pair.detail.hidden = true;
  } else {
    pair.row.removeAttribute("aria-expanded");
  }
}

function numberFor(row, field) {
  const value = Number(row.dataset["sort" + field[0].toUpperCase() + field.slice(1)]);
  return Number.isFinite(value) ? value : -1;
}

function textFor(row, field) {
  return String(
    row.dataset["sort" + field[0].toUpperCase() + field.slice(1)] || "",
  );
}

function sortPairs(pairs, sortValue) {
  if (!sortValue || sortValue === "default") {
    return pairs.sort((a, b) => a.index - b.index);
  }
  const [field, direction = "asc"] = sortValue.split(":");
  const numeric = ["distance", "delay", "revenue"].includes(field);
  return pairs.sort((a, b) => {
    const comparison = numeric
      ? numberFor(a.row, field) - numberFor(b.row, field)
      : textFor(a.row, field).localeCompare(textFor(b.row, field), "de", {
          numeric: true,
          sensitivity: "base",
        });
    return direction === "desc" ? -comparison : comparison;
  });
}

function ensureEmptyRow(body) {
  let row = body.querySelector("[data-managed-empty], [data-render-empty]");
  if (row) return row;
  row = document.createElement("tr");
  row.dataset.managedEmpty = "";
  row.hidden = true;
  const cell = document.createElement("td");
  cell.colSpan = body.closest("table")?.querySelectorAll("thead th").length || 1;
  cell.innerHTML =
    '<div class="table-pagination-empty">Keine Einträge entsprechen der aktuellen Tabellenauswahl.</div>';
  row.append(cell);
  body.append(row);
  return row;
}

function populateStatuses(tableId, pairs) {
  const { status } = controlsFor(tableId);
  if (!status) return;
  const previous = status.value;
  const values = Array.from(
    new Set(pairs.map(({ row }) => row.dataset.tableStatus).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b, "de"));
  status.replaceChildren(new Option("Alle Status", "ALL"));
  values.forEach((value) => status.add(new Option(value, value)));
  status.value = values.includes(previous) ? previous : "ALL";
}

function pageSize(control, total) {
  if (!control || control.value === "ALL") return Math.max(total, 1);
  const parsed = Number.parseInt(control.value || "5", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 5;
}

function applyTable(tableId) {
  const body = bodyFor(tableId);
  if (!body) return;
  const controls = controlsFor(tableId);
  const pairs = rowPairs(tableId);
  const searchValue = String(controls.search?.value || "").trim().toLocaleLowerCase("de");
  const statusValue = controls.status?.value || "ALL";

  let visiblePairs = pairs.filter(({ row }) => {
    const matchesSearch =
      !searchValue ||
      String(row.dataset.tableSearch || "").toLocaleLowerCase("de").includes(searchValue);
    const matchesStatus =
      statusValue === "ALL" || row.dataset.tableStatus === statusValue;
    return matchesSearch && matchesStatus;
  });
  visiblePairs = sortPairs(visiblePairs, controls.sort?.value || "default");

  pairs.forEach((pair) => {
    pair.row.hidden = true;
    closePair(pair);
  });
  visiblePairs.forEach((pair) => {
    body.append(pair.row);
    if (pair.detail) body.append(pair.detail);
  });

  const total = visiblePairs.length;
  const size = pageSize(controls.size, total);
  const pageCount = Math.max(1, Math.ceil(total / size));
  let page = Math.min(pageByTable.get(tableId) || 0, pageCount - 1);
  pageByTable.set(tableId, page);
  const start = page * size;
  const end = Math.min(start + size, total);
  visiblePairs.slice(start, end).forEach(({ row }) => {
    row.hidden = false;
  });

  const emptyRow = ensureEmptyRow(body);
  emptyRow.hidden = total !== 0;

  if (controls.previous) controls.previous.disabled = page === 0 || total === 0;
  if (controls.next) controls.next.disabled = page >= pageCount - 1 || total === 0;
  if (controls.pageStatus) {
    controls.pageStatus.textContent = total
      ? `${start + 1}–${end} von ${total} Einträgen`
      : "0 Einträge";
  }
}

function bindControls(tableId) {
  const controls = controlsFor(tableId);
  if (!controls.toolbar || controls.toolbar.dataset.tableBound === "true") return;
  controls.toolbar.dataset.tableBound = "true";

  controls.search?.addEventListener("input", () => {
    pageByTable.set(tableId, 0);
    applyTable(tableId);
  });
  controls.status?.addEventListener("change", () => {
    pageByTable.set(tableId, 0);
    applyTable(tableId);
  });
  controls.sort?.addEventListener("change", () => {
    pageByTable.set(tableId, 0);
    applyTable(tableId);
  });
  controls.size?.addEventListener("change", () => {
    pageByTable.set(tableId, 0);
    applyTable(tableId);
  });
  controls.previous?.addEventListener("click", () => {
    pageByTable.set(tableId, Math.max(0, (pageByTable.get(tableId) || 0) - 1));
    applyTable(tableId);
  });
  controls.next?.addEventListener("click", () => {
    pageByTable.set(tableId, (pageByTable.get(tableId) || 0) + 1);
    applyTable(tableId);
  });
}

export function setupManagedTables() {
  ["drivers", "loads"].forEach((tableId) => {
    const pairs = rowPairs(tableId);
    const controls = controlsFor(tableId);
    if (controls.size) {
      controls.size.value = window.matchMedia("(max-width: 720px)").matches ? "3" : "5";
    }
    pageByTable.set(tableId, 0);
    populateStatuses(tableId, pairs);
    bindControls(tableId);
    applyTable(tableId);
  });
}

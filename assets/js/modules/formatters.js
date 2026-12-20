const STATUS_LABELS = {
  PLANNED: "Geplant",
  IN_TRANSIT: "Unterwegs",
  DELIVERED: "Geliefert",
  DELAYED: "Verspätet",
  CANCELLED: "Storniert",
  ACTIVE: "Aktiv",
  IDLE: "Frei",
  MAINTENANCE: "Wartung",
  UNKNOWN: "Keine Angabe",
};

export function euro(value) {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

export function percent(value) {
  return `${Number(value || 0).toFixed(1).replace(".", ",")} %`;
}

export function dayLabel(dateIso) {
  const parsed = new Date(`${dateIso}T00:00:00Z`);
  return parsed.toLocaleDateString("de-DE", { weekday: "short", timeZone: "UTC" });
}

export function titleCase(value) {
  return String(value)
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function statusLabel(value) {
  const key = String(value || "").trim().toUpperCase();
  return STATUS_LABELS[key] || titleCase(key || "UNBEKANNT");
}

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"\x27]/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "\u0027": "&#039;",
  })[character]);
}

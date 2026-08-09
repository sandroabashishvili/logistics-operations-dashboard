function positionTooltip(tooltip, x, y) {
  const margin = 12;
  const rect = tooltip.getBoundingClientRect();
  let left = x + 14;
  let top = y + 14;

  if (left + rect.width > window.innerWidth - margin) {
    left = x - rect.width - 14;
  }
  if (top + rect.height > window.innerHeight - margin) {
    top = y - rect.height - 14;
  }

  tooltip.style.left = Math.max(margin, left) + "px";
  tooltip.style.top = Math.max(margin, top) + "px";
}

function showTooltip(tooltip, target, x, y) {
  const title = document.createElement("strong");
  title.textContent = target.dataset.chartTooltipTitle || "Details";
  const lines = String(target.dataset.chartTooltipLines || "")
    .split("||")
    .filter(Boolean);

  tooltip.replaceChildren(title);
  lines.forEach((line) => {
    const node = document.createElement("span");
    node.textContent = line;
    tooltip.append(node);
  });
  tooltip.setAttribute("aria-hidden", "false");
  positionTooltip(tooltip, x, y);
}

function hideTooltip(tooltip) {
  tooltip.setAttribute("aria-hidden", "true");
}

export function bindChartTooltips() {
  const tooltip = document.querySelector("[data-chart-tooltip]");
  if (!tooltip) return;

  document.querySelectorAll("[data-chart-tooltip-title]").forEach((target) => {
    if (target.dataset.chartTooltipBound === "true") return;
    target.dataset.chartTooltipBound = "true";

    target.addEventListener("pointerenter", (event) => {
      showTooltip(tooltip, target, event.clientX, event.clientY);
    });
    target.addEventListener("pointermove", (event) => {
      positionTooltip(tooltip, event.clientX, event.clientY);
    });
    target.addEventListener("pointerleave", () => hideTooltip(tooltip));
    target.addEventListener("focus", () => {
      const rect = target.getBoundingClientRect();
      showTooltip(tooltip, target, rect.left + rect.width / 2, rect.top + rect.height / 2);
    });
    target.addEventListener("blur", () => hideTooltip(tooltip));
  });
}

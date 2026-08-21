import { InputError } from "./errors.js";

const FORMATS = new Set(["text", "json", "svg", "html"]);
const COLORS = [
  "#f97316",
  "#0ea5e9",
  "#22c55e",
  "#a855f7",
  "#eab308",
  "#ec4899",
  "#14b8a6",
  "#6366f1",
];

export function renderSchedule(schedule, format) {
  if (!FORMATS.has(format)) {
    throw new InputError("format must be one of: text, json, svg, html");
  }
  if (format === "json") return `${JSON.stringify(schedule, null, 2)}\n`;
  if (format === "svg") return renderSvg(schedule);
  if (format === "html") return renderHtml(schedule);
  return renderText(schedule);
}

export function formatMinute(minute) {
  const day = Math.floor(minute / 1440);
  const clock = minute - day * 1440;
  const hours = String(Math.floor(clock / 60)).padStart(2, "0");
  const minutes = String(clock % 60).padStart(2, "0");
  const suffix = day === 0 ? "" : ` (${day > 0 ? "+" : ""}${day}d)`;
  return `${hours}:${minutes}${suffix}`;
}

function renderText(schedule) {
  const lines = [
    `Dinner DAG: ${schedule.name}`,
    `Serve at ${schedule.serveAt} | Start at ${formatMinute(schedule.startMinute)}`,
    "",
  ];

  for (const task of schedule.tasks) {
    const resources = resourceSummary(task);
    const shifted =
      task.shiftMinutes === 0
        ? ""
        : ` | shifted ${task.shiftMinutes} min by ${task.blockedByResources.join(", ")}`;
    lines.push(
      `${formatMinute(task.startMinute)}-${formatMinute(task.endMinute)} | ${task.dish} | ${task.label} | ${resources}${shifted}`,
    );
  }

  lines.push(
    "",
    `Elapsed: ${schedule.stats.elapsedMinutes} min`,
    `Task time: ${schedule.stats.taskMinutes} min`,
    `Parallel time saved: ${schedule.stats.parallelMinutesSaved} min`,
    `Peak parallel steps: ${schedule.stats.maximumConcurrentTasks}`,
  );
  if (schedule.findings.length > 0) {
    lines.push("", "Findings:");
    for (const finding of schedule.findings) lines.push(`- ${finding.message}`);
  }
  return `${lines.join("\n")}\n`;
}

function renderSvg(schedule) {
  const width = 1200;
  const left = 320;
  const right = 60;
  const top = 118;
  const rowHeight = 42;
  const bottom = 72;
  const height = top + schedule.tasks.length * rowHeight + bottom;
  const timelineWidth = width - left - right;
  const elapsed = Math.max(1, schedule.serveMinute - schedule.startMinute);
  const scale = timelineWidth / elapsed;
  const dishColors = new Map();
  const colorFor = (dish) => {
    if (!dishColors.has(dish)) {
      dishColors.set(dish, COLORS[dishColors.size % COLORS.length]);
    }
    return dishColors.get(dish);
  };
  const rows = schedule.tasks
    .map((task, index) => {
      const y = top + index * rowHeight;
      const x = left + (task.startMinute - schedule.startMinute) * scale;
      const barWidth = Math.max(3, task.durationMinutes * scale);
      const label = `${task.dish}: ${task.label}`;
      return [
        `<text x="20" y="${y + 25}" class="row-label">${escapeMarkup(label)}</text>`,
        `<rect x="${number(x)}" y="${y + 7}" width="${number(barWidth)}" height="28" rx="6" fill="${colorFor(task.dish)}">`,
        `<title>${escapeMarkup(`${formatMinute(task.startMinute)}-${formatMinute(task.endMinute)} | ${resourceSummary(task)}`)}</title>`,
        "</rect>",
        `<text x="${number(Math.min(x + 8, width - right - 95))}" y="${y + 26}" class="bar-label">${escapeMarkup(`${task.durationMinutes}m`)}</text>`,
      ].join("");
    })
    .join("\n");

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title description">`,
    `<title id="title">Dinner DAG timeline for ${escapeMarkup(schedule.name)}</title>`,
    `<desc id="description">${schedule.tasks.length} cooking steps scheduled to serve at ${escapeMarkup(schedule.serveAt)}</desc>`,
    "<style>",
    ".background{fill:#fffaf3}.title{font:700 28px system-ui,sans-serif;fill:#241b16}.meta{font:15px system-ui,sans-serif;fill:#6b5b50}.row-label{font:14px system-ui,sans-serif;fill:#352a23}.bar-label{font:700 12px system-ui,sans-serif;fill:#17120f}.axis{stroke:#c9b9ab;stroke-width:1}.serve{stroke:#dc2626;stroke-width:2}",
    "</style>",
    `<rect class="background" width="${width}" height="${height}"/>`,
    `<text x="20" y="42" class="title">${escapeMarkup(schedule.name)}</text>`,
    `<text x="20" y="70" class="meta">Start ${escapeMarkup(formatMinute(schedule.startMinute))} · Serve ${escapeMarkup(schedule.serveAt)} · ${schedule.stats.parallelMinutesSaved} min parallelized</text>`,
    `<line x1="${left}" y1="96" x2="${width - right}" y2="96" class="axis"/>`,
    `<text x="${left}" y="88" class="meta">${escapeMarkup(formatMinute(schedule.startMinute))}</text>`,
    `<text x="${width - right}" y="88" text-anchor="end" class="meta">${escapeMarkup(schedule.serveAt)}</text>`,
    rows,
    `<line x1="${width - right}" y1="96" x2="${width - right}" y2="${height - 38}" class="serve"/>`,
    `<text x="20" y="${height - 24}" class="meta">${escapeMarkup(findingSummary(schedule))}</text>`,
    "</svg>",
  ].join("\n");
}

function renderHtml(schedule) {
  const rows = schedule.tasks
    .map(
      (task) =>
        `<tr><td>${escapeMarkup(formatMinute(task.startMinute))}</td><td>${escapeMarkup(formatMinute(task.endMinute))}</td><td>${escapeMarkup(task.dish)}</td><td>${escapeMarkup(task.label)}</td><td>${escapeMarkup(resourceSummary(task))}</td><td>${task.waitMinutes} min</td></tr>`,
    )
    .join("\n");
  const findings =
    schedule.findings.length === 0
      ? "<p>No wait tolerances exceeded.</p>"
      : `<ul>${schedule.findings.map((finding) => `<li>${escapeMarkup(finding.message)}</li>`).join("")}</ul>`;

  return [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escapeMarkup(schedule.name)} · Dinner DAG</title>`,
    "<style>body{margin:0;background:#fffaf3;color:#241b16;font:16px/1.5 system-ui,sans-serif}main{max-width:1200px;margin:auto;padding:24px}h1{margin-bottom:4px}svg{display:block;max-width:100%;height:auto;border:1px solid #e5d5c7;border-radius:12px}table{width:100%;border-collapse:collapse;margin-top:24px;background:white}th,td{text-align:left;padding:10px;border-bottom:1px solid #eadfd6}th{background:#f7eadf}code{font-family:ui-monospace,monospace}</style>",
    "</head>",
    "<body><main>",
    `<h1>${escapeMarkup(schedule.name)}</h1>`,
    `<p>Serve at <strong>${escapeMarkup(schedule.serveAt)}</strong>. Generated locally by Dinner DAG.</p>`,
    renderSvg(schedule),
    "<h2>Run sheet</h2>",
    "<table>",
    "<thead><tr><th>Start</th><th>End</th><th>Dish</th><th>Step</th><th>Resources</th><th>Wait</th></tr></thead>",
    `<tbody>${rows}</tbody>`,
    "</table>",
    "<h2>Findings</h2>",
    findings,
    "</main></body>",
    "</html>",
    "",
  ].join("\n");
}

function resourceSummary(task) {
  const entries = Object.entries(task.resources);
  if (entries.length === 0) return "no constrained resource";
  return entries
    .map(([resourceId, demand]) => `${resourceId}${demand === 1 ? "" : ` x${demand}`}`)
    .join(", ");
}

function findingSummary(schedule) {
  if (schedule.findings.length === 0) return "No wait tolerances exceeded.";
  return `${schedule.findings.length} wait tolerance ${schedule.findings.length === 1 ? "finding" : "findings"}.`;
}

function escapeMarkup(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function number(value) {
  return Number(value.toFixed(2));
}

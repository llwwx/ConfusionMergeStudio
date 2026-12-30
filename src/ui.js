"use strict";
const $ = (id) => document.getElementById(id);
const field = $("input"),
  state = $("status"),
  metrics = $("metrics"),
  chart = $("chart"),
  output = $("output"),
  option = $("option");
let last = null;
let revision = 0;
let pendingRaw = false;

function val() {
  return option.type === "range" ? Number(option.value) : option.value;
}
function clearResults(message, invalid = false) {
  revision++;
  last = null;
  for (const key of ["download", "artifact", "exportExtra"]) $(key).disabled = true;
  for (const el of [metrics, chart, output, $("diagnostic")]) el.replaceChildren();
  $("overview").replaceChildren();
  $("resultBlock").hidden = true;
  state.textContent = message;
  state.className = invalid ? "status error" : "status";
}
function card(key, value) {
  const label = document.createElement("small");
  const labels = {
    original_accuracy: "Original accuracy",
    merged_accuracy: "Merged accuracy",
    mean_iou: "Mean IoU",
    macro_f1: "Macro F1",
  };
  label.textContent = labels[key] ?? key.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase());
  const text = document.createElement("b");
  const rate = ["original_accuracy", "merged_accuracy", "macro_f1", "mean_iou"].includes(key);
  if (typeof value !== "number") text.textContent = value === null ? "—" : String(value);
  else {
    text.title = String(value);
    text.textContent = rate ? Number((value * 100).toFixed(2)) + "%" : Number(value.toPrecision(6));
    if (text.textContent.length > 9) text.textContent = value.toExponential(3);
  }
  const node = document.createElement("div");
  node.className = "card";
  if (!text.title) text.title = text.textContent;
  node.append(label, text);
  return node;
}
function run() {
  clearResults("Analyzing…");
  if (option.type === "range") $("value").textContent = String(val());
  try {
    const data = JSON.parse(field.value);
    const r = analyze(data, val());
    const extra = summarizeImpact(data, r);
    metrics.replaceChildren(...Object.entries(r.summary).map(([key, value]) => card(key, value)));
    chart.innerHTML = render(r);
    $("diagnostic").innerHTML = renderImpact(extra);
    output.textContent = JSON.stringify(r, null, 2);
    drawOverview(data, r, extra);
    $("resultBlock").hidden = false;
    pendingRaw = false;

    last = { report: r, extra };
    $("download").disabled = false;
    $("artifact").disabled = !r.artifact;
    $("exportExtra").disabled = false;
    state.textContent = "Ready · computed locally";
  } catch (error) {
    clearResults("Invalid input · " + error.message, true);
  }
}
function setSample(data, id) {
  field.value = JSON.stringify(data, null, 2);
  for (const key of ["fixture", "variant"]) $(key).setAttribute("aria-pressed", String(id === key));
  run();
}
function edited(message) {
  clearResults(message);
  for (const key of ["fixture", "variant"]) $(key).setAttribute("aria-pressed", "false");
}
function save(name, type, content) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$("run").onclick = run;
$("fixture").onclick = () => setSample(samples.fixture, "fixture");
$("variant").onclick = () => setSample(samples.variant, "variant");
option.addEventListener("input", () => {
  if (!pendingRaw) run();
});
field.addEventListener("input", () => {
  pendingRaw = false;
  edited("Edited · run analysis");
});
$("download").onclick = () =>
  last && save("report.json", "application/json", JSON.stringify(last.report, null, 2));
$("exportExtra").onclick = () =>
  last && save("merge-impact.json", "application/json", JSON.stringify(last.extra, null, 2));
$("artifact").onclick = () => {
  const artifact = last?.report.artifact;
  if (artifact) save(artifact.name, artifact.type, artifact.content);
};
$("file").addEventListener("change", async () => {
  const file = $("file").files[0];
  if (!file) return;
  // Let the same file be selected again after an edit or rejection.
  $("file").value = "";
  edited("Reading file…");
  const id = revision;
  try {
    need(file.size <= 3000000, "File exceeds 3 MB");
    const bytes = await file.arrayBuffer();
    if (id !== revision) return;
    field.value = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    run();
  } catch (error) {
    if (id === revision) clearResults("File rejected · " + error.message, true);
  }
});

// Build the overview from the same analysis that drives the downloadable report.
// Insert source values as text, even when a label happens to contain markup.
function drawOverview(data, report, extra) {
  const target = $("overview");
  target.replaceChildren();
  const { details, summary } = report;
  function item(parent, tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = String(text);
    parent.append(el);
    return el;
  }
  const heading = item(target, "div", "viewhead");
  function caption(name, note) {
    item(heading, "h3", "", name);
    item(heading, "span", "viewnote", note);
  }

  caption("Error accounting", summary.samples + " observations");
  // Both views use counts here. The normalization control changes the detailed table only.
  const matrices = item(target, "div", "matrices");
  for (const original of [true, false]) {
    const names = original ? data.labels : details.names;
    const counts = original ? data.counts : details.counts;
    const container = item(matrices, "div", "minimatrix");
    const frame = item(container, "div", "frame");
    frame.setAttribute("tabindex", "0");
    frame.setAttribute("role", "region");
    frame.setAttribute("aria-label", original ? "Original matrix counts" : "Merged matrix counts");
    const table = item(frame, "table");
    const title = original ? "Original labels" : "Merged labels";
    item(table, "caption", "", title + " · counts");
    const head = item(item(table, "thead"), "tr");
    item(head, "th", "", "True ↓ / Pred →").scope = "col";
    for (const name of names) item(head, "th", "", name).scope = "col";
    const body = item(table, "tbody");
    for (const [i, name] of names.entries()) {
      const row = item(body, "tr");
      item(row, "th", "", name).scope = "row";
      for (const [j, n] of counts[i].entries()) {
        const moved = original && i !== j && n && data.groups[i] === data.groups[j];
        const group = original ? data.groups[i] : name;
        const cell = item(row, "td", moved ? "moved" : i === j ? "hit" : n ? "miss" : "empty", n);
        cell.title = name + " → " + names[j] + ": " + n + (moved ? " now counted in " + group : "");
        if (moved) {
          const star = item(cell, "span", "", "*");
          star.setAttribute("aria-label", "Absorbed by " + group);
        }
      }
    }
  }
  if (extra.hidden)
    item(
      target,
      "p",
      "matrixnote",
      "* Off-diagonal counts that become correct when the labels merge.",
    );
  const before = extra.hidden + extra.remaining;
  const wrap = item(target, "div", "impact");
  for (const [name, kept, moved] of [
    ["Original", before, 0],
    ["Merged", extra.remaining, extra.hidden],
  ]) {
    const row = item(wrap, "div", "account");
    item(row, "span", "", name);
    const lane = item(row, "div", "loss");
    const active = item(lane, "span", "unresolved");
    active.style.width = (100 * kept) / (before || 1) + "%";
    if (kept && kept / (before || 1) > 0.15) active.textContent = kept;
    const hidden = item(lane, "span", "resolved");
    hidden.style.width = (100 * moved) / (before || 1) + "%";
    if (moved && moved / (before || 1) > 0.15) hidden.textContent = moved;
    item(row, "b", "", kept + (kept === 1 ? " error" : " errors"));
  }
  const key = item(wrap, "div", "legend");
  item(key, "span", "swatch warning", "Counted as wrong");
  item(key, "span", "swatch", "Absorbed by merge · " + extra.hidden);
}

$("openFile").addEventListener("click", () => $("file").click());
window.analyze = analyze;
setSample(samples.fixture, "fixture");

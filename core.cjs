"use strict";
const need = (condition, message) => {
  if (!condition) throw Error(message);
};
const int = (x, a, b) => Number.isSafeInteger(x) && x >= a && x <= b;
const str = (x) => typeof x === "string" && x.trim().length > 0;
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const sum = (a) => a.reduce((s, x) => s + x, 0);
const esc = (x) =>
  String(x).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const result = (summary, details, artifact = null) => ({
  schema_version: 1,
  summary,
  details,
  artifact,
});
function table(headers, rows, heat = null) {
  return (
    '<div class="scroll"><table><thead><tr>' +
    headers.map((h) => '<th scope="col">' + esc(h) + "</th>").join("") +
    "</tr></thead><tbody>" +
    rows
      .map(
        (r, i) =>
          "<tr>" +
          r
            .map(
              (v, j) =>
                "<td" +
                (heat && heat[i]?.[j] !== null
                  ? ' style="background:rgba(71,202,180,' +
                    Math.max(0, Math.min(0.75, heat[i][j] * 0.75)) +
                    ')"'
                  : "") +
                ">" +
                esc(v === null ? "—" : v) +
                "</td>",
            )
            .join("") +
          "</tr>",
      )
      .join("") +
    "</tbody></table></div>"
  );
}

const dense = (a) => Array.isArray(a) && Array.from(a, (_, i) => own(a, i)).every(Boolean);
function analyze(d, mode = "count") {
  need(d !== null && typeof d === "object", "Invalid matrix");
  const { labels, counts, groups } = d,
    n = labels?.length;
  need(
    dense(labels) &&
      n > 0 &&
      n <= 40 &&
      labels.every(str) &&
      new Set(labels).size === n &&
      dense(groups) &&
      groups.length === n &&
      groups.every(str) &&
      dense(counts) &&
      counts.length === n &&
      counts.every((r) => dense(r) && r.length === n && r.every((v) => int(v, 0, 1e9))),
    "Invalid matrix",
  );
  need(["count", "row", "column"].includes(mode), "Unknown normalization");
  const names = [...new Set(groups)],
    m = names.length,
    c = Array.from({ length: m }, () => Array(m).fill(0));
  let old = 0,
    total = 0;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const v = counts[i][j];
      total += v;
      if (i === j) old += v;
      c[names.indexOf(groups[i])][names.indexOf(groups[j])] += v;
    }
  need(total > 0, "Empty matrix");
  const rs = c.map(sum),
    cs = names.map((_, j) => sum(c.map((r) => r[j]))),
    hits = sum(c.map((r, i) => r[i]));
  const view = c.map((r, i) =>
    r.map((v, j) =>
      mode === "count"
        ? v
        : (mode === "row" ? rs[i] : cs[j])
          ? v / (mode === "row" ? rs[i] : cs[j])
          : null,
    ),
  );
  const classes = names.map((name, i) => {
    const tp = c[i][i],
      den = cs[i] + rs[i];
    return {
      name,
      precision: cs[i] ? tp / cs[i] : null,
      recall: rs[i] ? tp / rs[i] : null,
      support: rs[i],
      predicted: cs[i],
      f1: den ? (2 * tp) / den : null,
      iou: den ? tp / (den - tp) : null,
    };
  });
  const avg = (key) => {
    const defined = classes.map((c) => c[key]).filter((v) => v !== null);
    return defined.length ? sum(defined) / defined.length : null;
  };
  return result(
    {
      classes: m,
      samples: total,
      original_accuracy: old / total,
      merged_accuracy: hits / total,
      macro_f1: avg("f1"),
      mean_iou: avg("iou"),
    },
    { names, counts: c, view, mode, classes },
  );
}
function render(r) {
  const { names, view, mode } = r.details,
    max = mode === "count" ? Math.max(1, ...view.flat()) : 1;
  const pct = (x) => (x === null ? "—" : (100 * x).toFixed(1) + "%");
  return (
    table(
      ["Truth ↓ / Pred →", ...names],
      view.map((v, i) => [names[i], ...v.map((x) => (mode === "count" ? x : pct(x)))]),
      view.map((v) => [null, ...v.map((x) => (x === null ? null : x / max))]),
    ) +
    "<h3>Merged class metrics</h3>" +
    table(
      ["Group", "Truth support", "Predicted", "Precision", "Recall", "F1", "IoU"],
      r.details.classes.map((c) => [
        c.name,
        c.support,
        c.predicted,
        pct(c.precision),
        pct(c.recall),
        pct(c.f1),
        pct(c.iou),
      ]),
    )
  );
}

if (typeof module !== "undefined") module.exports = { analyze, render };

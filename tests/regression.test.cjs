"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { analyze, render } = require("../core.cjs");
const fixture = require("../examples/fixture.json");
const variant = require("../examples/variant.json");
const config = require("../config.json");

test("the default browser control reproduces the complete published example", () => {
  const expected = require("../examples/fixture.report.json");
  const snapshot = structuredClone(fixture);
  assert.deepEqual(analyze(fixture, config.default), expected);
  assert.deepEqual(fixture, snapshot);
  assert.doesNotMatch(render(expected), /\b(?:NaN|Infinity|undefined)\b/);
  for (const data of [fixture, variant]) {
    for (const arg of config.options?.map(([v]) => v) ?? [config.min, config.default, config.max]) {
      const r = analyze(data, arg);
      assert.deepEqual(JSON.parse(JSON.stringify(r)), r);
      assert.equal(render(r), render(analyze(data, arg)));
    }
  }
});
test("a non-object root or missing required field cannot produce a report", () => {
  for (const d of [null, false, 0, [], "text"]) assert.throws(() => analyze(d));
  for (const field of Object.keys(fixture)) {
    const data = structuredClone(fixture);
    delete data[field];
    assert.throws(() => analyze(data), field);
  }
});

test("identity and single-group mappings preserve all samples", () => {
  const one = analyze({ ...fixture, groups: fixture.labels.map(() => "all") });
  assert.deepEqual(one.details.counts, [[125]]);
  assert.equal(one.summary.merged_accuracy, 1);
  assert.equal(one.summary.mean_iou, 1);
  assert.deepEqual(analyze(variant).details.counts, fixture.counts);
  const matrix = analyze(fixture).details.counts;
  for (const mode of ["row", "column"]) {
    const r = analyze(fixture, mode);
    assert.deepEqual(r.details.counts, matrix);
    const v = r.details.view;
    for (let i = 0; i < v.length; i++) {
      const values = mode === "row" ? v[i] : v.map((row) => row[i]);
      assert.ok(Math.abs(values.reduce((s, x) => s + x, 0) - 1) < 1e-12);
    }
  }
});

test("cell and dimension boundaries, invalid names, unknown modes and escaped markup", () => {
  function square(n) {
    const labels = Array.from({ length: n }, (_, i) => String(i));
    return { labels, groups: labels, counts: labels.map(() => labels.map(() => 1e9)) };
  }
  assert.equal(analyze(square(40)).summary.samples, 1.6e12);
  assert.throws(() => analyze(square(41)), /Invalid matrix/);
  for (const v of [-1, 1e9 + 1, 0.5, true, NaN, Infinity, "2"])
    assert.throws(() => analyze({ ...square(1), counts: [[v]] }), /Invalid matrix/);
  assert.throws(() => analyze({ ...square(1), counts: [[0]] }), /Empty matrix/);
  assert.throws(() => analyze({ ...square(2), labels: ["a", "a"] }));
  assert.throws(() => analyze({ ...square(1), groups: [" "] }));
  assert.throws(() => analyze(fixture, "total"), /normalization/);
  const out = render(analyze({ ...square(1), groups: ["<em>&"] }));
  assert.match(out, /&lt;em&gt;&amp;/);
  assert.doesNotMatch(out, /<em>/);
});

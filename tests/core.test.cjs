const assert = require("node:assert/strict");
const { analyze, render } = require("../core.cjs");
const fixture = require("../examples/fixture.json"),
  variant = require("../examples/variant.json");
const test = require("node:test");
test("domain oracle", () => {
  const r = analyze(fixture, "count");
  assert.equal(r.summary.samples, 125);
  assert.equal(r.details.counts[0][0], 70);
  assert.equal(r.summary.merged_accuracy, 118 / 125);
  assert.equal(r.summary.original_accuracy, 105 / 125);
  assert.equal(analyze(fixture, "row").details.view[0][0], 1);
  assert.equal(analyze(fixture, "column").details.view[0][0], 70 / 72);
  assert.throws(() => analyze({ ...fixture, groups: [] }));
});
test("both examples and deterministic output", () => {
  for (const data of [fixture, variant]) {
    const a = analyze(data, "count");
    assert.deepEqual(a, analyze(data, "count"));
    assert.equal(a.schema_version, 1);
    assert.doesNotThrow(() => JSON.stringify(a));
    assert.equal(typeof render(a), "string");
  }
});
test("invalid input", () => {
  assert.throws(() => analyze({}, "count"));
});

test("class metrics preserve support and distinguish absent classes from zero rate", () => {
  const d = {
    labels: ["one", "two", "three", "absent"],
    groups: ["major", "major", "minor", "empty"],
    counts: [
      [3, 1, 0, 0],
      [2, 4, 1, 0],
      [2, 0, 0, 0],
      [0, 0, 0, 0],
    ],
  };
  const r = analyze(d, "row");
  assert.deepEqual(r.details.counts, [
    [10, 1, 0],
    [2, 0, 0],
    [0, 0, 0],
  ]);
  assert.equal(r.summary.samples, 13);
  assert.equal(r.details.classes[0].support, 11);
  assert.equal(r.details.classes[0].predicted, 12);
  assert.equal(r.details.classes[0].f1, 20 / 23);
  assert.equal(r.details.classes[0].iou, 10 / 13);
  assert.equal(r.details.classes[1].f1, 0);
  assert.equal(r.details.classes[2].f1, null);
  assert.equal(r.details.classes[2].recall, null);
  assert.equal(r.summary.macro_f1, 10 / 23);
  assert.equal(r.summary.mean_iou, 5 / 13);
  assert.deepEqual(r.details.view[2], [null, null, null]);
  assert.match(render(r), /Merged class metrics/);
  assert.ok(!render(r).includes("NaN"));
});
test("sparse Node API input is rejected before aggregation", () => {
  assert.throws(
    () => analyze({ ...fixture, counts: Array(fixture.labels.length) }),
    /Invalid matrix/,
  );
  const row = Array(fixture.labels.length);
  row[0] = 1;
  assert.throws(
    () => analyze({ ...fixture, counts: [row, ...fixture.counts.slice(1)] }),
    /Invalid matrix/,
  );
});

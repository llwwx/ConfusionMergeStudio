"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { analyze, mergeImpact, renderImpact } = require("../core.cjs");
const fixture = require("../examples/fixture.json");
const variant = require("../examples/variant.json");
const config = require("../config.json");
test("side report is reproducible, serializable and leaves the input unchanged", () => {
  for (const d of [fixture, variant]) {
    const copy = structuredClone(d);
    const x = mergeImpact(d, config.default);
    assert.deepEqual(d, copy);
    assert.deepEqual(x, JSON.parse(JSON.stringify(x)));
    assert.deepEqual(x, mergeImpact(copy, config.default));
    assert.doesNotMatch(renderImpact(x), /\b(?:undefined|NaN|Infinity)\b/);
  }
  assert.throws(() => mergeImpact(null));
});

test("both directions of the forest confusion account for the entire gain", () => {
  const x = mergeImpact(fixture);
  assert.deepEqual(x, {
    hidden: 13,
    remaining: 7,
    share: 13 / 20,
    gain: 13 / 125,
    pairs: [
      { truth: "Oak", predicted: "Pine", group: "Forest", count: 8 },
      { truth: "Pine", predicted: "Oak", group: "Forest", count: 5 },
    ],
  });
  assert.equal(mergeImpact(variant).hidden, 0);
});
test("absent classes and perfect predictions never divide by zero", () => {
  const d = {
    labels: ["a", "b"],
    groups: ["x", "x"],
    counts: [
      [2, 0],
      [0, 0],
    ],
  };
  assert.equal(mergeImpact(d).share, null);
  assert.equal(
    mergeImpact({
      ...d,
      counts: [
        [0, 3],
        [1, 0],
      ],
    }).share,
    1,
  );
  assert.throws(() => mergeImpact({ ...d, counts: [[2, 0], new Array(2)] }));
});
test("gain decomposes the difference for every partition of three labels", () => {
  for (const a of ["x", "y", "z"])
    for (const b of ["x", "y", "z"])
      for (const c of ["x", "y", "z"]) {
        const data = {
          labels: ["0", "1", "2"],
          groups: [a, b, c],
          counts: [
            [1, 4, 2],
            [3, 7, 9],
            [5, 1, 6],
          ],
        };
        const result = analyze(data).summary;
        const impact = mergeImpact(data);
        assert.ok(
          Math.abs(result.merged_accuracy - result.original_accuracy - impact.gain) < 1e-14,
        );
        assert.equal(impact.hidden + impact.remaining, 24);
      }
});

test("documented diagnostic matches the complete standalone export", () => {
  const expected = require("../examples/merge-impact.json");
  assert.deepEqual(mergeImpact(fixture, config.default), expected);
});

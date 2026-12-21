const assert=require("node:assert/strict");const {analyze,render}=require("../core.cjs");const fixture=require("../examples/fixture.json"),variant=require("../examples/variant.json");
const test=require("node:test");
test("domain oracle",()=>{
const r=analyze(fixture,"count");assert.equal(r.summary.samples,125);assert.equal(r.details.counts[0][0],70);
assert.equal(r.summary.merged_accuracy,118/125);assert.equal(r.summary.original_accuracy,105/125);
assert.equal(analyze(fixture,"row").details.view[0][0],1);
assert.equal(analyze(fixture,"column").details.view[0][0],70/72);
assert.throws(()=>analyze({...fixture,groups:[]}));
});
test("both examples and deterministic output",()=>{for(const data of [fixture,variant]){const a=analyze(data,"count");assert.deepEqual(a,analyze(data,"count"));assert.equal(a.schema_version,1);assert.doesNotThrow(()=>JSON.stringify(a));assert.equal(typeof render(a),"string");}});
test("invalid input",()=>{assert.throws(()=>analyze({},"count"));});

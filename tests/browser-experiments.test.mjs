import assert from "node:assert/strict";
import test from "node:test";
import { getBrowserExperiment, hasBrowserExperiment } from "../src/lib/browser-experiments.mjs";
import { browserCases } from "./browser-experiment-cases.mjs";

for (const [id, [label, value], baseline, changed] of browserCases) {
  test(id + " 默认和调参结果符合基准", () => {
    const { controls, run } = getBrowserExperiment(id);
    assert.equal(controls.filter((control) => control.label === label).length, 1);
    const defaults = controls.map(({ initial }) => initial);
    const alternate = controls.map((control) => control.label === label ? value : control.initial);
    assert.deepEqual(run(defaults).map(([, output]) => output), baseline);
    assert.deepEqual(run(alternate).map(([, output]) => output), changed);
  });
}

test("实验中心的网页标记覆盖已有 XOR 和本轮网页实验", () => {
  for (const [id] of browserCases) assert.equal(hasBrowserExperiment(id), true);
  assert.equal(hasBrowserExperiment("xor"), true);
  for (const id of ["tree-depth", "lenet-mnist", "resnet-mnist", "gpt1-transfer", "bert-masked-context"]) {
    assert.equal(hasBrowserExperiment(id), false);
  }
});

test("FlashAttention 在因果掩码及 Q/K 放大 30 倍时仍与稠密注意力一致", () => {
  const { run } = getBrowserExperiment("flashattention-online-softmax");
  assert.deepEqual(run([129, 31, 1, 30]).map(([, value]) => value), ["16641", "496", "0.0000000000", "通过"]);
});

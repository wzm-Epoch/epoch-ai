import test from "node:test";
import assert from "node:assert/strict";
import { lessonDemos } from "../src/lib/lesson-demos.mjs";

const outputs = (id, ...inputs) => lessonDemos[id].run(inputs).map(([, value]) => value);

test("类别不平衡与分类阈值演示使用一致的计数与分母", () => {
  assert.deepEqual(outputs("class-imbalance", 5), ["95", "5", "95.0%", "0.0%"]);
  assert.deepEqual(outputs("class-imbalance", 20), ["80", "20", "80.0%", "0.0%"]);
  assert.deepEqual(outputs("decision-threshold", 70), ["2", "1", "1", "66.7%", "66.7%"]);
  assert.deepEqual(outputs("decision-threshold", 50), ["3", "2", "0", "60.0%", "100.0%"]);
  assert.deepEqual(outputs("decision-threshold", 100), ["0", "0", "3", "未定义", "0.0%"]);
});

test("XOR 四种输入和标量链式法则与手算一致", () => {
  const pairs = [[0, 0], [0, 1], [1, 0], [1, 1]];
  assert.deepEqual(pairs.map((pair) => outputs("xor-gates", ...pair).at(-1)), ["0", "1", "1", "0"]);
  assert.deepEqual(outputs("chain-step", .5, .05), ["1.0000", "2.0000", "0.5000", "4.0000", "0.3000", "0.0200"]);
  assert.equal(outputs("chain-step", .5, .15).at(-1), "0.9800");
});

test("卷积窗口四个位置与输出尺寸和参数量与手算一致", () => {
  const windows = [[1, 1], [1, 2], [2, 1], [2, 2]];
  assert.deepEqual(windows.map((window) => outputs("kernel-window", ...window).at(-1)), ["-2", "0", "0", "-1"]);
  assert.deepEqual(outputs("convolution-shape", 32, 2, 2), ["16", "6 × 16 × 16", "1536", "156"]);
  assert.deepEqual(outputs("convolution-shape", 5, 3, 0), ["1", "6 × 1 × 1", "6", "156"]);
});

test("ResNet 演示正确计算梯度缩放和残差", () => {
  assert.deepEqual(outputs("gradient-depth", 4, .5), ["0.5 的 4 次方", "0.0625"]);
  assert.equal(outputs("gradient-depth", 4, 1.2).at(-1), "2.0736");
  assert.deepEqual(outputs("residual-mapping", 10, 12), ["10", "2", "12"]);
  assert.deepEqual(outputs("residual-mapping", 10, 7), ["10", "-3", "7"]);
});

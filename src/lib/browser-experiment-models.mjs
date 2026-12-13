import { lessonDemos } from "./lesson-demos.mjs";

const sum = (values) => values.reduce((total, value) => total + value, 0);
const size = 8;

function countBits(mask) {
  let count = 0;
  for (; mask; mask &= mask - 1) count++;
  return count;
}

function sampleMasks(rounds) {
  // Fixed browser seed and draw order keep repeat runs and shared prefixes reproducible.
  let seed = 42;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  }

  const totals = [0, 0, 0];
  for (let sequence = 0; sequence < 2048; sequence++) {
    let dynamic = 0;
    let bank = 0;
    for (let round = 0; round < 40; round++) {
      let mask = 0;
      while (countBits(mask) < 3) mask |= 1 << Math.floor(20 * random());
      if (round >= rounds) continue;
      dynamic |= mask;
      if (round < 10) bank |= mask;
    }
    totals[0] += 3;
    totals[1] += countBits(bank);
    totals[2] += countBits(dynamic);
  }
  return totals.map((count) => (100 * count / (2048 * 20)).toFixed(2) + "%");
}

// The first two rows of NumPy default_rng(42).normal(0, 0.2, (2, 8)).
const loraInitial = [
  [0.06094341595088627, -0.20799682124809912, 0.15009023916129147, 0.1881129432782428,
    -0.3902070377307673, -0.26043590137246364, 0.025568080633457075, -0.06324851846871644],
  [-0.0033602315008577593, -0.17060878551471603, 0.17587959497256572, 0.15555838708578967,
    0.01320613951224321, 0.22544824139360659, 0.09350186845040913, -0.17185849257664765],
];

function loraFit(rank, steps, diagonal) {
  // Since the base stays frozen, the residual can be computed against the target update.
  const a = loraInitial.slice(0, rank).map((row) => [...row]);
  const b = Array.from({ length: size }, () => Array(rank).fill(0));
  const update = () => b.map((row) => Array.from({ length: size }, (_, column) =>
    sum(row.map((weight, i) => weight * a[i][column]))));
  const residual = () => update().map((row, i) => row.map((weight, j) => weight - (i === j ? diagonal[i] : 0)));
  const rate = 0.2 / size;
  for (let step = 0; step < steps; step++) {
    const diff = residual();
    const gradA = a.map((row, r) => row.map((_, j) => sum(b.map((column, i) => column[r] * diff[i][j]))));
    const gradB = b.map((row, i) => row.map((_, r) => sum(a[r].map((weight, j) => weight * diff[i][j]))));
    a.forEach((row, r) => row.forEach((weight, j) => { row[j] = weight - rate * gradA[r][j]; }));
    b.forEach((row, i) => row.forEach((weight, r) => { row[r] = weight - rate * gradB[i][r]; }));
  }
  return Math.hypot(...residual().flat()) / size;
}

export const modelExperiments = {
  "roberta-mask-coverage": {
    description: "对 2,048 条 20 位置序列模拟三种遮盖策略，每轮抽 3 个位置。网页用固定的独立随机序列。",
    controls: [{ label: "读取轮数", initial: 20, min: 1, max: 40, step: 1 }],
    run(values) {
      const [rounds] = values;
      const measured = sampleMasks(rounds);
      const theory = lessonDemos["roberta-mask-coverage"].run([rounds]);
      return theory.map(([label, expected], i) => [label + "（实测 / 理论）", measured[i] + " / " + expected]);
    },
  },
  "gpt3-context-examples": {
    description: "运行 Python 实验中的固定查询，改变前三条示例的可见数量，用后验概率预测模 4 位移。",
    controls: [{ label: "提示示例数", initial: 1, min: 0, max: 3, step: 1 }],
    run(values) {
      return lessonDemos["gpt3-example-prefix"].run(values);
    },
  },
  "instructgpt-preferences": {
    description: "固定 Python 种子 42 训练得到的三项奖励，调节 KL 权重，重新计算最优策略和相对参考的 KL。",
    controls: [{ label: "KL 权重 β", initial: 0.75, min: 0.25, max: 3, step: 0.25 }],
    run(values) {
      const [beta] = values;
      const rewards = [2.9440679716576703, 2.0058269334835837, 0.7512663056451182];
      const reference = [.15, .50, .35];
      const peak = Math.max(...rewards);
      const weights = reference.map((probability, i) => probability * Math.exp((rewards[i] - peak) / beta));
      const total = sum(weights);
      const policy = weights.map((weight) => weight / total);
      return [
        ["策略 A / B / C", policy.map((p) => (100 * p).toFixed(2) + "%").join(" / ")],
        ["相对参考策略的 KL", sum(policy.map((p, i) => p * Math.log(p / reference[i]))).toFixed(4)],
      ];
    },
  },
  "lora-rank-update": {
    description: "用 Python 实验的初始权重，对同一个 8×8 秩 2 目标，训练全矩阵与所选秩的低秩因子。",
    controls: [
      { label: "适配秩", initial: 1, min: 1, max: 2, step: 1 },
      { label: "训练步数", initial: 1200, min: 1, max: 1200, step: 1 },
    ],
    run(values) {
      const [rank, steps] = values;
      const diagonal = [3, 2, 0, 0, 0, 0, 0, 0];
      const initial = Math.hypot(...diagonal) / size;
      // Each full-matrix gradient step scales the whole residual by the same factor.
      const fullError = initial * (1 - 0.2 / size) ** steps;
      return [
        ["冻结基线 RMSE", initial.toFixed(6)],
        ["全矩阵 RMSE", fullError.toFixed(6)],
        ["LoRA 可训练参数", String(2 * size * rank)],
        ["LoRA RMSE", loraFit(rank, steps, diagonal).toFixed(6)],
        ["LoRA 可达 RMSE 下界", (Math.hypot(...diagonal.slice(rank)) / size).toFixed(6)],
      ];
    },
  },
};

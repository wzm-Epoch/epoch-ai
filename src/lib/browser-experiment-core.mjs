import { attentionOutput, attentionScores, attentionWeights, rankingMetrics } from "./lesson-demos.mjs";

const vector = (values, digits) => values.map((value) => value.toFixed(digits)).join("、");

export const coreExperiments = {
  "transformer-attention": {
    description: "计算三处查询的注意力权重，并比较修改第三个 V 前后的输出。",
    controls: [{ label: "替换后的第三个 V", initial: 300, min: -300, max: 300, step: 1 }],
    run([replacement]) {
      return [false, true].flatMap((causal) => {
        const name = causal ? "因果掩码" : "全可见";
        const weights = [1, 2, 3].map((position) => attentionWeights(attentionScores(position), causal ? position : 3));
        return [
          [name + "权重（查询位置 1、2、3）", weights.map((row) => vector(row, 6)).join(" ｜ ")],
          [name + "原始输出", vector(weights.map((row) => attentionOutput(row, 30)), 6)],
          [name + "输出变化", vector(weights.map((row) => (replacement - 30) * row[2]), 6)],
        ];
      });
    },
  },
  "dpo-preference-pairs": {
    description: "沿用 Python 的三组偏好票数和参考策略，从同一初值更新三候选策略。",
    controls: [
      { label: "DPO 权重 β", initial: 1, min: 0.5, max: 2, step: 0.1 },
      { label: "训练步数", initial: 2000, min: 1, max: 3000, step: 1 },
    ],
    run([beta, steps]) {
      const pairs = [[0, 1, 0.75], [0, 2, 0.90], [1, 2, 0.75]];
      const reference = [0.15, 0.50, 0.35];
      const logits = [0, 0, 0];
      for (let step = 0; step < steps; step++) {
        const gradient = [0, 0, 0];
        for (const [left, right, target] of pairs) {
          const score = beta * (logits[left] - logits[right]);
          const residual = beta * (1 / (1 + Math.exp(-score)) - target);
          gradient[left] += residual;
          gradient[right] -= residual;
        }
        logits.forEach((logit, i) => { logits[i] = logit - 0.5 * gradient[i] / pairs.length; });
      }
      const loss = pairs.reduce((sum, [left, right, target]) => {
        const score = beta * (logits[left] - logits[right]);
        return sum + Math.max(score, 0) + Math.log1p(Math.exp(-Math.abs(score))) - target * score;
      }, 0) / pairs.length;
      const weights = reference.map((probability, i) => probability * Math.exp(logits[i]));
      const total = weights.reduce((sum, weight) => sum + weight, 0);
      return [
        ["策略 A / B / C", weights.map((weight) => (100 * weight / total).toFixed(2) + "%").join(" / ")],
        ["成对损失", loss.toFixed(4)],
      ];
    },
  },
  "chinchilla-compute-budget": {
    description: "按同一损失拟合公式比较指定参数规模和解析最优规模。预算档位 1 对应 6 × 10²⁰ FLOPs。",
    controls: [
      { label: "预算倍数", initial: 1, min: 1, max: 16, step: 1 },
      { label: "模型参数量（十亿）", initial: 1, min: 0.25, max: 4, step: 0.25 },
    ],
    run([multiple, billions]) {
      const [floor, a, b, alpha, beta] = [1.69, 406.4, 410.7, 0.34, 0.28];
      const compute = multiple * 6e20;
      const parameters = billions * 1e9;
      const optimal = (alpha * a / (beta * b)) ** (1 / (alpha + beta)) * (compute / 6) ** (beta / (alpha + beta));
      const report = (size) => {
        const tokens = compute / (6 * size);
        const loss = floor + a / size ** alpha + b / tokens ** beta;
        return (size / 1e9).toFixed(3) + " / " + (tokens / 1e9).toFixed(3) + " / " + loss.toFixed(4);
      };
      return [
        ["指定规模（参数十亿 / 词元十亿 / 损失）", report(parameters)],
        ["解析最优（参数十亿 / 词元十亿 / 损失）", report(optimal)],
      ];
    },
  },
  "gqa-kv-cache": {
    description: "固定 1 条序列、32 层、32 个查询头、头维 128。按 K 和 V 的原始载荷计算缓存。",
    controls: [
      { label: "序列词元数", initial: 4096, min: 1, max: 32768, step: 1 },
      { label: "每元素字节数", initial: 2, min: 1, max: 4, step: 1 },
    ],
    run([tokens, bytes]) {
      return [["MHA（32 头）", 32], ["GQA（8 头）", 8], ["MQA（1 头）", 1]].map(([label, heads]) => [
        label, Number((2 * 32 * tokens * heads * 128 * bytes / 2 ** 20).toFixed(6)) + " MiB",
      ]);
    },
  },
  "beir-ranking-metrics": {
    description: "按线性增益计算公告和学术摘要两组固定排名的 Recall@k 和 nDCG@k。",
    controls: [{ label: "截断位置 k", initial: 2, min: 1, max: 4, step: 1 }],
    run([k]) {
      return [
        ["公告 · 关键词", [1, 2, 0, 0]],
        ["公告 · 向量", [2, 0, 1, 0]],
        ["学术摘要 · 关键词", [2, 1, 0, 0]],
        ["学术摘要 · 向量", [1, 2, 0, 0]],
      ].flatMap(([label, grades]) => {
        const [recall, ndcg] = rankingMetrics(grades, k);
        return [[label + " Recall", recall.toFixed(4)], [label + " nDCG", ndcg.toFixed(4)]];
      });
    },
  },
};

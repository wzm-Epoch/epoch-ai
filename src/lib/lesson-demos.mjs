const percent = (part, total) => total ? (100 * part / total).toFixed(1) + "%" : "未定义";
const decimal = (number) => number.toFixed(4);

const attentionVectors = [[1, 0], [0, 1], [1, 1]];
export const attentionScores = (position) => {
  const [x, y] = attentionVectors[position - 1];
  return attentionVectors.map(([a, b]) => (x * a + y * b) / Math.sqrt(2));
};
export const attentionWeights = (scores, visible = scores.length) => {
  const exponentials = scores.map((score, index) => index < visible ? Math.exp(score) : 0);
  const total = exponentials.reduce((sum, weight) => sum + weight, 0);
  return exponentials.map((weight) => weight / total);
};
export const attentionOutput = ([first, second, third], lastValue) => 10 * first + 20 * second + lastValue * third;
const vectorText = (values) => values.map(decimal).join("，");

const switchDemand = [5, 1, 2, 0];
export const nf4Levels = [
  -1, -0.6961928009986877, -0.5250730514526367, -0.39491748809814453,
  -0.28444138169288635, -0.18477343022823334, -0.09105003625154495, 0,
  0.07958029955625534, 0.16093020141124725, 0.24611230194568634, 0.33791524171829224,
  0.44070982933044434, 0.5626170039176941, 0.7229568362236023, 1,
];

const scoredCases = [
  { score: 95, positive: true }, { score: 86, positive: false },
  { score: 74, positive: true }, { score: 61, positive: false },
  { score: 54, positive: true }, { score: 38, positive: false },
  { score: 28, positive: false }, { score: 12, positive: false },
];

const pagedLengths = [3, 7, 10];
const draftProbabilities = [0.2, 0.5, 0.3];
const noticeVectors = [
  ["S01", [0.7, 0, 0]],
  ["S02", [0.9, 0.25, 0.1]],
  ["W02", [0.1, 1, 0]],
  ["P01", [0, 0.2, 1]],
];
const positionTrials = [1, 3, 5];
const votingCases = [
  { answer: 3, samples: [4, 3, 3, 3, 4] },
  { answer: 4, samples: [4, 4, 5, 5, 5] },
  { answer: 5, samples: [5, 5, 6, 7, 5] },
  { answer: 6, samples: [5, 6, 6, 7, 6] },
];
const stepCases = [
  { steps: "2x=6 → x=3", answer: 3, labels: ["正确", "正确"] },
  { steps: "2x=5 → x=3", answer: 3, labels: ["错误", "错误"] },
  { steps: "2x=6 → x=4", answer: 4, labels: ["正确", "错误"] },
];
const budgetCases = [
  { answer: 3, candidates: [[3, 0.80], [4, 0.30], [5, 0.60]] },
  { answer: 4, candidates: [[4, 0.75], [5, 0.50], [3, 0.52]] },
  { answer: 5, candidates: [[4, 0.55], [6, 0.61], [5, 0.88]] },
  { answer: 6, candidates: [[7, 0.57], [6, 0.82], [8, 0.71]] },
];
const helmRuns = [
  { name: "短答", original: [1, 2], perturbed: [1, 2], paired: [0, 2], cost: 1 },
  { name: "带检查", original: [2, 2], perturbed: [1, 1], paired: [1, 1], cost: 3 },
];

export function rankingMetrics(grades, cutoff) {
  const top = grades.slice(0, cutoff);
  const ideal = [...grades].sort((a, b) => b - a).slice(0, cutoff);
  const dcg = (values) => values.reduce((sum, grade, index) => sum + grade / Math.log2(index + 2), 0);
  return [
    top.filter((grade) => grade > 0).length / grades.filter((grade) => grade > 0).length,
    dcg(top) / dcg(ideal),
  ];
}

function visibleAtEdge(position, width) {
  return position <= width || position > 5 - width;
}

function countVotes(samples) {
  const votes = new Map();
  for (const answer of samples) votes.set(answer, (votes.get(answer) ?? 0) + 1);
  return [...votes].sort((a, b) => b[1] - a[1])[0];
}

export const convolutionInput = [[1, 2, 0], [0, 1, 3], [2, 1, 0]];

/** @typedef {{name: string, min: number, max: number, step: number, initial: number}} DemoControl */
/** @typedef {{title: string, description: string, controls: DemoControl[], run: (values: number[]) => [string, string][]}} Demo */
/** @satisfies {Record<string, Demo>} */
export const lessonDemos = {
  "class-imbalance": {
    title: "准确率为何会误导",
    description: "构造 100 封邮件，让模型把所有邮件判为正常。改变真正的垃圾邮件数量，观察两个指标如何变化。",
    controls: [{ name: "垃圾邮件数量", min: 1, max: 50, step: 1, initial: 5 }],
    run(values) {
      const [positives] = values;
      return [
        ["正确识别的正常邮件", String(100 - positives)],
        ["漏掉的垃圾邮件", String(positives)],
        ["准确率", percent(100 - positives, 100)],
        ["垃圾邮件召回率", percent(0, positives)],
      ];
    },
  },
  "decision-threshold": {
    title: "移动垃圾邮件判定阈值",
    description: "八封示例邮件的分数和实际类别固定。分数等于或高于阈值时，模型判为垃圾邮件。",
    controls: [{ name: "判定阈值", min: 0, max: 100, step: 1, initial: 70 }],
    run(values) {
      const [threshold] = values;
      const selected = scoredCases.filter(({ score }) => score >= threshold);
      const tp = selected.filter(({ positive }) => positive).length;
      const positives = scoredCases.filter(({ positive }) => positive).length;
      return [
        ["真正例 TP", String(tp)], ["假正例 FP", String(selected.length - tp)],
        ["假负例 FN", String(positives - tp)], ["精确率", percent(tp, selected.length)],
        ["召回率", percent(tp, positives)],
      ];
    },
  },
  "xor-gates": {
    title: "用两个 ReLU 表示 XOR",
    description: "切换两个二值输入，观察两个隐藏单元如何将输入和折成 XOR。这里的权重由教学示例直接构造。",
    controls: [
      { name: "输入 x₁", min: 0, max: 1, step: 1, initial: 1 },
      { name: "输入 x₂", min: 0, max: 1, step: 1, initial: 0 },
    ],
    run(values) {
      const [x1, x2] = values;
      const sum = x1 + x2;
      const hidden1 = Math.max(0, sum);
      const hidden2 = Math.max(0, sum - 1);
      return [
        ["输入和 s", String(sum)], ["隐藏单元 h₁ = ReLU(s)", String(hidden1)],
        ["隐藏单元 h₂ = ReLU(s − 1)", String(hidden2)], ["输出 h₁ − 2h₂", String(hidden1 - 2 * hidden2)],
      ];
    },
  },
  "chain-step": {
    title: "逐层看梯度与一次参数更新",
    description: "单样本 x=2、目标 y=1，两层均为线性，第二层权重固定为 2。损失是预测差的平方乘以 ½。滑动第一层的权重和学习率。",
    controls: [
      { name: "第一层权重", min: -1, max: 1, step: .05, initial: .5 },
      { name: "学习率", min: .01, max: .2, step: .01, initial: .05 },
    ],
    run(values) {
      const [weight, rate] = values;
      const hidden = 2 * weight;
      const prediction = 2 * hidden;
      const error = prediction - 1;
      const loss = .5 * error ** 2;
      const gradient = error * 2 * 2;
      const nextWeight = weight - rate * gradient;
      return [
        ["隐藏值 h", decimal(hidden)], ["预测值 ŷ", decimal(prediction)], ["当前损失", decimal(loss)],
        ["梯度 ∂L/∂w", decimal(gradient)], ["更新后权重", decimal(nextWeight)],
        ["更新后损失", decimal(.5 * (4 * nextWeight - 1) ** 2)],
      ];
    },
  },
  "kernel-window": {
    title: "移动卷积窗口，手算互相关",
    description: "在 3×3 输入上滑动 2×2 核，步幅为 1，填充为 0。左列权重为 1，右列权重为 −1。窗口位置从 1 开始编号。",
    controls: [
      { name: "窗口起始行", min: 1, max: 2, step: 1, initial: 1 },
      { name: "窗口起始列", min: 1, max: 2, step: 1, initial: 1 },
    ],
    run(values) {
      const [row, column] = values;
      const [a, b] = convolutionInput[row - 1].slice(column - 1, column + 1);
      const [c, d] = convolutionInput[row].slice(column - 1, column + 1);
      return [
        ["窗口第一行", a + "，" + b], ["窗口第二行", c + "，" + d],
        ["逐项相乘后求和", a + " − " + b + " + " + c + " − " + d],
        ["对应输出值", String(a - b + c - d)],
      ];
    },
  },
  "convolution-shape": {
    title: "卷积输出尺寸和参数量",
    description: "固定单通道输入、6 个 5×5 核、每核一个偏置且膨胀率为 1。改变输入边长、步幅和每边填充，比较尺寸与参数量。",
    controls: [
      { name: "输入边长", min: 5, max: 32, step: 1, initial: 32 },
      { name: "步幅", min: 1, max: 3, step: 1, initial: 1 },
      { name: "每边填充", min: 0, max: 2, step: 1, initial: 0 },
    ],
    run(values) {
      const [side, stride, padding] = values;
      const output = Math.floor((side + 2 * padding - 5) / stride) + 1;
      return [
        ["每边输出尺寸", String(output)],
        ["输出张量（通道 × 高 × 宽）", "6 × " + output + " × " + output],
        ["所有特征图元素数", String(6 * output ** 2)],
        ["可训练参数", "156"],
      ];
    },
  },
  "gradient-depth": {
    title: "多层梯度如何缩放",
    description: "考虑一条标量梯度路径，各层的局部导数相同。将每层导数连乘，观察经过多层后梯度怎样变化。",
    controls: [
      { name: "层数", min: 1, max: 50, step: 1, initial: 4 },
      { name: "每层局部导数", min: .1, max: 1.5, step: .1, initial: .5 },
    ],
    run(values) {
      const [depth, derivative] = values;
      const ratio = Number((derivative ** depth).toPrecision(6));
      return [["乘积形式", derivative + " 的 " + depth + " 次方"], ["梯度缩放比", String(ratio)]];
    },
  },
  "residual-mapping": {
    title: "把预测拆成输入与修正量",
    description: "指定原输入和相加处的目标值，计算残差分支要输出的修正量。",
    controls: [
      { name: "原始输入", min: 0, max: 20, step: 1, initial: 10 },
      { name: "目标输出", min: 0, max: 20, step: 1, initial: 12 },
    ],
    run(values) {
      const [input, target] = values;
      const change = target - input;
      return [["捷径分支 x", String(input)], ["残差 F(x)", String(change)], ["两路相加", String(input + change)]];
    },
  },
  "attention-qkv": {
    title: "从 Q、K、V 手算一个输出",
    description: "三行 Q 和 K 都是 (1,0)、(0,1)、(1,1)。值向量的前两行固定为 10 和 20。切换查询位置，再改第三个值，比较分数、权重和输出。",
    controls: [
      { name: "查询位置", min: 1, max: 3, step: 1, initial: 2 },
      { name: "第三个值", min: 0, max: 300, step: 10, initial: 30 },
    ],
    run(values) {
      const [position, lastValue] = values;
      const scores = attentionScores(position);
      const weights = attentionWeights(scores);
      return [
        ["缩放后的三个分数", vectorText(scores)],
        ["三个注意力权重", vectorText(weights)],
        ["加权输出", decimal(attentionOutput(weights, lastValue))],
      ];
    },
  },
  "attention-causal": {
    title: "用因果掩码屏蔽未来位置",
    description: "沿用同一组 Q、K、V，比较全可见与因果掩码。将第三个值提高到 300，依次查看第 1、2、3 个查询位置受到的影响。",
    controls: [
      { name: "查询位置", min: 1, max: 3, step: 1, initial: 2 },
      { name: "第三个值", min: 0, max: 300, step: 10, initial: 30 },
    ],
    run(values) {
      const [position, lastValue] = values;
      const scores = attentionScores(position);
      const unmasked = attentionWeights(scores);
      const causal = attentionWeights(scores, position);
      return [
        ["因果掩码下的权重", vectorText(causal)],
        ["全可见输出", decimal(attentionOutput(unmasked, lastValue))],
        ["因果掩码输出", decimal(attentionOutput(causal, lastValue))],
      ];
    },
  },
  "gpt1-next-token": {
    title: "移动下一词元预测位置",
    description: "把教学序列「我｜想｜学｜机器｜学习」向前错开一个位置构造标签。移动预测位置，核对可见前缀和正确标签。",
    controls: [{ name: "预测位置", min: 1, max: 4, step: 1, initial: 2 }],
    run(values) {
      const [position] = values;
      const tokens = ["我", "想", "学", "机器", "学习"];
      return [
        ["可见输入", tokens.slice(0, position).join("｜")],
        ["当前输入词元", tokens[position - 1]],
        ["真实下一词元", tokens[position]],
      ];
    },
  },
  "gpt1-auxiliary-loss": {
    title: "改变微调时的辅助损失权重",
    description: "将语言模型分给正确下一词元的概率固定为 0.5。调整分类的正确类别概率和语言模型权重，观察联合损失。",
    controls: [
      { name: "正确类别概率百分比", min: 20, max: 100, step: 5, initial: 80 },
      { name: "语言模型权重", min: 0, max: 1, step: .1, initial: .5 },
    ],
    run(values) {
      const [probability, weight] = values;
      const taskLoss = -Math.log(probability / 100);
      const auxiliaryLoss = weight * -Math.log(.5);
      return [
        ["分类损失", decimal(taskLoss)],
        ["加权语言模型损失", decimal(auxiliaryLoss)],
        ["联合损失", decimal(taskLoss + auxiliaryLoss)],
      ];
    },
  },
  "bert-mask-label": {
    title: "替换输入，保留原始训练标签",
    description: "固定选中「今天｜天气｜很好」的第 2 个位置。三个档位依次表示遮盖、随机替换和保留。切换档位后核对标签。",
    controls: [{ name: "替换方式", min: 1, max: 3, step: 1, initial: 1 }],
    run(values) {
      const [mode] = values;
      const [replacement, description] = [["[MASK]", "遮盖"], ["心情", "随机替换"], ["天气", "保留"]][mode - 1];
      return [
        ["处理方式", description],
        ["模型输入", `今天｜${replacement}｜很好`],
        ["第 2 个位置的标签", "天气"],
      ];
    },
  },
  "bert-mlm-loss": {
    title: "只对选中的位置计算 MLM 损失",
    description: "有两个位置被选中。调整模型分给各自正确词元的概率，再计算负对数似然的平均值。",
    controls: [
      { name: "第一个目标的正确词元概率百分比", min: 5, max: 100, step: 5, initial: 50 },
      { name: "第二个目标的正确词元概率百分比", min: 5, max: 100, step: 5, initial: 25 },
    ],
    run(values) {
      const [first, second] = values.map((probability) => Math.log(100 / probability));
      return [
        ["第一个目标的损失", decimal(first)],
        ["第二个目标的损失", decimal(second)],
        ["平均 MLM 损失", decimal((first + second) / 2)],
      ];
    },
  },
  "roberta-mask-coverage": {
    title: "重读语料时，多少位置曾被选中？",
    description: "每轮从 20 个位置抽 3 个。固定方案循环使用预先生成的掩码，动态方案每轮重抽。以下显示各策略的理论覆盖率。",
    controls: [{ name: "读取轮数", min: 1, max: 40, step: 1, initial: 10 }],
    run(values) {
      const [reads] = values;
      const coverage = (draws) => ((1 - .85 ** draws) * 100).toFixed(2) + "%";
      return [
        ["固定 1 份", coverage(1)],
        ["固定 10 份", coverage(Math.min(10, reads))],
        ["动态重抽", coverage(reads)],
      ];
    },
  },
  "roberta-batch-budget": {
    title: "固定序列预算，换算优化步数",
    description: "总预算固定为 2.56 亿条序列。三个档位依次为每批 256、2,048、8,192 条序列，按整批更新。",
    controls: [{ name: "批量档位", min: 1, max: 3, step: 1, initial: 1 }],
    run(values) {
      const [level] = values;
      const batchSize = [256, 2048, 8192][level - 1];
      return [
        ["每批序列数", String(batchSize)],
        ["优化器更新次数", String(256_000_000 / batchSize)],
      ];
    },
  },
  "gpt3-example-prefix": {
    title: "给同一查询添加示例",
    description: "固定查询为输入 2。示例依次为 0→1、1→3、3→1，第一条含噪声。教学判别器根据示例推断取模位移。",
    controls: [{ name: "示例数", min: 0, max: 3, step: 1, initial: 0 }],
    run(values) {
      const [count] = values;
      const examples = [[0, 1], [1, 3], [3, 1]].slice(0, count);
      const votes = [0, 0, 0, 0];
      for (const [input, label] of examples) votes[(label - input + 4) % 4] += 1;
      const weights = votes.map((evidence) => 9 ** evidence);
      const best = Math.max(...weights);
      const total = weights.reduce((sum, weight) => sum + weight, 0);
      const labels = weights.flatMap((weight, shift) => weight === best ? [(2 + shift) % 4] : []);
      return [
        ["提示中的示例", examples.map((pair) => pair.join("→")).join("，") || "无"],
        ["最高概率候选标签", labels.sort((a, b) => a - b).join("、")],
        ["单个最高候选的概率", (best / total * 100).toFixed(2) + "%"],
      ];
    },
  },
  "gpt3-context-budget": {
    title: "上下文能放进多少完整示例？",
    description: "以 GPT-3 的 2,048 词元窗口为例，为指令、查询和答案共预留 384 词元。示例长度包括分隔符。",
    controls: [{ name: "每个示例的词元数", min: 32, max: 256, step: 16, initial: 96 }],
    run(values) {
      const [exampleLength] = values;
      const budget = 2048 - 384;
      return [
        ["可用示例预算", String(budget)],
        ["最多完整示例", String(Math.floor(budget / exampleLength))],
        ["放完示例后的余量", String(budget % exampleLength)],
      ];
    },
  },
  "instructgpt-pair-loss": {
    title: "用奖励差预测人工偏好",
    description: "人工标注偏好 A。调整奖励模型给 A 与 B 的分数差，观察它对这条标注的预测概率和损失。",
    controls: [{ name: "A 减 B 的奖励差", min: -3, max: 3, step: 0.5, initial: 1 }],
    run(values) {
      const [margin] = values;
      const preferred = 1 / (1 + Math.exp(-margin));
      return [
        ["A 被偏好的概率", (preferred * 100).toFixed(2) + "%"],
        ["该偏好对的损失", decimal(Math.log1p(Math.exp(-margin)))],
      ];
    },
  },
  "instructgpt-kl-tradeoff": {
    title: "同一奖励下调节 KL 权重",
    description: "A、B 的奖励分别为 1 和 0，参考策略给 A 的概率为 25%。调整 KL 权重，比较两候选教学模型的最优概率。",
    controls: [{ name: "KL 权重 β", min: 0.25, max: 3, step: 0.25, initial: 1 }],
    run(values) {
      const [beta] = values;
      const best = 1 / (1 + 3 * Math.exp(-1 / beta));
      const other = 1 - best;
      const divergence = best * Math.log(best / 0.25) + other * Math.log(other / 0.75);
      return [
        ["新策略选 A 的概率", (best * 100).toFixed(2) + "%"],
        ["相对参考策略的 KL", decimal(divergence)],
      ];
    },
  },
  "dpo-pair-loss": {
    title: "用四个概率手算 DPO 损失",
    description: "偏好标签为 A 胜 B。两个策略给 B 的生成概率均为 50%，剩余概率给 C。改变两个策略给 A 的概率，观察参考分布如何影响偏好预测。",
    controls: [
      { name: "当前策略生成 A 的百分比", min: 5, max: 45, step: 5, initial: 30 },
      { name: "参考策略生成 A 的百分比", min: 5, max: 45, step: 5, initial: 15 },
      { name: "DPO 权重 β", min: 0.5, max: 2, step: 0.5, initial: 1 },
    ],
    run(values) {
      const [currentA, referenceA, beta] = values;
      const currentGap = Math.log(currentA / 50);
      const referenceGap = Math.log(referenceA / 50);
      const score = beta * (currentGap - referenceGap);
      return [
        ["当前 A/B 的对数概率差", decimal(currentGap)],
        ["参考 A/B 的对数概率差", decimal(referenceGap)],
        ["DPO 成对分数", decimal(score)],
        ["拟合的 A 胜 B 概率", (100 / (1 + Math.exp(-score))).toFixed(2) + "%"],
        ["这一条 A 胜 B 标签的损失", decimal(Math.log1p(Math.exp(-score)))],
      ];
    },
  },
  "dpo-vote-fit": {
    title: "同样多的偏好票会给出同样的生成概率吗？",
    description: "只保留 A、B，并把上一期给它们的参考概率 15% 与 50% 重新归一化。给定合成偏好票数，计算能精确匹配票数比例的两候选策略。",
    controls: [
      { name: "100 票中投给 A 的票数", min: 55, max: 95, step: 5, initial: 75 },
      { name: "DPO 权重 β", min: 0.5, max: 2, step: 0.5, initial: 1 },
    ],
    run(values) {
      const [votes, beta] = values;
      const score = Math.log(votes / (100 - votes));
      const currentLogOdds = Math.log(15 / 50) + score / beta;
      return [
        ["拟合的 A 胜 B 概率", votes + "%"],
        ["参考策略生成 A 的概率", (100 * 15 / 65).toFixed(2) + "%"],
        ["拟合策略生成 A 的概率", (100 / (1 + Math.exp(-currentLogOdds))).toFixed(2) + "%"],
      ];
    },
  },
  "lora-rank-one": {
    title: "逐步计算秩 1 的更新",
    description: "基础层为 2×2 单位矩阵。令 A 为 [1, −1]，B 为列向量 [2s, s]，输入为 [2, t]，缩放 α/r 取 1。",
    controls: [
      { name: "B 的倍数 s", min: -2, max: 2, step: 0.5, initial: 1 },
      { name: "输入的第二项 t", min: -2, max: 3, step: 0.5, initial: 1 },
    ],
    run(values) {
      const [scale, secondInput] = values;
      const bottleneck = 2 - secondInput;
      const correction = [2 * scale * bottleneck, scale * bottleneck];
      return [
        ["压缩后的 Ax", String(bottleneck)],
        ["低秩分支 B(Ax)", `(${correction.join(", ")})`],
        ["基础输出 W₀x", `(2, ${secondInput})`],
        ["合并后的输出", `(${2 + correction[0]}, ${secondInput + correction[1]})`],
      ];
    },
  },
  "lora-parameter-count": {
    title: "调秩，计算可训练参数量",
    description: "固定一个 4096×4096 投影，不计偏置。全矩阵更新训练整块权重，LoRA 只训练两个因子。",
    controls: [{ name: "适配秩 r", min: 1, max: 64, step: 1, initial: 8 }],
    run(values) {
      const [rank] = values;
      const full = 4096 ** 2;
      const lowRank = 2 * 4096 * rank;
      const format = new Intl.NumberFormat("en-US");
      return [
        ["全矩阵可训练参数量", format.format(full)],
        ["LoRA 可训练参数量", format.format(lowRank)],
        ["LoRA 占全矩阵的比例", (100 * lowRank / full).toFixed(3) + "%"],
      ];
    },
  },
  "rag-notice-evidence": {
    title: "给同一查询换一份证据",
    description: "固定询问『研讨会在哪里举行？』。档位 0 没有证据，1 提供旧公告，2 提供现行公告。阅读器只摘出提供的地点。",
    controls: [{ name: "证据档位", min: 0, max: 2, step: 1, initial: 2 }],
    run(values) {
      const [level] = values;
      const [source, evidence, answer] = [
        ["无来源", "没有检索到公告", "没有足够的证据"],
        ["S01 · 过期", "研讨会周四在二楼，具体时间待定。", "二楼"],
        ["S02 · 现行", "研讨会周四在三楼，具体时间待定。", "三楼"],
      ][level];
      return [["来源", source], ["提供给阅读器的公告", evidence], ["回答", answer]];
    },
  },
  "rag-document-mixture": {
    title: "先乘再加，还是先加再乘？",
    description: "固定两个目标词元。文档 A 给两个词元的条件概率为 0.9、0.1，文档 B 为 0.1、0.9。只改变检索权重。",
    controls: [{ name: "文档 A 的权重百分比", min: 0, max: 100, step: 10, initial: 50 }],
    run(values) {
      const [share] = values;
      const a = share / 100;
      const b = 1 - a;
      const sequence = a * 0.9 * 0.1 + b * 0.1 * 0.9;
      const token = (a * 0.9 + b * 0.1) * (a * 0.1 + b * 0.9);
      return [
        ["文档 B 的权重", `${100 - share}%`],
        ["RAG-Sequence 的序列概率", decimal(sequence)],
        ["RAG-Token 的序列概率", decimal(token)],
      ];
    },
  },
  "flashattention-rescale": {
    title: "新分块到来时，重标定旧的累计量",
    description: "两个分块的分数分别是 (0, ln 2) 和 (b ln 2, (b−1) ln 2)，四个 V 依次为 10、20、30、40。滑动 b，改变第二块的最大分数。",
    controls: [{ name: "第二块最大分数的系数 b", min: -1, max: 4, step: 1, initial: 2 }],
    run(values) {
      const [peak] = values;
      const maximum = Math.max(1, peak);
      const rescale = 2 ** (1 - maximum);
      const newWeights = [2 ** (peak - maximum), 2 ** (peak - 1 - maximum)];
      const denominator = rescale * 1.5 + newWeights[0] + newWeights[1];
      const numerator = rescale * 25 + newWeights[0] * 30 + newWeights[1] * 40;
      const dense = (10 + 40 + (2 ** peak) * 30 + (2 ** (peak - 1)) * 40) / (3 + (2 ** peak) + (2 ** (peak - 1)));
      return [
        ["合并后的最大分数（ln 2 的倍数）", String(maximum)],
        ["旧累计量乘上的系数", decimal(rescale)],
        ["新分母 ℓ", decimal(denominator)],
        ["在线分块的输出", decimal(numerator / denominator)],
        ["整行 softmax 的输出", decimal(dense)],
      ];
    },
  },
  "flashattention-materialization": {
    title: "计算完整矩阵与分块的元素数",
    description: "单头、无掩码，固定查询块高 16。在此读写模型中，标准前向把完整分数 S 和概率 P 分别写到显存并各读回一次。",
    controls: [
      { name: "序列长度 N", min: 128, max: 1024, step: 128, initial: 512 },
      { name: "键和值的块宽", min: 8, max: 64, step: 8, initial: 32 },
    ],
    run(values) {
      const [length, width] = values;
      const format = new Intl.NumberFormat("en-US");
      return [
        ["完整分数矩阵的元素数", format.format(length ** 2)],
        ["最大分块分数元素数", format.format(16 * width)],
        ["标准前向读写完整 S/P 的元素次数", format.format(4 * length ** 2)],
        ["融合分块读写完整 S/P 的元素次数", "0"],
      ];
    },
  },
  "r1-verify-answer": {
    title: "分别给正确答案和格式打分",
    description: "题目是 3x+5=41。判分器只核对最终整数和两行结构。档位 1–4 分别选择完整正确、格式合规但答错、只有正确整数、推导有误但答对的候选。",
    controls: [
      { name: "候选档位", min: 1, max: 4, step: 1, initial: 1 },
      { name: "格式奖励权重", min: 0, max: 1.5, step: 0.25, initial: 0.25 },
    ],
    run(values) {
      const [level, formatWeight] = values;
      const [reasoning, answer, accuracy, format] = [
        ["推导：移项得 3x=36，再除以 3。", "答案：12", 1, 1],
        ["推导：计算得到 x=13。", "答案：13", 0, 1],
        ["无", "12", 1, 0],
        ["推导：把 5 移到右边时仍做加法。", "答案：12", 1, 1],
      ][level - 1];
      return [
        ["推导行", reasoning],
        ["最后一行", answer],
        ["答案分", String(accuracy)],
        ["格式分", String(format)],
        ["总奖励", (accuracy + formatWeight * format).toFixed(2)],
      ];
    },
  },
  "gqa-head-sharing": {
    title: "哪个查询头读同一组 K/V？",
    description: "固定 8 个查询头并按连续编号等分。分组指数 0、1、2、3 分别表示 1、2、4、8 组。",
    controls: [
      { name: "分组指数", min: 0, max: 3, step: 1, initial: 1 },
      { name: "查询头编号", min: 0, max: 7, step: 1, initial: 5 },
    ],
    run(values) {
      const [exponent, query] = values;
      const groups = 2 ** exponent;
      const groupSize = 8 / groups;
      const group = Math.floor(query / groupSize);
      const members = Array.from({ length: groupSize }, (_, i) => group * groupSize + i);
      return [
        ["注意力结构", ["MQA", "GQA-2", "GQA-4", "MHA"][exponent]],
        ["KV 头数", String(groups)],
        ["读取的 KV 组编号", String(group)],
        ["同组查询头编号", members.join("、")],
      ];
    },
  },
  "gqa-cache-size": {
    title: "比较三种注意力的 KV 缓存载荷",
    description: "固定 32 层、32 个查询头、头维 128，每个 K 或 V 元素占 2 字节。所有序列使用相同的缓存长度。",
    controls: [
      { name: "每条序列的缓存词元数", min: 1024, max: 8192, step: 1024, initial: 4096 },
      { name: "序列数", min: 1, max: 8, step: 1, initial: 1 },
    ],
    run(values) {
      const [tokens, batch] = values;
      const perHeadMiB = 2 * batch * 32 * tokens * 128 * 2 / 2 ** 20;
      const format = new Intl.NumberFormat("en-US");
      return [
        ["MHA · 32 个 KV 头", format.format(32 * perHeadMiB) + " MiB"],
        ["GQA-8 · 8 个 KV 头", format.format(8 * perHeadMiB) + " MiB"],
        ["MQA · 1 个 KV 头", format.format(perHeadMiB) + " MiB"],
      ];
    },
  },
  "rope-position-shift": {
    title: "一起平移查询和键，观察点积",
    description: "固定 q=(1,0)、k=(0,1)。查询在 m，键在 m+Δ。每前进一步逆时针转 90°，原始点积为 0。",
    controls: [
      { name: "共同平移量 m", min: 0, max: 8, step: 1, initial: 0 },
      { name: "位置差 Δ", min: 0, max: 3, step: 1, initial: 1 },
    ],
    run(values) {
      const [queryPosition, offset] = values;
      const keyPosition = queryPosition + offset;
      // These angles are integer quarter turns. Round away trigonometric roundoff.
      const queryAngle = queryPosition * Math.PI / 2;
      const keyAngle = keyPosition * Math.PI / 2;
      const query = [Math.round(Math.cos(queryAngle)), Math.round(Math.sin(queryAngle))];
      const key = [-Math.round(Math.sin(keyAngle)), Math.round(Math.cos(keyAngle))];
      return [
        ["查询与键的位置 (m, n)", `(${queryPosition}, ${keyPosition})`],
        ["旋转后的查询", `(${query.join(", ")})`],
        ["旋转后的键", `(${key.join(", ")})`],
        ["旋转后的点积", String(query[0] * key[0] + query[1] * key[1])],
      ];
    },
  },
  "rope-frequency-pairs": {
    title: "比较快慢两对通道的相位",
    description: "固定四维 q=k=(1,0,1,0)。两对通道分别按 1 和 0.01 弧度每位置旋转，最后把分块点积相加。",
    controls: [{ name: "相对位置 n−m", min: -100, max: 100, step: 1, initial: 0 }],
    run(values) {
      const [offset] = values;
      const fast = Math.cos(offset);
      const slow = Math.cos(0.01 * offset);
      return [
        ["快通道相对角度（弧度）", String(offset)],
        ["慢通道相对角度（弧度）", (0.01 * offset).toFixed(2)],
        ["快通道点积", decimal(fast)],
        ["慢通道点积", decimal(slow)],
        ["合计点积", decimal(fast + slow)],
      ];
    },
  },
  "chinchilla-fixed-budget": {
    title: "固定训练算力，调整模型参数数",
    description: "预算固定为 6 × 10²⁰ FLOPs。按 6ND 近似求可处理的词元数，再用论文附录 D.2 的系数估算损失。",
    controls: [{ name: "模型参数数（十亿）", min: 0.25, max: 4, step: 0.25, initial: 1 }],
    run(values) {
      const [parameterBillions] = values;
      const parameters = parameterBillions * 1e9;
      const tokens = 6e20 / (6 * parameters);
      const loss = 1.69 + 406.4 / parameters ** 0.34 + 410.7 / tokens ** 0.28;
      return [
        ["训练词元数（十亿）", (tokens / 1e9).toFixed(3)],
        ["估算损失", decimal(loss)],
      ];
    },
  },
  "chinchilla-budget-growth": {
    title: "预算增加时，比较两种扩展估计",
    description: "相对于同一初始预算，比较表 2 方法一的平方根律与附录损失拟合。每组结果都把算力倍率分配给参数与词元。",
    controls: [{ name: "训练算力倍率", min: 1, max: 16, step: 1, initial: 4 }],
    run(values) {
      const [budgetRatio] = values;
      const balanced = Math.sqrt(budgetRatio);
      const parameters = budgetRatio ** (0.28 / (0.34 + 0.28));
      return [
        ["方法一 · 参数与词元分别增加到", balanced.toFixed(3) + " 倍"],
        ["损失拟合 · 参数增加到", parameters.toFixed(3) + " 倍"],
        ["损失拟合 · 词元增加到", (budgetRatio / parameters).toFixed(3) + " 倍"],
      ];
    },
  },
  "switch-top1-capacity": {
    title: "容量变化怎样影响 Top-1 路由？",
    description: "8 个词元对专家 0、1、2、3 的首选次数固定为 5、1、2、0。超出容量的词元绕过专家分支。",
    controls: [{ name: "容量系数", min: 1, max: 2.5, step: 0.5, initial: 1 }],
    run(values) {
      const [factor] = values;
      const tokenCount = switchDemand.reduce((sum, count) => sum + count, 0);
      const capacity = Math.floor(tokenCount / switchDemand.length * factor);
      const accepted = switchDemand.map((count) => Math.min(count, capacity));
      const totalAccepted = accepted.reduce((sum, count) => sum + count, 0);
      return [
        ["每位专家可接收的词元", String(capacity)],
        ["各专家实收", accepted.join("、")],
        ["绕过专家的词元", String(tokenCount - totalAccepted)],
        ["未用槽位", String(capacity * switchDemand.length - totalAccepted)],
      ];
    },
  },
  "switch-expert-parameters": {
    title: "专家变多时，一个词元用多少参数？",
    description: "每个专家有 512→2048→512 的两层前馈权重。统计专家权重，略去偏置、路由器和共享层。",
    controls: [{ name: "专家数的指数（2 的几次方）", min: 1, max: 4, step: 1, initial: 2 }],
    run(values) {
      const expertCount = 2 ** values[0];
      const weightsPerExpert = 2 * 512 * 2048;
      return [
        ["专家数", String(expertCount)],
        ["专家总参数", (expertCount * weightsPerExpert).toLocaleString("en-US")],
        ["每个接收词元激活的专家参数", weightsPerExpert.toLocaleString("en-US")],
        ["单词元激活比例", percent(1, expertCount)],
      ];
    },
  },
  "qlora-nf4-reconstruction": {
    title: "从一个 NF4 索引重建权重",
    description: "块内有一个固定权重 −2，缩放值为 2。拖动同块另一个权重，观察最近码点怎样改变。",
    controls: [{ name: "原权重", min: -2, max: 2, step: 0.1, initial: 0.3 }],
    run(values) {
      const [weight] = values;
      const normalized = weight / 2;
      const code = nf4Levels.reduce((nearest, level, index) =>
        Math.abs(normalized - level) < Math.abs(normalized - nf4Levels[nearest]) ? index : nearest, 0);
      const restored = 2 * nf4Levels[code];
      return [
        ["归一化权重", decimal(normalized)],
        ["NF4 索引（0 起）", String(code)],
        ["重建权重", decimal(restored)],
        ["绝对误差", decimal(Math.abs(weight - restored))],
      ];
    },
  },
  "qlora-storage-budget": {
    title: "量化元数据和 LoRA 因子各占多少？",
    description: "固定 4096 × 4096 权重矩阵。每 64 个权重共用一个缩放值，每 256 个缩放值再共用一个第二层缩放值。适配器以 BF16 存储。",
    controls: [{ name: "秩的指数（2 的几次方）", min: 2, max: 6, step: 1, initial: 4 }],
    run(values) {
      const rank = 2 ** values[0];
      const width = 4096;
      const parameters = width ** 2;
      const scaleCount = parameters / 64;
      const mib = (bytes) => (bytes / 2 ** 20).toFixed(3) + " MiB";
      return [
        ["适配器秩", String(rank)],
        ["冻结基座 · 4 位索引", mib(parameters / 2)],
        ["元数据 · FP32 缩放", mib(4 * scaleCount)],
        ["元数据 · 双重量化缩放", mib(scaleCount + 4 * scaleCount / 256)],
        ["BF16 适配器权重", mib(2 * width * rank * 2)],
      ];
    },
  },
  "pagedattention-cache-slots": {
    title: "一组请求需要预留多少槽位？",
    description: "长度固定为 3、7、10。连续预留给每条请求 12 格，分块方案按当前长度向上取整。",
    controls: [{ name: "每块能放的词元数", min: 1, max: 12, step: 1, initial: 4 }],
    run([blockSize]) {
      const used = pagedLengths.reduce((sum, length) => sum + length, 0);
      const blocks = pagedLengths.map((length) => Math.ceil(length / blockSize));
      const allocated = blockSize * blocks.reduce((sum, count) => sum + count, 0);
      return [
        ["各请求的物理块数", blocks.join("、")],
        ["分块已分配槽位", String(allocated)],
        ["分块尾部空余槽位", String(allocated - used)],
        ["连续预留空余槽位", String(36 - used)],
      ];
    },
  },
  "pagedattention-block-lookup": {
    title: "用块表查某个词元的位置",
    description: "长度为 10，每块 4 格，三块映射到物理块 0、3、5。词元位置与块号从 0 开始。",
    controls: [{ name: "词元在序列中的位置", min: 0, max: 9, step: 1, initial: 6 }],
    run([position]) {
      const logical = Math.floor(position / 4);
      const offset = position % 4;
      const physical = [0, 3, 5][logical];
      return [
        ["逻辑块号", String(logical)],
        ["块内偏移", String(offset)],
        ["物理块号", String(physical)],
        ["物理槽位编号", String(4 * physical + offset)],
      ];
    },
  },
  "speculative-correction": {
    title: "草稿被拒绝后，哪些词元可以补采样？",
    description: "草稿分布为 0.2、0.5、0.3。目标分布的 B 固定为 0.3，其余质量在 A 与 C 之间分配。",
    controls: [{ name: "目标分布中 A 的概率", min: 0.2, max: 0.7, step: 0.05, initial: 0.5 }],
    run([pA]) {
      const target = [pA, 0.3, 0.7 - pA];
      const retained = target.map((probability, index) => Math.min(probability, draftProbabilities[index]));
      const residual = target.map((probability, index) => probability - retained[index]);
      const rejected = residual.reduce((sum, probability) => sum + probability, 0);
      return [
        ["草稿的总接受率", percent(1 - rejected, 1)],
        ["修正分布 A、B、C", vectorText(residual.map((value) => value / rejected))],
        ["保留质量 A、B、C", vectorText(retained)],
        ["输出边际 A、B、C", vectorText(retained.map((value, index) => value + residual[index]))],
      ];
    },
  },
  "speculative-chunk-length": {
    title: "一轮起草多少词元合适？",
    description: "用固定接受率的近似模型，每起草一个词元的时间是目标模型一次验证的 4%。",
    controls: [
      { name: "草稿长度", min: 1, max: 12, step: 1, initial: 4 },
      { name: "单个草稿词元接受率（%）", min: 20, max: 95, step: 5, initial: 70 },
    ],
    run([length, acceptancePercent]) {
      const acceptance = acceptancePercent / 100;
      const tokens = (1 - acceptance ** (length + 1)) / (1 - acceptance);
      return [
        ["一轮期望生成词元数", decimal(tokens)],
        ["整轮相对时间", decimal(1 + 0.04 * length)],
        ["理想并行条件下的加速比", decimal(tokens / (1 + 0.04 * length)) + " 倍"],
      ];
    },
  },
  "dpr-dot-product": {
    title: "调一个问题向量的分量，首位会变吗？",
    description: "保持四份公告的预设向量固定。相关段落为 S02，W02 的第二个分量较大。",
    controls: [{ name: "问题向量的第二个分量", min: 0, max: 1.5, step: 0.1, initial: 0.4 }],
    run([second]) {
      const query = [1, second, 0.1];
      const scores = noticeVectors.map(([id, vector]) => [
        id, vector.reduce((sum, value, index) => sum + value * query[index], 0),
      ]);
      scores.sort(([, a], [, b]) => b - a);
      return [
        ["点积排名", scores.map(([id]) => id).join("、")],
        ["S02 得分", decimal(scores.find(([id]) => id === "S02")[1])],
        ["W02 得分", decimal(scores.find(([id]) => id === "W02")[1])],
        ["Hit@1", scores[0][0] === "S02" ? "1" : "0"],
      ];
    },
  },
  "dpr-hard-negative": {
    title: "难负例的分数抬高，损失怎么变？",
    description: "正例 S02 得分 1.01，两个固定负例得分 0.50、0.18，滑块控制第三个负例。",
    controls: [{ name: "难负例得分", min: 0, max: 2, step: 0.05, initial: 0.7 }],
    run([score]) {
      const denominator = 1 + [score, 0.50, 0.18].reduce((sum, negative) => sum + Math.exp(negative - 1.01), 0);
      return [
        ["正例 softmax 概率", decimal(1 / denominator)],
        ["正例负对数似然", decimal(Math.log(denominator))],
      ];
    },
  },
  "beir-cutoffs": {
    title: "同一份排名，截断位置会改变结论吗？",
    description: "公告关键词排名的相关等级为 1、2、0、0，向量排名为 2、0、1、0。",
    controls: [{ name: "取前 k 项", min: 1, max: 4, step: 1, initial: 2 }],
    run([cutoff]) {
      const [lexicalRecall, lexicalNdcg] = rankingMetrics([1, 2, 0, 0], cutoff);
      const [denseRecall, denseNdcg] = rankingMetrics([2, 0, 1, 0], cutoff);
      return [
        ["关键词 Recall@k", decimal(lexicalRecall)],
        ["向量 Recall@k", decimal(denseRecall)],
        ["关键词 nDCG@k", decimal(lexicalNdcg)],
        ["向量 nDCG@k", decimal(denseNdcg)],
      ];
    },
  },
  "beir-swap-grades": {
    title: "相关文档都找到了，排序还重要吗？",
    description: "学术摘要共有两份相关文档，等级为 2 和 1。取前两项，只改变两份文档的先后。",
    controls: [{ name: "首位文档的相关等级", min: 1, max: 2, step: 1, initial: 1 }],
    run([first]) {
      const grades = [first, 3 - first, 0, 0];
      const [recall, ndcg] = rankingMetrics(grades, 2);
      return [
        ["前两位等级", grades.slice(0, 2).join("、")],
        ["Recall@2", decimal(recall)],
        ["nDCG@2", decimal(ndcg)],
      ];
    },
  },
  "lost-evidence-position": {
    title: "只移动证据，阅读器会引用哪一段？",
    description: "把同一份现行公告 S02 放进 5 段材料。教学阅读器只检查开头和末尾各一段。",
    controls: [{ name: "证据所在段号", min: 1, max: 5, step: 1, initial: 3 }],
    run([position]) {
      const seen = visibleAtEdge(position, 1);
      return [
        ["检索候选中包含 S02", "是"],
        ["首尾读取的答案", seen ? "三楼" : "证据不足"],
        ["首尾读取的引用", seen ? "第 " + position + " 段" : "无"],
        ["全文读取的引用", "第 " + position + " 段"],
      ];
    },
  },
  "lost-reading-window": {
    title: "查看范围扩大后，证据覆盖怎样变化？",
    description: "保持每份材料为 5 段，分别把证据放在第 1、3、5 段。首尾阅读范围重叠时只计一次。",
    controls: [{ name: "首尾各检查的段数", min: 0, max: 3, step: 1, initial: 1 }],
    run([width]) {
      const found = positionTrials.filter((position) => visibleAtEdge(position, width));
      return [
        ["每次检查的不同段数", String(Math.min(5, 2 * width))],
        ["能读取的证据位置", found.length ? found.join("、") : "无"],
        ["三次试验的答案准确率", percent(found.length, positionTrials.length)],
      ];
    },
  },
  "react-notice-trace": {
    title: "一次搜索之后，是否还有预算查更正？",
    description: "搜索研讨会先返回过期的 S01。这条记录指向现行公告 S02，查询 S02 要再调用一次工具。",
    controls: [{ name: "单题工具调用预算", min: 0, max: 2, step: 1, initial: 1 }],
    run([budget]) {
      return [
        ["观察到的记录", ["无", "S01", "S01 → S02"][budget]],
        ["实际调用次数", String(budget)],
        ["答案", budget === 2 ? "三楼" : "证据不足"],
        ["答案引证", budget === 2 ? "S02" : "无"],
      ];
    },
  },
  "react-call-budget": {
    title: "三道问题各要多少次调用？",
    description: "研讨会和工作坊各需 2 次读取，答疑会只需 1 次。每题使用相同的预算上限。",
    controls: [{ name: "每题最多调用次数", min: 0, max: 3, step: 1, initial: 2 }],
    run([budget]) {
      const required = [2, 2, 1];
      const correct = required.filter((count) => count <= budget).length;
      const used = required.reduce((sum, count) => sum + Math.min(count, budget), 0);
      return [
        ["答案正确", correct + "/3"],
        ["证据不足", String(3 - correct)],
        ["工具调用总数", String(used)],
        ["每题平均调用", (used / 3).toFixed(2)],
      ];
    },
  },
  "self-consistency-prefix-vote": {
    title: "前几份答案会把票投给谁？",
    description: "对 3x−2=10 固定五份答题样本 4、4、5、5、5。同票时取最先出现的答案。",
    controls: [{ name: "参与投票的样本数", min: 1, max: 5, step: 1, initial: 3 }],
    run([count]) {
      const samples = votingCases[1].samples.slice(0, count);
      const [winner, votes] = countVotes(samples);
      return [
        ["已观察答案", samples.join("、")],
        ["票数最高的答案", String(winner)],
        ["获选票数", votes + "/" + count],
        ["与标准答案 4 一致", winner === 4 ? "是" : "否"],
      ];
    },
  },
  "self-consistency-math-accuracy": {
    title: "多取样能保证整组准确率提高吗？",
    description: "四道方程共享同一个采样数量。每题使用固定顺序的样本前缀，并与标准答案比较。",
    controls: [{ name: "每题参与投票的样本数", min: 1, max: 5, step: 1, initial: 3 }],
    run([count]) {
      const picks = votingCases.map(({ samples }) => countVotes(samples.slice(0, count))[0]);
      const correct = votingCases.filter(({ answer }, i) => picks[i] === answer).length;
      return [
        ["四题的获选答案", picks.join("、")],
        ["投票正确", correct + "/4"],
        ["只取首个样本时正确", "2/4"],
        ["使用样本总数", String(4 * count)],
      ];
    },
  },
  "process-first-error": {
    title: "终答相同，哪条解法先走错？",
    description: "原题为 2x+4=10。每一步要保留上一步的解集，终答则与原题解比较。",
    controls: [{ name: "候选解法编号", min: 1, max: 3, step: 1, initial: 2 }],
    run([candidate]) {
      const { steps, answer, labels } = stepCases[candidate - 1];
      const firstError = labels.indexOf("错误") + 1;
      return [
        ["候选步骤", steps],
        ["逐步标签", labels.join("、")],
        ["首次错误位置", firstError ? "第 " + firstError + " 步" : "无"],
        ["终答是否正确", answer === 3 ? "是" : "否"],
      ];
    },
  },
  "process-score-product": {
    title: "单步打分怎样影响整条解法？",
    description: "两条解法的终答都是 3。甲两步概率为 0.98、0.96。乙固定第二步为 0.96，调整第一步的估计。",
    controls: [{ name: "乙第一步的合格概率", min: 0, max: 1, step: 0.01, initial: 0.3 }],
    run([probability]) {
      const scoreA = 0.98 * 0.96;
      const scoreB = probability * 0.96;
      const choice = probability === 0.98 ? "并列" : probability < 0.98 ? "甲" : "乙";
      return [
        ["甲的过程分", decimal(scoreA)],
        ["乙的过程分", decimal(scoreB)],
        ["过程分首位", choice],
        ["终答评分", "甲和乙各 1 分"],
      ];
    },
  },
  "test-time-allocation": {
    title: "用同样的预算给难题多采样",
    description: "有两道易题、两道难题和 8 个样本配额。每个候选计 20 教学词元，按固定验证分择优。",
    controls: [{ name: "每道难题分配的候选数", min: 1, max: 3, step: 1, initial: 2 }],
    run([hardCount]) {
      const easyCount = 4 - hardCount;
      const chosen = budgetCases.map(({ candidates }, i) =>
        candidates.slice(0, i < 2 ? easyCount : hardCount).sort(([, a], [, b]) => b - a)[0][0]);
      const correct = budgetCases.filter(({ answer }, i) => chosen[i] === answer).length;
      return [
        ["每道易题的候选数", String(easyCount)],
        ["四题的获选答案", chosen.join("、")],
        ["准确率", correct + "/4"],
        ["总生成预算", "160 教学词元"],
      ];
    },
  },
  "test-time-verifier-error": {
    title: "预算固定时，验证器能选错吗？",
    description: "难题 1 有三份候选。正确答案 5 的分数为 0.88，错误答案 4 的分数为 0.55。同分保留先出现的候选。",
    controls: [{ name: "错误答案 6 的验证分", min: 0.4, max: 1, step: 0.01, initial: 0.61 }],
    run([score]) {
      const selected = score >= 0.88 ? 6 : 5;
      return [
        ["获选答案", String(selected)],
        ["最高验证分", decimal(Math.max(0.88, score))],
        ["答案正确", selected === 5 ? "是" : "否"],
        ["生成预算", "60 教学词元"],
      ];
    },
  },
  "helm-scenario-metrics": {
    title: "同一配置在两个场景的指标怎样？",
    description: "每个场景含两个原题及其同义扰动。短答和带检查的输出都提前固定。",
    controls: [{ name: "输出配置编号（1 短答，2 带检查）", min: 1, max: 2, step: 1, initial: 1 }],
    run([index]) {
      const { original, perturbed, paired, cost } = helmRuns[index - 1];
      return [
        ["公告 原题／扰动／成对全对", original[0] + "/2 · " + perturbed[0] + "/2 · " + paired[0] + "/2"],
        ["数学 原题／扰动／成对全对", original[1] + "/2 · " + perturbed[1] + "/2 · " + paired[1] + "/2"],
        ["每次输出的成本", cost + " 教学单位"],
      ];
    },
  },
  "helm-scenario-weights": {
    title: "改变场景权重，成对准确率会怎样？",
    description: "短答在公告、数学的成对准确率分别为 0% 和 100%，带检查分别为 50% 和 50%。",
    controls: [{ name: "公告场景权重（%）", min: 0, max: 100, step: 5, initial: 50 }],
    run([noticeWeight]) {
      const weight = noticeWeight / 100;
      return helmRuns.map(({ name, paired }) => [
        name + "的加权成对准确率",
        percent(weight * paired[0] + (1 - weight) * paired[1], 2),
      ]);
    },
  },
  "r1-group-advantages": {
    title: "同一个奖励在组内相对有多好？",
    description: "对同一道题固定采样 4 份候选。答对得 1 分，答错得 0 分。用总体标准差计算组内优势，同分组在教学示例中记为 0。",
    controls: [{ name: "组内答对的份数", min: 0, max: 4, step: 1, initial: 1 }],
    run(values) {
      const [correct] = values;
      const average = correct / 4;
      const spread = Math.sqrt(average * (1 - average));
      return [
        ["奖励均值", decimal(average)],
        ["奖励总体标准差", decimal(spread)],
        ["答对候选的优势", correct ? decimal(spread ? (1 - average) / spread : 0) : "无此类样本"],
        ["答错候选的优势", correct < 4 ? decimal(spread ? -average / spread : 0) : "无此类样本"],
      ];
    },
  },
};

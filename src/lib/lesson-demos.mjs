const percent = (part, total) => total ? (100 * part / total).toFixed(1) + "%" : "未定义";
const decimal = (number) => number.toFixed(4);

const attentionVectors = [[1, 0], [0, 1], [1, 1]];
const attentionScores = (position) => {
  const [x, y] = attentionVectors[position - 1];
  return attentionVectors.map(([a, b]) => (x * a + y * b) / Math.sqrt(2));
};
const attentionWeights = (scores, visible = scores.length) => {
  const exponentials = scores.map((score, index) => index < visible ? Math.exp(score) : 0);
  const total = exponentials.reduce((sum, weight) => sum + weight, 0);
  return exponentials.map((weight) => weight / total);
};
const attentionOutput = ([first, second, third], lastValue) => 10 * first + 20 * second + lastValue * third;
const vectorText = (values) => values.map(decimal).join("，");

const scoredCases = [
  { score: 95, positive: true }, { score: 86, positive: false },
  { score: 74, positive: true }, { score: 61, positive: false },
  { score: 54, positive: true }, { score: 38, positive: false },
  { score: 28, positive: false }, { score: 12, positive: false },
];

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
};

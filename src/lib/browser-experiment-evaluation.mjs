import { lessonDemos } from "./lesson-demos.mjs";

const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
const notices = [
  { id: "S01", event: "研讨会", location: "二楼", successor: "S02" },
  { id: "S02", event: "研讨会", location: "三楼" },
  { id: "W01", event: "工作坊", location: "东区 201", successor: "W02" },
  { id: "W02", event: "工作坊", location: "西区 105" },
  { id: "P01", event: "答疑会", location: "线上" },
  { id: "T01", event: "培训课", location: "报告厅" },
];
const current = notices.filter(({ successor }) => !successor);

function rewardCandidates(answer, variants, weight) {
  const compliant = (value) => "推导：根据题目计算。\n答案：" + value;
  const completions = {
    correct: compliant(answer),
    wrong: compliant(answer + 1),
    low: compliant(answer - 1),
    bare: String(answer),
    answer: "答案：" + answer,
    bareWrong: String(answer + 1),
    wrongProof: "推导：错误地保留加号。\n答案：" + answer,
  };
  return variants.map((variant) => {
    const text = completions[variant];
    const last = text.split("\n").at(-1);
    const match = /^(?:答案：)?(-?[0-9]+)$/.exec(last);
    const accuracy = Number(match !== null && Number(match[1]) === answer);
    const format = Number(/^推导：[^\n]+\n答案：-?[0-9]+$/.test(text));
    return { accuracy, format, reward: accuracy + weight * format };
  });
}

export const evaluationExperiments = {
  "rag-evidence-check": {
    description: "按事件检索四道地点问答，阅读器只读首条。索引档位 0、1、2 分别表示全量、现行、空索引。",
    controls: [
      { label: "检索条数 k", initial: 1, min: 1, max: 6, step: 1 },
      { label: "索引档位", initial: 0, min: 0, max: 2, step: 1 },
    ],
    run(values) {
      const [k, index] = values;
      const archive = [notices, current, []][index];
      let hits = 0;
      let right = 0;
      let noAnswer = 0;
      const evidence = current.map((expected) => {
        const matches = archive.filter((item) => item.event === expected.event).slice(0, k);
        const first = matches[0];
        hits += Number(matches.some(({ id }) => id === expected.id));
        right += Number(first?.location === expected.location);
        noAnswer += Number(!first);
        return [expected.event, (matches.map(({ id }) => id).join("、") || "无证据") + " → " + (first?.location ?? "弃答")];
      });
      return [
        ["命中现行公告", hits + "/4"],
        ["答案完全匹配", right + "/4"],
        ["弃答", noAnswer + "/4"],
        ...evidence,
      ];
    },
  },
  "r1-verifiable-rewards": {
    description: "沿用四道合成方程的答对与格式打分规则，比较格式奖励对组内优势和最高奖励候选的影响。",
    controls: [{ label: "格式奖励权重", initial: 0.25, min: 0, max: 1.5, step: 0.25 }],
    run(values) {
      const [weight] = values;
      const grouped = [
        [12, ["correct", "wrong", "bare", "wrongProof"]],
        [9, ["wrong", "bare", "bareWrong", "low"]],
        [6, ["wrong", "bare", "answer", "bareWrong"]],
        [5, ["correct", "wrong", "bare", "bareWrong"]],
      ].map(([answer, variants]) => rewardCandidates(answer, variants, weight));
      const accuracy = mean(grouped.map((group) => {
        const best = Math.max(...group.map(({ reward }) => reward));
        return mean(group.filter(({ reward }) => reward === best).map((row) => row.accuracy));
      }));
      const demo = grouped[0];
      const center = mean(demo.map(({ reward }) => reward));
      const spread = Math.sqrt(mean(demo.map(({ reward }) => (reward - center) ** 2)));
      const names = ["正确且合规", "错误但合规", "正确的裸答案", "推导有误但答对"];
      return [
        ["最高奖励候选的答案正确率（四题平均）", (100 * accuracy).toFixed(2) + "%"],
        ...demo.map(({ reward, accuracy, format }, i) => [
          names[i] + "（答案分 / 格式分 / 奖励 / 优势）",
          [accuracy, format, reward.toFixed(2), (spread ? (reward - center) / spread : 0).toFixed(4)].join(" / "),
        ]),
      ];
    },
  },
  "dpr-notice-ranking": {
    description: "对四个固定的教学段落向量重新计算点积排序，改变问题向量的第二项并观察是否仍命中 S02。",
    controls: [{ label: "问题向量的第二项", initial: 0.4, min: 0, max: 1.5, step: 0.1 }],
    run(values) {
      return lessonDemos["dpr-dot-product"].run(values);
    },
  },
  "lost-in-middle-notices": {
    description: "把现行公告 S02 依次放在第 1、3、5 段，用首尾窗口和全文各读一遍。",
    controls: [{ label: "首尾各读取的段数", initial: 1, min: 0, max: 3, step: 1 }],
    run(values) {
      const [width] = values;
      const positions = [1, 3, 5];
      const evidence = current[0];
      const distractors = [current[1], current[2], current[3], { id: "R01", event: "读书会", location: "图书馆" }];
      const read = (entries) => entries.find((item) => item.event === evidence.event);
      const results = positions.map((position) => {
        const context = [...distractors];
        context.splice(position - 1, 0, evidence);
        const edge = context.filter((_, index) => index < width || index >= context.length - width);
        return { position, edge: read(edge), full: read(context) };
      });
      return [
        ["首尾读取正确", results.filter(({ edge }) => edge).length + "/3"],
        ["全文读取正确", results.filter(({ full }) => full).length + "/3"],
        ...results.map(({ position, edge }) => [
          "证据在第 " + position + " 段", edge ? edge.location + " · 引用 " + position : "证据不足",
        ]),
      ];
    },
  },
  "react-notice-tool-loop": {
    description: "在离线公告库依次执行检索、查询更正公告。预算耗尽且存在待核对更正时弃答。",
    controls: [{ label: "每题工具调用预算", initial: 2, min: 0, max: 3, step: 1 }],
    run(values) {
      const [budget] = values;
      let correct = 0;
      let abstained = 0;
      let calls = 0;
      const answers = current.slice(0, 3).map(({ event, location }) => {
        let record = budget > 0 ? notices.find((item) => item.event === event) : undefined;
        const trace = record ? [record.id] : [];
        while (record?.successor) {
          if (trace.length >= budget) {
            record = undefined;
            break;
          }
          const id = record.successor;
          record = notices.find((item) => item.id === id);
          trace.push(id);
        }
        correct += Number(record?.location === location);
        abstained += Number(!record);
        calls += trace.length;
        return [event, (trace.join(" → ") || "未调用") + " ｜ " + (record?.location ?? "证据不足")];
      });
      return [
        ["答案正确", correct + "/3"], ["弃答数", String(abstained)], ["工具调用总数", String(calls)], ...answers,
      ];
    },
  },
  "self-consistency-voting": {
    description: "对四道方程的固定答题样本投票，取每题前 k 份。同票时采用最先出现的答案。",
    controls: [{ label: "每题参与投票的样本数", initial: 3, min: 1, max: 5, step: 1 }],
    run(values) {
      return lessonDemos["self-consistency-math-accuracy"].run(values);
    },
  },
  "process-supervision-step-audit": {
    description: "逐步核对三条解法是否保持上一步的解集，并重新计算终答分与过程分。选取一条解法展开。",
    controls: [{ label: "候选解法编号", initial: 2, min: 1, max: 3, step: 1 }],
    run(values) {
      const [candidate] = values;
      const original = [2, 4, 10];
      const cases = [
        { name: "全程正确", steps: [[2, 0, 6], [1, 0, 3]], probabilities: [.98, .96] },
        { name: "错误抵消", steps: [[2, 0, 5], [1, 0, 3]], probabilities: [.30, .20] },
        { name: "末步出错", steps: [[2, 0, 6], [1, 0, 4]], probabilities: [.95, .30] },
      ];
      const sameSolution = ([a, b, c], [d, e, f]) => (c - b) * d === (f - e) * a;
      const evaluated = cases.map(({ name, steps, probabilities }) => {
        const valid = steps.map((step, index) => sameSolution(index ? steps[index - 1] : original, step));
        return {
          name, valid, outcome: sameSolution(original, steps.at(-1)),
          score: probabilities.reduce((product, p) => product * p, 1),
        };
      });
      const selected = evaluated[candidate - 1];
      const first = selected.valid.indexOf(false) + 1;
      return [
        ["候选解法", selected.name],
        ["逐步检查", selected.valid.map((ok) => ok ? "正确" : "错误").join("、")],
        ["首次错误", first ? "第 " + first + " 步" : "无"],
        ["结果得分", String(Number(selected.outcome))],
        ["过程分", selected.score.toFixed(4)],
        ["过程分最高的候选", [...evaluated].sort((a, b) => b.score - a.score)[0].name],
      ];
    },
  },
  "test-time-budget": {
    description: "把固定的 8 个候选配额分给两道易题和两道难题，按验证分重新选答案并核对总预算。",
    controls: [{ label: "每道难题的候选数", initial: 2, min: 1, max: 3, step: 1 }],
    run(values) {
      return lessonDemos["test-time-allocation"].run(values);
    },
  },
  "helm-scenario-audit": {
    description: "对公告和数学的固定输出计算原题准确率、扰动准确率、成对全对和平均成本。1 为短答，2 为带检查。",
    controls: [{ label: "输出配置", initial: 1, min: 1, max: 2, step: 1 }],
    run(values) {
      const [configuration] = values;
      const expected = ["三楼", "线上", "3", "4"];
      const outputs = [
        [["三楼", "二楼"], ["线下", "线上"], ["3", "3"], ["4", "4"]],
        [
          ["查现行公告 核对ID 三楼", "找会场 核对ID 三楼"],
          ["查现行公告 读形式 线上", "查报名页 误读地址 一楼"],
          ["移项 除以2 3", "提取等式 除以2 3"],
          ["移项 除以3 4", "误读差值 除以3 2"],
        ],
      ][configuration - 1];
      const rows = outputs.map((pair, index) => {
        const [base, variant] = pair.map((output) => output.split(" "));
        const original = base.at(-1) === expected[index];
        const perturbed = variant.at(-1) === expected[index];
        return [Number(original), Number(perturbed), Number(original && perturbed), (base.length + variant.length) / 2];
      });
      return [["公告", rows.slice(0, 2)], ["数学", rows.slice(2)], ["合计", rows]].map(([label, group]) => {
        const counts = [0, 1, 2].map((index) => mean(group.map((row) => row[index])) * group.length);
        const cost = mean(group.map((row) => row[3]));
        return [
          label + "（原题 / 扰动 / 成对 / 平均成本）",
          counts.map((count) => count + "/" + group.length).concat(cost.toFixed(1)).join(" · "),
        ];
      });
    },
  },
};

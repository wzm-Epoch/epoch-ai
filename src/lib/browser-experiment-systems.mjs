import { lessonDemos, nf4Levels } from "./lesson-demos.mjs";

const sum = (values) => values.reduce((total, value) => total + value, 0);
const dot = (left, right) => sum(left.map((value, i) => value * right[i]));
const fixed = (values, digits) => values.map((value) => value.toFixed(digits)).join("、");

export const systemExperiments = {
  "roformer-rotary-position": {
    description: "计算旋转查询与键后的点积，比较相同位置差下共同平移前后的结果。",
    controls: [
      { label: "共同平移量", initial: 2, min: 0, max: 1024, step: 1 },
      { label: "位置差 n−m", initial: 1, min: -8, max: 8, step: 1 },
    ],
    run(values) {
      const [shift, offset] = values;
      const base = lessonDemos["rope-position-shift"].run([0, offset]);
      const shifted = lessonDemos["rope-position-shift"].run([shift, offset]);
      return [["平移前点积", base[3][1]], ["平移后点积", shifted[3][1]], ...shifted.slice(0, 3)];
    },
  },
  "switch-top1-routing": {
    description: "按 Python 的 8 个词元与 4 位专家计算接收、溢出、辅助损失和前 3 个词元的残差输出。",
    controls: [{ label: "容量系数", initial: 1, min: 1, max: 2.5, step: 0.5 }],
    run(values) {
      const [factor] = values;
      const probabilities = [
        [.70, .10, .10, .10], [.50, .20, .20, .10], [.55, .10, .25, .10], [.45, .15, .30, .10],
        [.40, .25, .20, .15], [.20, .55, .15, .10], [.15, .10, .60, .15], [.10, .25, .50, .15],
      ];
      const experts = [0, 1, 2, 3];
      const choices = probabilities.map((row) => row.indexOf(Math.max(...row)));
      const count = choices.length;
      const capacity = Math.floor(count / experts.length * factor);
      const demand = experts.map((id) => choices.filter((choice) => choice === id).length);
      const mean = experts.map((id) => sum(probabilities.map((row) => row[id])) / count);
      const received = [0, 0, 0, 0];
      const outputs = choices.map((id, index) => {
        const token = index + 1;
        if (received[id] === capacity) return token;
        received[id]++;
        return token * (1 + probabilities[index][id] * (id + 2));
      });
      return [
        ["每位专家容量", String(capacity)],
        ["各专家实收", received.join("、")],
        ["溢出词元", String(count - sum(received))],
        ["辅助损失", (0.01 * experts.length * dot(demand, mean) / count).toFixed(8)],
        ["前三个词元的残差输出", fixed(outputs.slice(0, 3), 4)],
      ];
    },
  },
  "pagedattention-block-cache": {
    description: "为 3、7、10 个词元的请求分配物理块，释放 B 后再接收长度为 8 的 D。",
    controls: [{ label: "每块词元数", initial: 4, min: 3, max: 12, step: 1 }],
    run(values) {
      const [size] = values;
      const free = [4, 1, 6, 0, 3, 5, 2, 7];
      const allocate = (length) => free.splice(0, Math.ceil(length / size));
      const [a, b, c] = [3, 7, 10].map(allocate);
      const allocated = size * (a.length + b.length + c.length);
      free.unshift(...b);
      const d = allocate(8);
      return [
        ["有效词元", "20"],
        ["连续预留 / 空余槽位", "36 / 16"],
        ["分块已分配 / 块尾空余槽位", allocated + " / " + (allocated - 20)],
        ["初始物理块表", [a, b, c].map((blocks, i) => "ABC"[i] + " [" + blocks.join("、") + "]").join(" ｜ ")],
        ["释放 B 后 D 的物理块", d.join("、")],
      ];
    },
  },
  "qlora-nf4-adapters": {
    description: "量化并打包两块权重，重建后冻结基座。改变学习率，观察两步秩 1 适配器更新。",
    controls: [
      { label: "适配器学习率", initial: 0.2, min: 0.05, max: 0.3, step: 0.05 },
    ],
    run(values) {
      const [rate] = values;
      const weights = [[-2, -.9, .3, 1.6], [1.2, -.33, .12, .4]];
      const packed = weights.map((block) => {
        const scale = Math.max(...block.map(Math.abs));
        const codes = block.map((value) => {
          const normalized = scale ? value / scale : 0;
          return nf4Levels.reduce((best, level, i) =>
            Math.abs(level - normalized) < Math.abs(nf4Levels[best] - normalized) ? i : best, 0);
        });
        const bytes = new Uint8Array([codes[0] << 4 | codes[1], codes[2] << 4 | codes[3]]);
        return { scale, bytes };
      });
      const rebuilt = packed.map(({ scale, bytes }) => [...bytes].flatMap((byte) =>
        [scale * nf4Levels[byte >> 4], scale * nf4Levels[byte & 15]]));
      const input = [1, -1, 2, 1];
      const base = rebuilt.map((row) => dot(row, input));
      const target = [base[0] + 1, base[1] - .5];
      let down = [1, 0, .5, -.5];
      let up = [0, 0];
      const losses = [];
      for (let step = 0; step < 3; step++) {
        const hidden = dot(down, input);
        const error = base.map((value, i) => value + up[i] * hidden - target[i]);
        losses.push(dot(error, error) / error.length);
        const gradient = dot(error, up);
        down = down.map((weight, i) => weight - rate * gradient * input[i]);
        up = up.map((weight, i) => weight - rate * error[i] * hidden);
      }
      const mse = sum(rebuilt.flatMap((row, i) => row.map((value, j) => (value - weights[i][j]) ** 2))) / 8;
      return [
        ["NF4 载荷", sum(packed.map(({ bytes }) => bytes.byteLength)) + " 字节"],
        ["重建 MSE", mse.toFixed(6)],
        ["适配器 MSE（初始、一步、两步）", fixed(losses, 8)],
      ];
    },
  },
  "speculative-sampling": {
    description: "固定草稿分布为 0.2、0.5、0.3，目标 B 为 0.3。计算理论分布，并用网页固定种子重复采样。",
    controls: [{ label: "目标 A 概率", initial: 0.5, min: 0.2, max: 0.7, step: 0.05 }],
    run(values) {
      const [a] = values;
      const draft = [.2, .5, .3];
      const target = [a, .3, .7 - a];
      const accepted = target.map((value, i) => Math.min(value, draft[i]));
      const residual = target.map((value, i) => value - accepted[i]);
      const rejection = sum(residual);
      const correction = residual.map((value) => value / rejection);
      const keep = accepted.map((value, i) => value / draft[i]);
      let seed = 2026;
      const random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 2 ** 32;
      };
      function draw([first, second]) {
        const sample = random();
        return sample < first ? 0 : sample < first + second ? 1 : 2;
      }
      const trials = 50_000;
      const counts = [0, 0, 0];
      for (let i = 0; i < trials; i++) {
        const proposal = draw(draft);
        const token = random() < keep[proposal] ? proposal : draw(correction);
        counts[token]++;
      }
      const observed = counts.map((count) => count / trials);
      return [
        ["各词元接受概率", fixed(keep, 4)],
        ["总接受率", (100 * (1 - rejection)).toFixed(2) + "%"],
        ["拒绝后的修正分布", fixed(correction, 4)],
        ["输出边际分布", fixed(accepted.map((value, i) => value + residual[i]), 4)],
        ["50,000 次采样的输出频率", fixed(observed, 4)],
        ["采样频率与目标的最大绝对偏差", Math.max(...observed.map((p, i) => Math.abs(p - target[i]))).toFixed(4)],
      ];
    },
  },
  "flashattention-online-softmax": {
    description: "用确定的小矩阵运行稠密注意力和分块在线 softmax，比较分数块大小与输出误差。",
    controls: [
      { label: "序列长度", initial: 17, min: 1, max: 129, step: 1 },
      { label: "KV 块宽", initial: 7, min: 1, max: 32, step: 1 },
      { label: "因果掩码（0 关闭，1 启用）", initial: 0, min: 0, max: 1, step: 1 },
      { label: "Q/K 放大倍数", initial: 1, min: 1, max: 30, step: 1 },
    ],
    run(values) {
      const [length, tile, causal, scale] = values;
      const width = 8;
      const matrix = (rank, transform) => Array.from({ length }, (_, row) =>
        Array.from({ length: width }, (_, column) => transform((row + 1) * (column + rank))));
      const query = matrix(1, (x) => scale * Math.sin(x));
      const key = matrix(2, (x) => scale * Math.cos(x));
      const value = matrix(3, (x) => Math.sin(x));
      const score = (row, column) => causal && column > row ? -Infinity : dot(query[row], key[column]) / Math.sqrt(width);
      const denseScores = query.map((_, row) => key.map((_, column) => score(row, column)));
      const denseOutput = denseScores.map((scores) => {
        const max = Math.max(...scores);
        const weights = scores.map((weight) => Math.exp(weight - max));
        const total = sum(weights);
        return Array.from({ length: width }, (_, column) => sum(weights.map((weight, i) => weight * value[i][column])) / total);
      });
      let peak = 0;
      let error = 0;
      for (let start = 0; start < length; start += 16) {
        const stop = Math.min(start + 16, length);
        const visible = causal ? stop : length;
        const states = Array.from({ length: stop - start }, () => ({ max: -Infinity, total: 0, numerator: Array(width).fill(0) }));
        for (let left = 0; left < visible; left += tile) {
          const columns = Math.min(tile, visible - left);
          const scoresBlock = states.map((_, row) => Array.from({ length: columns }, (_, column) => score(start + row, left + column)));
          peak = Math.max(peak, scoresBlock.length * columns);
          scoresBlock.forEach((scores, row) => {
            const state = states[row];
            const nextMax = Math.max(state.max, ...scores);
            const carry = Math.exp(state.max - nextMax);
            const blockWeights = scores.map((weight) => Math.exp(weight - nextMax));
            state.total = carry * state.total + sum(blockWeights);
            state.numerator = state.numerator.map((previous, column) =>
              carry * previous + sum(blockWeights.map((weight, i) => weight * value[left + i][column])));
            state.max = nextMax;
          });
        }
        states.forEach(({ numerator, total }, row) => {
          const difference = numerator.map((element, column) => Math.abs(element / total - denseOutput[start + row][column]));
          error = Math.max(error, ...difference);
        });
      }
      return [
        ["稠密分数元素数", String(length ** 2)],
        ["分块计算的最大分数块", String(peak)],
        ["两种输出的最大绝对误差（10 位小数）", error.toFixed(10)],
        ["误差小于 10⁻¹⁰", error < 1e-10 ? "通过" : "未通过"],
      ];
    },
  },
};

const samples = [
  { inputs: [0, 0], target: 0 },
  { inputs: [0, 1], target: 1 },
  { inputs: [1, 0], target: 1 },
  { inputs: [1, 1], target: 0 },
];

// NumPy seed 42 and randn(...) * 0.5, in the same order as experiments/xor/run.py.
const inputWeights = [
  [0.24835707650561634, -0.06913215058559233, 0.32384426905034625, 0.7615149282040127],
  [-0.11707668736166799, -0.11706847847459027, 0.7896064077536957, 0.3837173645764544],
];
const outputWeights = [
  -0.23473719296747605, 0.27128002179298233, -0.23170884640623113, -0.23286487678512843,
];

const sigmoid = (value) => 1 / (1 + Math.exp(-value));
const formatError = "训练过程中出现了非有限数值，请降低学习率后再试。";

function predict(model, [first, second]) {
  const hidden = model.hiddenBias.map((bias, index) => sigmoid(
    first * model.inputWeights[0][index] + second * model.inputWeights[1][index] + bias,
  ));
  const output = hidden.reduce((sum, value, index) => sum + value * model.outputWeights[index], 0);
  return { hidden, probability: sigmoid(output + model.outputBias) };
}

function trainRound(model, stepSize, gradient) {
  gradient.inputWeights[0].fill(0);
  gradient.inputWeights[1].fill(0);
  gradient.hiddenBias.fill(0);
  gradient.outputWeights.fill(0);
  let outputBiasGradient = 0;
  let squaredError = 0;

  for (const { inputs, target } of samples) {
    const { hidden, probability } = predict(model, inputs);
    const error = probability - target;
    squaredError += error ** 2;

    const deltaOutput = error * probability * (1 - probability);
    outputBiasGradient += deltaOutput;
    for (let index = 0; index < hidden.length; index++) {
      const activation = hidden[index];
      const deltaHidden = deltaOutput * model.outputWeights[index] * activation * (1 - activation);
      gradient.outputWeights[index] += activation * deltaOutput;
      gradient.hiddenBias[index] += deltaHidden;
      gradient.inputWeights[0][index] += inputs[0] * deltaHidden;
      gradient.inputWeights[1][index] += inputs[1] * deltaHidden;
    }
  }

  // Apply the mean gradient after all four samples used the same model.
  for (let index = 0; index < model.hiddenBias.length; index++) {
    model.inputWeights[0][index] -= stepSize * gradient.inputWeights[0][index];
    model.inputWeights[1][index] -= stepSize * gradient.inputWeights[1][index];
    model.hiddenBias[index] -= stepSize * gradient.hiddenBias[index];
    model.outputWeights[index] -= stepSize * gradient.outputWeights[index];
    if (!Number.isFinite(model.inputWeights[0][index]) || !Number.isFinite(model.inputWeights[1][index]) ||
        !Number.isFinite(model.hiddenBias[index]) || !Number.isFinite(model.outputWeights[index])) {
      throw new Error(formatError);
    }
  }
  model.outputBias -= stepSize * outputBiasGradient;
  if (!Number.isFinite(model.outputBias)) throw new Error(formatError);
  return squaredError / (2 * samples.length);
}

function train({ learningRate, epochs }) {
  if (!Number.isFinite(learningRate) || learningRate <= 0) throw new Error("学习率须为有限正数。");
  if (!Number.isInteger(epochs) || epochs < 1 || epochs > 50_000) {
    throw new Error("训练轮数须在 1 到 50000 之间，并且是整数。");
  }

  const started = performance.now();
  const hiddenSize = outputWeights.length;
  const model = {
    inputWeights: inputWeights.map((weights) => [...weights]),
    hiddenBias: Array(hiddenSize).fill(0),
    outputWeights: [...outputWeights],
    outputBias: 0,
  };
  const gradient = {
    inputWeights: [Array(hiddenSize).fill(0), Array(hiddenSize).fill(0)],
    hiddenBias: Array(hiddenSize).fill(0),
    outputWeights: Array(hiddenSize).fill(0),
  };
  const stepSize = learningRate / samples.length;
  const interval = Math.ceil(epochs / 100);
  const history = [];

  for (let epoch = 0; epoch < epochs; epoch++) {
    const loss = trainRound(model, stepSize, gradient);
    if (!Number.isFinite(loss)) throw new Error(formatError);
    if (epoch % interval === 0) history.push({ epoch, loss });
  }

  const predictions = samples.map(({ inputs, target }) => {
    const { probability } = predict(model, inputs);
    if (!Number.isFinite(probability)) throw new Error(formatError);
    return { inputs, target, probability, predicted: Number(probability >= 0.5) };
  });
  const finalLoss = predictions.reduce((sum, row) => sum + (row.probability - row.target) ** 2, 0)
    / (2 * samples.length);
  history.push({ epoch: epochs, loss: finalLoss });
  return { learningRate, epochs, history, predictions, milliseconds: performance.now() - started };
}

self.addEventListener("message", ({ data }) => {
  try {
    self.postMessage({ type: "complete", result: train(data) });
  } catch (error) {
    self.postMessage({ type: "error", message: error instanceof Error ? error.message : "训练失败，请重试。" });
  }
});

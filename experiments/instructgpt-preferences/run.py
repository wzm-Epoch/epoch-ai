"""Fit synthetic pairwise preferences and reweight three fixed candidates."""

from math import exp, log, log1p
from platform import python_version
from random import Random


SEEDS = (17, 42, 73)
TRAIN_PAIRS = 1024
TEST_PAIRS = 512
STEPS = 120
LEARNING_RATE = 0.8
# Factual accuracy, completeness, and unsupported-claim severity.
LABEL_WEIGHTS = (2.4, 1.1, -1.8)
CANDIDATES = ((0.95, 0.90, 0.05), (0.80, 0.35, 0.10), (0.65, 0.70, 0.85))
REFERENCE = (0.15, 0.50, 0.35)
KL_WEIGHTS = (0.25, 0.75, 2.0)


def dot(left, right):
    return sum(a * b for a, b in zip(left, right, strict=True))


def sigmoid(value):
    if value < 0:
        numerator = exp(value)
        return numerator / (1 + numerator)
    return 1 / (1 + exp(-value))


def sample_pairs(seed, size):
    rng = Random(seed)
    pairs = []
    for _ in range(size):
        difference = tuple(rng.random() - rng.random() for _ in LABEL_WEIGHTS)
        left_wins = rng.random() < sigmoid(dot(LABEL_WEIGHTS, difference))
        pairs.append(difference if left_wins else tuple(-value for value in difference))
    return pairs


def fit(pairs):
    weights = [0.0] * len(LABEL_WEIGHTS)
    for _ in range(STEPS):
        update = [0.0] * len(weights)
        for difference in pairs:
            residual = sigmoid(-dot(weights, difference))
            for index, value in enumerate(difference):
                update[index] += residual * value
        weights = [
            weight + LEARNING_RATE * step / len(pairs)
            for weight, step in zip(weights, update, strict=True)
        ]
    return weights


def evaluate(weights, pairs):
    margins = [dot(weights, difference) for difference in pairs]
    correct = sum(margin > 0 for margin in margins) + 0.5 * margins.count(0)
    loss = sum(max(0, -margin) + log1p(exp(-abs(margin))) for margin in margins) / len(pairs)
    return correct, loss


def optimal_policy(rewards, beta):
    logits = [log(probability) + reward / beta for probability, reward in zip(REFERENCE, rewards, strict=True)]
    maximum = max(logits)
    weights = [exp(value - maximum) for value in logits]
    total = sum(weights)
    return [weight / total for weight in weights]


def show_policy(weights):
    rewards = [dot(weights, features) for features in CANDIDATES]
    print("种子 42 的候选奖励（A/B/C）：" + " / ".join(f"{value:.4f}" for value in rewards))
    print("参考概率（A/B/C）：15.00% / 50.00% / 35.00%")
    print("KL 权重｜A 概率｜B 概率｜C 概率｜相对参考 KL")
    for beta in KL_WEIGHTS:
        policy = optimal_policy(rewards, beta)
        divergence = sum(p * log(p / q) for p, q in zip(policy, REFERENCE, strict=True))
        print(f"{beta:g}｜" + "｜".join(f"{value:.2%}" for value in policy) + f"｜{divergence:.4f}")


def main():
    print(f"Python {python_version()}｜仅标准库｜每种子训练 {TRAIN_PAIRS} 对，独立测试 {TEST_PAIRS} 对")
    print("种子｜测试偏好预测正确数｜成对测试损失")
    results = []
    for seed in SEEDS:
        weights = fit(sample_pairs(seed, TRAIN_PAIRS))
        correct, loss = evaluate(weights, sample_pairs(1000 + seed, TEST_PAIRS))
        results.append((weights, correct, loss))
        print(f"{seed}｜{correct:g}/{TEST_PAIRS}｜{loss:.4f}")

    accuracy = sum(correct for _, correct, _ in results) / (len(results) * TEST_PAIRS)
    mean_loss = sum(loss for _, _, loss in results) / len(results)
    print(f"三种子汇总｜准确率 {accuracy:.2%}｜平均测试损失 {mean_loss:.4f}｜等概率损失 {log(2):.4f}")
    show_policy(results[SEEDS.index(42)][0])


if __name__ == "__main__":
    main()

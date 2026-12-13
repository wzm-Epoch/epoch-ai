"""Fit a three-candidate policy directly from synthetic preference counts."""

from math import exp, log, log1p
from platform import python_version


REFERENCE = (0.15, 0.50, 0.35)
PAIRS = ((0, 1, 75), (0, 2, 90), (1, 2, 75))
VOTES_PER_PAIR = 100
BETAS = (0.5, 1.0, 2.0)
STEPS = 2000
LEARNING_RATE = 0.5


def softmax(logits):
    largest = max(logits)
    weights = [exp(logit - largest) for logit in logits]
    total = sum(weights)
    return tuple(weight / total for weight in weights)


def pair_statistics(relative_logits, beta):
    loss = 0.0
    gradient = [0.0] * len(relative_logits)
    for left, right, left_wins in PAIRS:
        target = left_wins / VOTES_PER_PAIR
        score = beta * (relative_logits[left] - relative_logits[right])
        probability = 1 / (1 + exp(-score))
        loss += max(score, 0) + log1p(exp(-abs(score))) - target * score
        residual = beta * (probability - target)
        gradient[left] += residual
        gradient[right] -= residual
    return loss / len(PAIRS), tuple(value / len(PAIRS) for value in gradient)


def fit(beta):
    # The shared softmax normalizer cancels when taking the pair difference.
    relative_logits = (0.0,) * len(REFERENCE)
    for _ in range(STEPS):
        _, gradient = pair_statistics(relative_logits, beta)
        relative_logits = tuple(
            logit - LEARNING_RATE * change
            for logit, change in zip(relative_logits, gradient, strict=True)
        )
    return relative_logits


def policy(relative_logits):
    return softmax(tuple(
        log(reference) + logit
        for reference, logit in zip(REFERENCE, relative_logits, strict=True)
    ))


def main():
    print(f"Python {python_version()}｜仅标准库｜三候选 A/B/C")
    print("参考概率：15.00% / 50.00% / 35.00%")
    print("合成偏好：A 胜 B 75/100，A 胜 C 90/100，B 胜 C 75/100")
    print(f"初始损失：{log(2):.4f}｜各训练 {STEPS} 步，学习率 {LEARNING_RATE:g}")
    print("β｜A 概率｜B 概率｜C 概率｜成对损失｜与闭式解最大概率差")
    # The 3:1, 9:1, and 3:1 odds are consistent with these Bradley–Terry scores.
    target_scores = (log(3), 0.0, -log(3))
    for beta in BETAS:
        fitted = fit(beta)
        probabilities = policy(fitted)
        exact = policy(tuple(score / beta for score in target_scores))
        error = max(abs(p - q) for p, q in zip(probabilities, exact, strict=True))
        assert error < 1e-6, "The fitted policy differs from the closed-form solution."
        loss, _ = pair_statistics(fitted, beta)
        values = "｜".join(f"{value:.2%}" for value in probabilities)
        print(f"{beta:g}｜{values}｜{loss:.4f}｜{error:.2e}")


if __name__ == "__main__":
    main()

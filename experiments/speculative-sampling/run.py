"""Check one speculative sampling step against its target distribution."""

from collections import Counter
from math import isclose
from platform import python_version
from random import Random


TOKENS = ("A", "B", "C")
TARGET = (0.5, 0.3, 0.2)
DRAFT = (0.2, 0.5, 0.3)
SEED = 2026
TRIALS = 50_000


def main():
    acceptance = [min(1.0, p / q) for p, q in zip(TARGET, DRAFT)]
    residual = [max(0.0, p - q) for p, q in zip(TARGET, DRAFT)]
    rejection_probability = sum(residual)
    corrected = [value / rejection_probability for value in residual]
    marginal = [
        q * keep + rejection_probability * repair
        for q, keep, repair in zip(DRAFT, acceptance, corrected)
    ]
    assert all(isclose(observed, expected) for observed, expected in zip(marginal, TARGET))

    rng = Random(SEED)
    indices = range(len(TOKENS))
    accepted = 0
    counts = Counter()
    for _ in range(TRIALS):
        index = rng.choices(indices, weights=DRAFT)[0]
        if rng.random() < acceptance[index]:
            accepted += 1
        else:
            index = rng.choices(indices, weights=corrected)[0]
        counts[index] += 1

    rates = [counts[index] / TRIALS for index in indices]
    error = max(abs(rate - expected) for rate, expected in zip(rates, TARGET))
    print(f"Python {python_version()}｜标准库｜{TRIALS:,} 次采样｜种子 {SEED}")
    print(f"词元 {TOKENS}｜接受概率 {[round(value, 4) for value in acceptance]}")
    print(f"修正分布 {corrected}｜理论接受率 {1 - rejection_probability:.2%}")
    print(f"采样接受率 {accepted / TRIALS:.2%}｜输出频率 {[round(rate, 4) for rate in rates]}")
    print(f"与目标分布的最大绝对偏差 {error:.4f}")
    assert error < 0.01
    assert abs(accepted / TRIALS - (1 - rejection_probability)) < 0.01


if __name__ == "__main__":
    main()

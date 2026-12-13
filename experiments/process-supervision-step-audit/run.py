"""Audit linear-equation steps and compare outcome and process scores."""

from fractions import Fraction
from math import prod
from platform import python_version


# Each triple (a, b, c) represents a*x + b = c, with a nonzero.
INITIAL = (2, 4, 10)
CANDIDATES = (
    ("全程正确", ((2, 0, 6), (1, 0, 3)), (0.98, 0.96)),
    ("错误抵消", ((2, 0, 5), (1, 0, 3)), (0.30, 0.20)),
    ("末步出错", ((2, 0, 6), (1, 0, 4)), (0.95, 0.30)),
)


def solution(equation):
    a, b, c = equation
    return Fraction(c - b, a)


def audit(steps):
    previous = INITIAL
    labels = []
    for step in steps:
        labels.append(solution(previous) == solution(step))
        previous = step
    return labels


def main():
    print(f"Python {python_version()}｜标准库｜题目 2x+4=10")
    outcomes, scores, first_errors = {}, {}, {}
    for name, steps, probabilities in CANDIDATES:
        labels = audit(steps)
        first_errors[name] = next((index for index, valid in enumerate(labels, start=1) if not valid), None)
        outcome = int(solution(steps[-1]) == solution(INITIAL))
        score = prod(probabilities)
        outcomes[name], scores[name] = outcome, score
        sequence = "、".join("正确" if label else "错误" for label in labels)
        print(f"{name}｜步骤 {sequence}｜首错 {first_errors[name] or '无'}｜"
              f"终答 x={solution(steps[-1])}｜结果得分 {outcome}｜过程分 {score:.4f}")
    print(f"结果评分首位并列 {'、'.join(name for name in outcomes if outcomes[name] == max(outcomes.values()))}")
    print(f"过程分最高 {max(scores, key=scores.get)}")
    assert outcomes == {"全程正确": 1, "错误抵消": 1, "末步出错": 0}
    assert first_errors == {"全程正确": None, "错误抵消": 1, "末步出错": 2}
    assert max(scores, key=scores.get) == "全程正确"


if __name__ == "__main__":
    main()

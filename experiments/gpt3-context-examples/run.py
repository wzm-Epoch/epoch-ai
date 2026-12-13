"""A fixed Bayesian predictor for noisy, in-context arithmetic examples."""

from math import log2
from platform import python_version
from random import Random


SEEDS = (17, 42, 73)
CASES = 4096
CLASSES = 4
SHOTS = (0, 1, 4, 8)
ERROR_RATE = 0.25


def posterior(examples):
    votes = [0] * CLASSES
    for symbol, label in examples:
        votes[(label - symbol) % CLASSES] += 1
    # A matching example has likelihood 0.75, versus 0.25/3 otherwise.
    # The common factor cancels when the four hypotheses are normalized.
    likelihood_ratio = (1 - ERROR_RATE) / (ERROR_RATE / (CLASSES - 1))
    weights = [likelihood_ratio ** count for count in votes]
    total = sum(weights)
    return [weight / total for weight in weights]


def display_example():
    demos = [(0, 1), (1, 3), (3, 1)]
    query = 2
    for count in (0, 1, 3):
        probabilities = posterior(demos[:count])
        best = max(probabilities)
        labels = [(query + shift) % CLASSES for shift, value in enumerate(probabilities) if value == best]
        print(f"示例 {count} 个｜候选标签 {labels}｜最高后验 {best:.2%}")


def evaluate(seed):
    rng = Random(seed)
    correct = [0] * len(SHOTS)
    loss = [0.0] * len(SHOTS)
    for _ in range(CASES):
        shift = rng.randrange(CLASSES)
        query = rng.randrange(CLASSES)
        answer = (query + shift) % CLASSES
        tie_order = rng.sample(range(CLASSES), CLASSES)
        examples = []
        for _ in range(max(SHOTS)):
            symbol = rng.randrange(CLASSES)
            clean_label = (symbol + shift) % CLASSES
            error = rng.randrange(1, CLASSES) if rng.random() < ERROR_RATE else 0
            examples.append((symbol, (clean_label + error) % CLASSES))
        for index, count in enumerate(SHOTS):
            probabilities = posterior(examples[:count])
            predicted_shift = max(tie_order, key=probabilities.__getitem__)
            correct[index] += (query + predicted_shift) % CLASSES == answer
            loss[index] -= log2(probabilities[shift])
    return correct, loss


def main():
    print(f"Python {python_version()}｜仅标准库｜每种子 {CASES} 个独立任务")
    print("同一查询：输入 2，示例前缀来自 [0→1, 1→3, 3→1]")
    display_example()

    print("种子｜0 个正确数｜1 个正确数｜4 个正确数｜8 个正确数")
    runs = [evaluate(seed) for seed in SEEDS]
    for seed, (correct, _) in zip(SEEDS, runs, strict=True):
        print(f"{seed}｜" + "｜".join(map(str, correct)))

    total = len(SEEDS) * CASES
    print("示例数｜汇总正确率｜平均交叉熵（比特）")
    for index, count in enumerate(SHOTS):
        correct = sum(run[0][index] for run in runs)
        loss = sum(run[1][index] for run in runs)
        print(f"{count}｜{correct / total:.2%}｜{loss / total:.4f}")


if __name__ == "__main__":
    main()

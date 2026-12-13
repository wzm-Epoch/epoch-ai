"""Compare two ways to allocate exactly the same generation budget."""

from platform import python_version


COST_PER_SAMPLE = 20
CASES = (
    ("易题 1", "3", (("3", 0.80), ("4", 0.30), ("5", 0.60))),
    ("易题 2", "4", (("4", 0.75), ("5", 0.50), ("3", 0.52))),
    ("难题 1", "5", (("4", 0.55), ("6", 0.61), ("5", 0.88))),
    ("难题 2", "6", (("7", 0.57), ("6", 0.82), ("8", 0.71))),
)


def evaluate(name, allocation):
    correct = 0
    for (label, expected, answers), count in zip(CASES, allocation, strict=True):
        selected, score = max(answers[:count], key=lambda answer: answer[1])
        correct += selected == expected
        print(f"{name}｜{label}｜候选 {count}｜选 {selected}（验证分 {score:.2f}）｜标准答案 {expected}")
    cost = sum(allocation) * COST_PER_SAMPLE
    print(f"{name}｜准确率 {correct}/{len(CASES)}｜生成预算 {cost} 教学词元")
    return correct, cost


def main():
    print(f"Python {python_version()}｜标准库｜每个样本计 {COST_PER_SAMPLE} 教学词元")
    uniform = evaluate("均匀分配", (2, 2, 2, 2))
    adaptive = evaluate("倾向难题", (1, 1, 3, 3))
    reversed_allocation = evaluate("倾向易题", (3, 3, 1, 1))
    assert uniform == (3, 160)
    assert adaptive == (4, 160)
    assert reversed_allocation == (2, 160)


if __name__ == "__main__":
    main()

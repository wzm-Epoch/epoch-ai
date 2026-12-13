"""Report correctness, paired robustness and cost for two toy scenarios."""

from dataclasses import dataclass
from platform import python_version


@dataclass(frozen=True)
class Case:
    scenario: str
    problem: str
    paraphrase: str
    answer: str


CASES = (
    Case("公告", "研讨会在哪里举行？", "研讨会的会场在何处？", "三楼"),
    Case("公告", "答疑会采用什么形式？", "如何参加答疑会？", "线上"),
    Case("数学", "求 2x+1=7 的 x。", "把 1 加到 2x 得到 7，x 是多少？", "3"),
    Case("数学", "求 3x-2=10 的 x。", "已知 3x 比 10 大 2，求 x。", "4"),
)

# A pair holds fixed completions for the original and the variant.
# The last space-delimited segment is the answer; each segment costs one toy unit.
RUNS = {
    "短答": (("三楼", "二楼"), ("线下", "线上"), ("3", "3"), ("4", "4")),
    "带检查": (
        ("查现行公告 核对ID 三楼", "找会场 核对ID 三楼"),
        ("查现行公告 读形式 线上", "查报名页 误读地址 一楼"),
        ("移项 除以2 3", "提取等式 除以2 3"),
        ("移项 除以3 4", "误读差值 除以3 2"),
    ),
}


def evaluate(rows):
    original = perturbed = paired = units = 0
    for case, completions in rows:
        base, variant = [text.split() for text in completions]
        base_correct = base[-1] == case.answer
        variant_correct = variant[-1] == case.answer
        original += base_correct
        perturbed += variant_correct
        paired += base_correct and variant_correct
        units += len(base) + len(variant)
    return original, perturbed, paired, units / (2 * len(rows))


def main():
    print(f"Python {python_version()}｜标准库｜4 条输入及其扰动｜固定输出")
    for case in CASES:
        print(f"{case.scenario}｜{case.problem}｜改写 {case.paraphrase}｜标准答案 {case.answer}")
    for name, completions in RUNS.items():
        rows = list(zip(CASES, completions, strict=True))
        for scenario in ("公告", "数学", "合计"):
            selected = rows if scenario == "合计" else [row for row in rows if row[0].scenario == scenario]
            count = len(selected)
            original, perturbed, paired, average = evaluate(selected)
            print(f"{name}｜{scenario}｜原题 {original}/{count}｜扰动 {perturbed}/{count}｜"
                  f"成对全对 {paired}/{count}｜平均成本 {average:.1f} 教学单位")
    assert evaluate(list(zip(CASES, RUNS["短答"], strict=True))) == (3, 3, 2, 1)
    assert evaluate(list(zip(CASES, RUNS["带检查"], strict=True))) == (4, 2, 2, 3)


if __name__ == "__main__":
    main()

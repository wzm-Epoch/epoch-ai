"""Compare cumulative MLM target coverage under three sampling schedules."""

from platform import python_version
from random import Random


SEEDS = (17, 42, 73)
SEQUENCES = 2048
POSITIONS = 20
TARGETS = 3
STATIC_VARIANTS = 10
CHECKPOINTS = (1, 5, 10, 20, 40)


def expected_coverage(draws):
    return 1 - (1 - TARGETS / POSITIONS) ** draws


def measure(seed):
    rng = Random(seed)
    totals = {epoch: [0, 0, 0] for epoch in CHECKPOINTS}
    for _ in range(SEQUENCES):
        # All schedules share their first draw. The static bank stores the
        # first ten draws of the dynamic schedule and cycles through them.
        masks = [rng.sample(range(POSITIONS), TARGETS) for _ in range(CHECKPOINTS[-1])]
        seen = [set(), set(), set()]
        for epoch, dynamic_mask in enumerate(masks, start=1):
            static_mask = masks[(epoch - 1) % STATIC_VARIANTS]
            for covered, mask in zip(seen, (masks[0], static_mask, dynamic_mask), strict=True):
                covered.update(mask)
            if epoch in totals:
                for column, covered in enumerate(seen):
                    totals[epoch][column] += len(covered)
    return totals


def main():
    print(f"Python {python_version()}，仅标准库")
    print(f"每种子 {SEQUENCES} 条序列，每条 {POSITIONS} 个位置，每次等概率不放回抽取 {TARGETS} 个目标")
    print(f"三种策略每条序列每轮的监督事件数相同：{TARGETS}")
    print("轮次｜固定 1 份｜固定 10 份｜动态重抽｜动态理论值")

    runs = [measure(seed) for seed in SEEDS]
    denominator = len(SEEDS) * SEQUENCES * POSITIONS
    for epoch in CHECKPOINTS:
        counts = [sum(run[epoch][column] for run in runs) for column in range(3)]
        fixed, bank, dynamic = (count / denominator for count in counts)
        print(f"{epoch:>2}｜{fixed:.2%}｜{bank:.2%}｜{dynamic:.2%}｜{expected_coverage(epoch):.2%}")

    print("第 40 轮｜各随机种子的动态覆盖率")
    for seed, run in zip(SEEDS, runs, strict=True):
        print(f"种子 {seed}：{run[CHECKPOINTS[-1]][2] / (SEQUENCES * POSITIONS):.2%}")


if __name__ == "__main__":
    main()

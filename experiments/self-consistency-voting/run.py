"""Vote over fixed answer samples and inspect the effect of sample count."""

from collections import Counter
from fractions import Fraction
from platform import python_version


CASES = (
    ("2x+1=7", 3, ("4", "3", "3.0", "3", "4")),
    ("3x-2=10", 4, ("4", "4", "5", "5", "5")),
    ("x+6=11", 5, ("5", "5", "6", "7", "5")),
    ("2x=12", 6, ("5", "6", "6", "7", "6")),
)


def vote(samples):
    counts = Counter(Fraction(sample) for sample in samples)
    choice, count = counts.most_common(1)[0]
    return choice, count


def main():
    print(f"Python {python_version()}｜标准库｜固定答题样本，同票取先出现者")
    accuracies = {}
    for k in (1, 3, 5):
        correct = 0
        for equation, expected, samples in CASES:
            chosen, support = vote(samples[:k])
            correct += chosen == expected
            print(f"k={k}｜{equation}｜投票选出 {chosen}（{support}/{k} 票）｜标准答案 {expected}")
        accuracies[k] = correct
        print(f"k={k}｜正确 {correct}/{len(CASES)}")
    assert vote(("3.0", "3", "4")) == (Fraction(3), 2)
    assert vote(("4", "3")) == (Fraction(4), 1)
    assert accuracies == {1: 2, 3: 4, 5: 3}


if __name__ == "__main__":
    main()

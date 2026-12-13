"""Compare retrieval rankings on grading and rank-sensitive metrics."""

from math import isclose, log2
from platform import python_version


SCENARIOS = (
    ("公告", {"S02": 2, "S01": 1, "W02": 0, "P01": 0},
     ("S01", "S02", "W02", "P01"), ("S02", "W02", "S01", "P01")),
    ("学术摘要", {"B01": 2, "B02": 1, "B03": 0, "B04": 0},
     ("B01", "B02", "B03", "B04"), ("B02", "B01", "B03", "B04")),
)


def dcg(grades):
    return sum(grade / log2(rank + 1) for rank, grade in enumerate(grades, start=1))


def metrics(ranking, labels, cutoff):
    retrieved = [labels.get(identifier, 0) for identifier in ranking[:cutoff]]
    relevant = sum(grade > 0 for grade in labels.values())
    ideal = dcg(sorted(labels.values(), reverse=True)[:cutoff])
    if not relevant:
        return 0.0, 0.0
    return sum(grade > 0 for grade in retrieved) / relevant, dcg(retrieved) / ideal


def main():
    print(f"Python {python_version()}｜标准库｜相关性等级 0、1、2｜线性增益")
    results = {}
    for name, labels, lexical, dense in SCENARIOS:
        for cutoff in (2, 3):
            for method, ranking in (("关键词", lexical), ("向量", dense)):
                recall, ndcg = metrics(ranking, labels, cutoff)
                results[name, method, cutoff] = recall, ndcg
                print(f"{name}｜{method}｜{'、'.join(ranking[:cutoff])}｜"
                      f"Recall@{cutoff}={recall:.4f}｜nDCG@{cutoff}={ndcg:.4f}")
    assert results["公告", "向量", 2][0] == 0.5
    assert results["公告", "向量", 3][0] == 1
    assert results["学术摘要", "关键词", 2] == (1.0, 1.0)
    recall, ndcg = results["学术摘要", "向量", 2]
    assert recall == 1 and isclose(ndcg, (1 + 2 / log2(3)) / (2 + 1 / log2(3)))


if __name__ == "__main__":
    main()

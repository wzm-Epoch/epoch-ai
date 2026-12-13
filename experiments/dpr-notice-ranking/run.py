"""Compare lexical overlap with fixed dot-product embeddings for notices."""

from dataclasses import dataclass
from math import exp, log
from platform import python_version


@dataclass(frozen=True)
class Notice:
    identifier: str
    terms: frozenset[str]
    vector: tuple[float, float, float]


ARCHIVE = (
    Notice("S01", frozenset(("研讨会", "地点", "二楼")), (0.7, 0, 0)),
    Notice("S02", frozenset(("研讨会", "地点", "三楼")), (0.9, 0.25, 0.1)),
    Notice("W02", frozenset(("工作坊", "会场", "西区")), (0.1, 1, 0)),
    Notice("P01", frozenset(("答疑会", "地点", "线上")), (0, 0.2, 1)),
)
QUERY_VECTOR = (1, 0.4, 0.1)
EXPECTED = "S02"


def rank(scores):
    return sorted(scores.items(), key=lambda item: (-item[1], item[0]))


def lexical(terms):
    return rank({notice.identifier: len(terms & notice.terms) for notice in ARCHIVE})


def dense():
    return rank({
        notice.identifier: sum(query * term for query, term in zip(QUERY_VECTOR, notice.vector))
        for notice in ARCHIVE
    })


def show(label, ranking):
    scored = "、".join(f"{name}={score:.2f}" for name, score in ranking)
    hit = ranking[0][0] == EXPECTED
    print(f"{label}｜{scored}｜Hit@1={int(hit)}")
    return hit


def main():
    print(f"Python {python_version()}｜标准库｜4 份合成公告")
    original_hit = show("关键词 · 研讨会/地点", lexical({"研讨会", "地点"}))
    paraphrase_hit = show("关键词 · 讲座/会场", lexical({"讲座", "会场"}))
    ranking = dense()
    dense_hit = show("点积 · 讲座/会场", ranking)
    assert not original_hit and not paraphrase_hit and dense_hit
    scores = dict(ranking)
    largest = max(scores.values())
    loss = largest + log(sum(exp(score - largest) for score in scores.values())) - scores[EXPECTED]
    print(f"S02 为正例、其余为负例｜softmax 负对数似然 {loss:.4f}")


if __name__ == "__main__":
    main()

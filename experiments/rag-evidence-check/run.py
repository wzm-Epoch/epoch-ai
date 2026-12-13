"""Audit retrieval and answer accuracy on a tiny synthetic notice archive."""

from dataclasses import dataclass
from platform import python_version


@dataclass(frozen=True)
class Notice:
    identifier: str
    event: str
    location: str
    current: bool

    @property
    def terms(self):
        return {self.event, "地点"}


ARCHIVE = (
    Notice("S01", "研讨会", "二楼", False),
    Notice("S02", "研讨会", "三楼", True),
    Notice("W01", "工作坊", "东区 201", False),
    Notice("W02", "工作坊", "西区 105", True),
    Notice("P01", "答疑会", "线上", True),
    Notice("T01", "培训课", "报告厅", True),
)
QUESTIONS = (
    ("研讨会", "S02", "三楼"),
    ("工作坊", "W02", "西区 105"),
    ("答疑会", "P01", "线上"),
    ("培训课", "T01", "报告厅"),
)


def retrieve(event, archive, k):
    # The teaching corpus supplies already segmented event and field terms.
    query_terms = {event, "地点"}
    scored = [(len(query_terms & notice.terms), notice) for notice in archive]
    ranked = sorted(scored, key=lambda row: (-row[0], row[1].identifier))
    return [notice for score, notice in ranked if score == len(query_terms)][:k]


def read_location(notices):
    # Keep the reader fixed across interventions: read only the first result.
    return notices[0].location if notices else None


def audit(name, archive, k):
    hits = correct = abstained = 0
    for event, relevant_id, expected in QUESTIONS:
        evidence = retrieve(event, archive, k)
        hits += any(notice.identifier == relevant_id for notice in evidence)
        answer = read_location(evidence)
        correct += answer == expected
        abstained += answer is None
    total = len(QUESTIONS)
    print(f"{name}｜{hits}/{total}｜{correct}/{total}｜{abstained}/{total}")
    return hits, correct, abstained


def main():
    print(f"Python {python_version()}｜仅标准库｜{len(ARCHIVE)} 份公告、{len(QUESTIONS)} 道地点问答")
    print("固定查询：研讨会在哪里举行？")
    for label, evidence in (("现行公告", [ARCHIVE[1]]), ("过期公告", [ARCHIVE[0]]), ("无证据", [])):
        source = evidence[0].identifier if evidence else "无来源"
        print(f"{label}｜{source}｜{read_location(evidence) or '没有足够的证据'}")
    print("策略｜Hit@k｜答案完全匹配｜弃答")
    current_archive = [notice for notice in ARCHIVE if notice.current]
    cases = (
        ("全量索引，k=1", ARCHIVE, 1, (2, 2, 0)),
        ("全量索引，k=2", ARCHIVE, 2, (4, 2, 0)),
        ("仅现行公告，k=1", current_archive, 1, (4, 4, 0)),
        ("空索引，k=1", [], 1, (0, 0, 4)),
    )
    for name, archive, k, expected in cases:
        result = audit(name, archive, k)
        assert result == expected, (name, result)


if __name__ == "__main__":
    main()

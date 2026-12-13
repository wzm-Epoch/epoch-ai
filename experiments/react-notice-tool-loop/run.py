"""Run a deterministic read-only search and lookup loop on notices."""

from dataclasses import dataclass
from platform import python_version


@dataclass(frozen=True)
class Notice:
    identifier: str
    event: str
    location: str
    successor: str | None = None


ARCHIVE = (
    Notice("S01", "研讨会", "二楼", "S02"),
    Notice("S02", "研讨会", "三楼"),
    Notice("W01", "工作坊", "东区 201", "W02"),
    Notice("W02", "工作坊", "西区 105"),
    Notice("P01", "答疑会", "线上"),
)
QUESTIONS = (("研讨会", "三楼"), ("工作坊", "西区 105"), ("答疑会", "线上"))


def search(event):
    return next((item for item in ARCHIVE if item.event == event), None)


def lookup(identifier):
    return next((item for item in ARCHIVE if item.identifier == identifier), None)


def query(event, budget, follow_updates):
    trace = []
    if budget == 0:
        return None, trace

    notice = search(event)
    searched = notice.identifier if notice else "无命中"
    trace.append(f"Search({event})→{searched}")
    while follow_updates and notice and notice.successor:
        if len(trace) >= budget:
            return None, trace
        identifier = notice.successor
        notice = lookup(identifier)
        found = notice.identifier if notice else "无命中"
        trace.append(f"Lookup({identifier})→{found}")

    return notice, trace


def main():
    print(f"Python {python_version()}｜标准库｜离线公告库")
    policies = (
        ("一次检索", 1, False, (1, 0, 3)),
        ("分步查询，预算 1", 1, True, (1, 2, 3)),
        ("分步查询，预算 2", 2, True, (3, 0, 5)),
    )
    for label, budget, follow_updates, expected in policies:
        correct = abstained = calls = 0
        for event, expected_location in QUESTIONS:
            notice, trace = query(event, budget, follow_updates)
            answer = notice.location if notice else "证据不足"
            source = notice.identifier if notice else "无"
            correct += answer == expected_location
            abstained += notice is None
            calls += len(trace)
            print(f"{label}｜{'，'.join(trace)}｜{answer}｜引用 {source}｜{len(trace)} 次工具调用")
        print(f"合计｜正确 {correct}/3｜弃答 {abstained}｜工具调用 {calls}")
        assert (correct, abstained, calls) == expected


if __name__ == "__main__":
    main()

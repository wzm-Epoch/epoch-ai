"""Move identical evidence through a fixed synthetic context."""

from dataclasses import dataclass
from platform import python_version


@dataclass(frozen=True)
class Notice:
    identifier: str
    event: str
    location: str


QUERY = "研讨会在哪里举行？"
EVIDENCE = Notice("S02", "研讨会", "三楼")
DISTRACTORS = (
    Notice("W02", "工作坊", "西区 105"),
    Notice("P01", "答疑会", "线上"),
    Notice("T01", "培训课", "报告厅"),
    Notice("R01", "读书会", "图书馆"),
)


def read(visible):
    for position, notice in visible:
        if notice.event == "研讨会":
            return notice.location, position
    return "证据不足", None


def main():
    scores = {"首尾读取": 0, "全文读取": 0}
    lengths = set()
    print(f"Python {python_version()}｜标准库｜固定查询 {QUERY}")
    for position in (1, 3, 5):
        notices = list(DISTRACTORS)
        notices.insert(position - 1, EVIDENCE)
        context = "\n".join(f"{item.identifier} {item.event} {item.location}" for item in notices)
        lengths.add(len(context))
        numbered = tuple(enumerate(notices, start=1))
        print(f"证据在第 {position} 段｜{len(notices)} 段、{len(context)} 字符｜{EVIDENCE.identifier}")
        for label, visible in (("首尾读取", (numbered[0], numbered[-1])), ("全文读取", numbered)):
            answer, cited = read(visible)
            scores[label] += answer == EVIDENCE.location
            print(f"  {label}｜回答 {answer}｜引用 {cited if cited is not None else '无'}")
            assert cited is None or cited == position
    assert len(lengths) == 1
    assert scores == {"首尾读取": 2, "全文读取": 3}
    print(f"首尾读取 {scores['首尾读取']}/3｜全文读取 {scores['全文读取']}/3")


if __name__ == "__main__":
    main()

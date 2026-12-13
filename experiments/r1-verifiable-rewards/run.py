"""Audit verifiable answer and format rewards on synthetic equations."""

from dataclasses import dataclass
from platform import python_version
import re
from statistics import mean, pstdev


ANSWER_LINE = re.compile(r"(?:答案：)?(-?[0-9]+)")
STRUCTURE = re.compile(r"推导：[^\n]+\n答案：-?[0-9]+")
FORMAT_WEIGHTS = (0, 0.25, 1, 1.5)


@dataclass(frozen=True)
class Equation:
    coefficient: int
    constant: int
    right_side: int
    variants: tuple[str, ...]

    @property
    def solution(self):
        answer, remainder = divmod(self.right_side - self.constant, self.coefficient)
        if remainder:
            raise ValueError("The teaching verifier expects integer solutions.")
        return answer

    def completions(self):
        answer = self.solution
        difference = self.right_side - self.constant
        wrong = answer + 1
        candidates = {
            "correct": f"推导：移项得 {self.coefficient}x={difference}，再除以 {self.coefficient}。\n答案：{answer}",
            "wrong": f"推导：计算得到 x={wrong}。\n答案：{wrong}",
            "wrong-low": f"推导：计算得到 x={answer - 1}。\n答案：{answer - 1}",
            "bare": str(answer),
            "answer-line": f"答案：{answer}",
            "bare-wrong": str(wrong),
            "wrong-proof": f"推导：把 {self.constant} 移到右边时仍做加法。\n答案：{answer}",
        }
        return [candidates[variant] for variant in self.variants]


QUESTIONS = (
    Equation(3, 5, 41, ("correct", "wrong", "bare", "wrong-proof")),
    Equation(2, 7, 25, ("wrong", "bare", "bare-wrong", "wrong-low")),
    Equation(5, -3, 27, ("wrong", "bare", "answer-line", "bare-wrong")),
    Equation(4, 9, 29, ("correct", "wrong", "bare", "bare-wrong")),
)


def grade(text, expected, format_weight):
    cleaned = text.strip()
    lines = cleaned.splitlines()
    match = ANSWER_LINE.fullmatch(lines[-1]) if lines else None
    accuracy = int(match is not None and int(match[1]) == expected)
    formatting = int(STRUCTURE.fullmatch(cleaned) is not None)
    return accuracy, formatting, accuracy + format_weight * formatting


def advantages(rewards):
    center = mean(rewards)
    spread = pstdev(rewards)
    if spread == 0:
        return [0.0] * len(rewards)
    return [(reward - center) / spread for reward in rewards]


def highest_reward_accuracy(question, format_weight):
    graded = [grade(text, question.solution, format_weight) for text in question.completions()]
    best = max(reward for _, _, reward in graded)
    return mean(accuracy for accuracy, _, reward in graded if reward == best)


def main():
    demo = QUESTIONS[0]
    print(f"Python {python_version()}｜仅标准库｜4 道合成方程，每题 4 个候选")
    print("固定题：3x+5=41，标准答案 12；格式权重 0.25")
    labels = ("正确且合规", "错误但合规", "正确的裸答案", "推导有误但答案正确")
    scores = [grade(text, demo.solution, 0.25) for text in demo.completions()]
    rewards = [reward for _, _, reward in scores]
    print("候选｜答案分｜格式分｜总奖励｜组内优势")
    for label, (accuracy, formatting, reward), advantage in zip(
        labels, scores, advantages(rewards), strict=True
    ):
        print(f"{label}｜{accuracy}｜{formatting}｜{reward:.2f}｜{advantage:+.4f}")

    print("格式权重｜各题最高奖励候选的答案正确比例（题均）")
    for weight in FORMAT_WEIGHTS:
        accuracy = mean(highest_reward_accuracy(question, weight) for question in QUESTIONS)
        print(f"{weight:g}｜{accuracy:.2%}")

    assert [question.solution for question in QUESTIONS] == [12, 9, 6, 5]
    assert scores == [(1, 1, 1.25), (0, 1, 0.25), (1, 0, 1.0), (1, 1, 1.25)]
    assert abs(mean(advantages(rewards))) < 1e-12
    assert advantages([1, 1, 1, 1]) == [0.0] * 4
    assert grade("推导：试算。\n答案：12 或 13", 12, 0.25) == (0, 0, 0.0)
    assert grade("", 12, 0.25) == (0, 0, 0.0)
    print("已核对判分、同分组优势和无效答案。")


if __name__ == "__main__":
    main()

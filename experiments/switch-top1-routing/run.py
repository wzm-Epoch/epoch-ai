"""Trace one group of Switch Transformer tokens through a teaching router."""

import math
import platform


PROBABILITIES = (
    (0.70, 0.10, 0.10, 0.10),
    (0.50, 0.20, 0.20, 0.10),
    (0.55, 0.10, 0.25, 0.10),
    (0.45, 0.15, 0.30, 0.10),
    (0.40, 0.25, 0.20, 0.15),
    (0.20, 0.55, 0.15, 0.10),
    (0.15, 0.10, 0.60, 0.15),
    (0.10, 0.25, 0.50, 0.15),
)
EXPERT_MULTIPLIERS = (2, 3, 4, 5)
CAPACITY_FACTORS = (1.0, 1.5, 2.0, 2.5)


def dispatch(choices, expert_count, capacity):
    accepted = [0] * expert_count
    dispatched = []
    for expert_id in choices:
        has_slot = accepted[expert_id] < capacity
        dispatched.append(has_slot)
        if has_slot:
            accepted[expert_id] += 1
    return accepted, dispatched


def gate_output(value, probabilities, expert_id, dispatched):
    if not dispatched:
        return value
    expert_output = EXPERT_MULTIPLIERS[expert_id] * value
    return value + probabilities[expert_id] * expert_output


def main():
    token_count = len(PROBABILITIES)
    expert_count = len(EXPERT_MULTIPLIERS)
    expert_ids = range(expert_count)
    assert all(len(row) == expert_count and math.isclose(sum(row), 1) for row in PROBABILITIES)
    choices = [max(expert_ids, key=probabilities.__getitem__) for probabilities in PROBABILITIES]
    demand = [choices.count(expert_id) for expert_id in expert_ids]
    fractions = [count / token_count for count in demand]
    mean_probabilities = [sum(column) / token_count for column in zip(*PROBABILITIES, strict=True)]
    alpha = 0.01
    balance_loss = alpha * expert_count * sum(f * p for f, p in zip(fractions, mean_probabilities, strict=True))

    print(f"Python {platform.python_version()}｜标准库｜Switch Top-1 路由")
    print(f"词元 Top-1：{choices}｜各专家请求：{demand}")
    print(f"Top-1 比例 f：{fractions}｜平均路由概率 P：{[round(p, 5) for p in mean_probabilities]}")
    print(f"辅助损失（α=0.01）：{balance_loss:.8f}｜均衡基准：{alpha:.8f}")

    overflow_counts = []
    for factor in CAPACITY_FACTORS:
        capacity = int(token_count / expert_count * factor)
        accepted, dispatched = dispatch(choices, expert_count, capacity)
        overflow = token_count - sum(accepted)
        overflow_counts.append(overflow)
        assert accepted == [min(count, capacity) for count in demand]
        assert sum(dispatched) == sum(accepted)
        print(f"容量系数 {factor:.1f}｜每专家容量={capacity}｜接收={accepted}｜溢出={overflow}")
        if factor == 1.0:
            outputs = [
                gate_output(value, probabilities, expert_id, sent)
                for value, probabilities, expert_id, sent in zip(
                    range(1, token_count + 1), PROBABILITIES, choices, dispatched, strict=True
                )
            ]
            assert dispatched[:3] == [True, True, False]
            assert math.isclose(outputs[0], 2.4) and outputs[2] == 3
            print(f"简化残差输出｜首个被接收词元={outputs[0]:.4f}｜首个溢出词元={outputs[2]:.4f}")
    assert overflow_counts == [3, 2, 1, 0]

    model_width, expert_width = 512, 2048
    expert_parameters = 2 * model_width * expert_width
    print(f"专家 FFN 参数｜共 {expert_count * expert_parameters:,}｜每个接收的词元激活 {expert_parameters:,}")


if __name__ == "__main__":
    main()

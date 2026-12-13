"""Compare model/data allocations using the published Chinchilla loss fit."""

from math import isclose, log2
from platform import python_version

E, A, B = 1.69, 406.4, 410.7
ALPHA, BETA = 0.34, 0.28


def training_tokens(compute, parameters):
    return compute / (6 * parameters)


def estimated_loss(parameters, tokens):
    return E + A / parameters**ALPHA + B / tokens**BETA


def optimal_parameters(compute):
    scale = (ALPHA * A / (BETA * B)) ** (1 / (ALPHA + BETA))
    return scale * (compute / 6) ** (BETA / (ALPHA + BETA))


def main():
    print(f"Python {python_version()}｜标准库｜用论文公式估算损失")
    compute = 6e20
    print(f"固定预算 {compute:.1e} FLOPs")
    print("参数（十亿）｜训练词元（十亿）｜估算损失")
    for parameters in (250e6, 500e6, 1e9, 2e9, 4e9, optimal_parameters(compute)):
        tokens = training_tokens(compute, parameters)
        assert isclose(6 * parameters * tokens, compute)
        print(f"{parameters / 1e9:.3f}｜{tokens / 1e9:.3f}｜{estimated_loss(parameters, tokens):.4f}")

    print("预算（FLOPs）｜解析最优参数（十亿）｜最优训练词元（十亿）｜估算损失")
    grid = [2 ** (step / 100) for step in range(2400, 3801)]
    for budget in (compute, 4 * compute, 16 * compute):
        parameters = optimal_parameters(budget)
        tokens = training_tokens(budget, parameters)
        loss = estimated_loss(parameters, tokens)
        assert isclose(6 * parameters * tokens, budget)
        assert isclose(ALPHA * A / parameters**ALPHA, BETA * B / tokens**BETA)
        # Compare the closed form with an independent logarithmic grid.
        best = min(grid, key=lambda n: estimated_loss(n, training_tokens(budget, n)))
        assert abs(log2(best / parameters)) <= 0.01
        assert loss <= estimated_loss(best, training_tokens(budget, best))
        print(f"{budget:.1e}｜{parameters / 1e9:.3f}｜{tokens / 1e9:.3f}｜{loss:.4f}")

    print("三个预算均通过预算约束、边际平衡和 1,401 点网格对照。")


if __name__ == "__main__":
    main()

"""Compare full and low-rank updates on two synthetic linear targets."""

import platform

import numpy as np


SIZE = 8
SEED = 42
STEPS = 1200
RATE = 0.2


def rmse(actual, expected):
    return np.sqrt(np.mean((actual - expected) ** 2))


def fit_full(base, target):
    weight = base.copy()
    for _ in range(STEPS):
        weight -= RATE * (weight - target) / SIZE
    return weight


def fit_lora(base, target, rank):
    rng = np.random.default_rng(SEED)
    a = rng.normal(0, 0.2, (rank, SIZE))
    b = np.zeros((SIZE, rank))
    # We choose alpha = rank, making the usual alpha/r scale equal to one.
    for _ in range(STEPS):
        residual = (base + b @ a - target) / SIZE
        grad_a = b.T @ residual
        grad_b = residual @ a.T
        a -= RATE * grad_a
        b -= RATE * grad_b
    return a, b


def main():
    print(f"Python {platform.python_version()}｜NumPy {np.__version__}｜CPU")
    print(f"8×8 线性层｜种子 {SEED}｜全批 {STEPS} 步｜学习率 {RATE:g}｜α/r = 1")
    base = np.eye(SIZE)
    base.setflags(write=False)
    probe = np.arange(1, SIZE + 1, dtype=float) / SIZE
    for diagonal in ((3.0,), (3.0, 2.0)):
        target_update = np.diag(np.pad(diagonal, (0, SIZE - len(diagonal))))
        target = base + target_update
        singular_values = np.linalg.svd(target_update, compute_uv=False)
        print(f"目标更新秩 {len(diagonal)}｜冻结基线 RMSE {rmse(base, target):.6f}")
        print("方法｜训练参数｜更新秩｜拟合 RMSE｜可达 RMSE 下界")
        full = fit_full(base, target)
        assert rmse(full, target) < 1e-6
        print(f"全矩阵更新｜{full.size}｜{np.linalg.matrix_rank(full - base)}｜{rmse(full, target):.6f}｜0.000000")
        for rank in (1, 2):
            a, b = fit_lora(base, target, rank)
            update = b @ a
            merged = base + update
            separate_output = base @ probe + b @ (a @ probe)
            np.testing.assert_allclose(merged @ probe, separate_output, atol=1e-12, rtol=0)
            floor = np.linalg.norm(singular_values[rank:]) / SIZE
            error = rmse(merged, target)
            assert abs(error - floor) < 1e-6
            actual_rank = np.linalg.matrix_rank(update, tol=1e-8)
            assert actual_rank <= rank
            print(f"LoRA r={rank}｜{a.size + b.size}｜{actual_rank}｜{error:.6f}｜{floor:.6f}")
    print("基础矩阵全程只读，两种前向计算在 1e-12 容差内相同。")


if __name__ == "__main__":
    main()

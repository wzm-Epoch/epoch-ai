"""Compare dense and tiled online-softmax attention on the CPU."""

from math import sqrt
from platform import python_version

import numpy as np


SEED = 42
HEAD_DIM = 8
QUERY_TILE = 16
KEY_TILES = (7, 32)
CASES = ((17, 1.0), (65, 1.0), (129, 1.0), (33, 30.0))


def dense_attention(query, key, value, causal):
    scores = query @ key.T / sqrt(query.shape[1])
    if causal:
        future = np.triu_indices(len(query), k=1)
        scores[future] = -np.inf
    weights = np.exp(scores - scores.max(axis=1, keepdims=True))
    return (weights / weights.sum(axis=1, keepdims=True)) @ value


def tiled_attention(query, key, value, key_tile, causal):
    output = np.empty_like(value)
    scale = 1 / sqrt(query.shape[1])
    peak_scores = 0
    for start in range(0, len(query), QUERY_TILE):
        stop = min(start + QUERY_TILE, len(query))
        query_block = query[start:stop]
        query_rows = np.arange(start, stop)[:, None]
        row_max = np.full(stop - start, -np.inf)
        denominator = np.zeros(stop - start)
        numerator = np.zeros((stop - start, value.shape[1]))

        visible_end = stop if causal else len(key)
        for left in range(0, visible_end, key_tile):
            right = min(left + key_tile, visible_end)
            scores = (query_block @ key[left:right].T) * scale
            peak_scores = max(peak_scores, scores.size)
            if causal:
                scores[query_rows < np.arange(left, right)] = -np.inf

            new_max = np.maximum(row_max, scores.max(axis=1))
            previous_scale = np.exp(row_max - new_max)
            weights = np.exp(scores - new_max[:, None])
            denominator = previous_scale * denominator + weights.sum(axis=1)
            numerator = previous_scale[:, None] * numerator + weights @ value[left:right]
            row_max = new_max
        output[start:stop] = numerator / denominator[:, None]
    return output, peak_scores


def main():
    rng = np.random.default_rng(SEED)
    print(f"Python {python_version()}｜NumPy {np.__version__}｜CPU float64｜种子 {SEED}")
    print(f"单头自注意力｜头维度 {HEAD_DIM}｜查询块最多 {QUERY_TILE} 行")
    print("序列长度｜遮罩｜Q/K 放大倍数｜KV 块宽｜稠密分数元素｜最大分块分数元素｜最大绝对误差")
    runs = 0
    for length, scale in CASES:
        query, key, value = rng.standard_normal((3, length, HEAD_DIM))
        query *= scale
        key *= scale
        for causal in (False, True):
            baseline = dense_attention(query, key, value, causal)
            for key_tile in KEY_TILES:
                result, peak = tiled_attention(query, key, value, key_tile, causal)
                assert np.isfinite(result).all()
                np.testing.assert_allclose(result, baseline, atol=1e-10, rtol=0)
                error = np.max(np.abs(result - baseline))
                if causal:
                    np.testing.assert_array_equal(result[0], value[0])
                mask = "因果" if causal else "无"
                print(f"{length}｜{mask}｜{scale:g}｜{key_tile}｜{length ** 2}｜{peak}｜{error:.2e}")
                runs += 1
    # Independently check that changing future values leaves a causal prefix intact.
    changed = value.copy()
    changed[10:] += 100
    before, _ = tiled_attention(query, key, value, 7, causal=True)
    after, _ = tiled_attention(query, key, changed, 7, causal=True)
    np.testing.assert_array_equal(before[:10], after[:10])
    print(f"{runs} 组均在 1e-10 绝对容差内一致｜修改未来 V：前 10 个因果输出逐项不变")


if __name__ == "__main__":
    main()

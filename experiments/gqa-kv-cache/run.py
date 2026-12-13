"""Count KV cache bytes and check the semantics of sharing KV heads."""

from array import array
from math import exp, fsum, isclose, log
from platform import python_version


def cache_bytes(batch, layers, tokens, kv_heads, head_width, element_bytes):
    return 2 * batch * layers * tokens * kv_heads * head_width * element_bytes


def attend(query, history):
    scores = [query * key for key, _value in history]
    peak = max(scores)
    weights = [exp(score - peak) for score in scores]
    return fsum(weight * value for weight, (_key, value) in zip(weights, history, strict=True)) / fsum(weights)


def grouped_attention(queries, histories):
    queries_per_group = len(queries) // len(histories)
    return [attend(query, histories[index // queries_per_group]) for index, query in enumerate(queries)]


def main():
    print(f"Python {python_version()}｜标准库｜KV 缓存计算与共享头验证")
    print("配置：1 条序列，32 层，4,096 词元，32 个查询头，头维 128，2 字节/元素")
    for name, heads in (("MHA", 32), ("GQA-8", 8), ("MQA", 1)):
        size = cache_bytes(1, 32, 4096, heads, 128, 2)
        print(f"{name}｜{heads} 个 KV 头｜{size // (2**20):,} MiB")

    # Use zero-filled 16-bit slots to verify raw payload size in a small layout.
    print("小型缓存：1 条序列，2 层，16 词元，头维 4｜实际载荷")
    for heads in (4, 2, 1):
        keys = array("H", [0]) * (2 * 16 * heads * 4)
        values = array("H", [0]) * len(keys)
        actual = len(keys.tobytes()) + len(values.tobytes())
        assert keys.itemsize == 2
        assert actual == cache_bytes(1, 2, 16, heads, 4, 2)
        print(f"{heads} 个 KV 头｜{actual:,} 字节")

    half_log_three = log(3) / 2
    sample_histories = [[(half_log_three, 10), (-half_log_three, 30)],
                        [(half_log_three, 100), (-half_log_three, 300)]]
    outputs = grouped_attention([1, -1, 1, -1], sample_histories)
    assert all(isclose(actual, expected) for actual, expected in zip(outputs, (15, 25, 150, 250), strict=True))
    print("两组共享 K/V 的四个查询头输出：" + "｜".join(f"{value:.4f}" for value in outputs))

    queries = [1, -1, 0.5, -0.5]
    errors = []
    for heads in (1, 2, 4):
        for tokens in (2, 4, 7):
            histories = [[((token - group) / 2, 10 * group + token) for token in range(tokens)]
                         for group in range(heads)]
            expanded = [list(history) for history in histories for _ in range(len(queries) // heads)]
            reference = [attend(query, history) for query, history in zip(queries, expanded, strict=True)]
            shared = grouped_attention(queries, histories)
            errors.extend(abs(a - b) for a, b in zip(shared, reference, strict=True))
    assert max(errors) < 1e-12
    print(f"{len(errors)} 个查询头输出｜与显式逐头复制 K/V 的最大绝对差={max(errors):.3e}")


if __name__ == "__main__":
    main()

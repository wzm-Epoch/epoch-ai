"""Verify relative-position scores with two implementations of RoPE."""

from cmath import rect
from math import cos, fsum, hypot, pi, sin
from platform import python_version


def frequencies(dimension):
    return tuple(10000 ** (-2 * i / dimension) for i in range(dimension // 2))


def rotate(vector, position, rates):
    rotated = []
    for (x, y), rate in zip(zip(vector[::2], vector[1::2]), rates, strict=True):
        angle = position * rate
        c, s = cos(angle), sin(angle)
        rotated.extend((x * c - y * s, x * s + y * c))
    return rotated


def dot(left, right):
    return fsum(a * b for a, b in zip(left, right, strict=True))


def relative_score(query, key, offset, rates):
    query_pairs = [complex(x, y) for x, y in zip(query[::2], query[1::2])]
    key_pairs = [complex(x, y) for x, y in zip(key[::2], key[1::2])]
    return fsum(
        (q.conjugate() * k * rect(1, offset * rate)).real
        for q, k, rate in zip(query_pairs, key_pairs, rates, strict=True)
    )


def main():
    print(f"Python {python_version()}｜标准库｜RoPE 不变量检查")
    print("二维教学：q=(1,0)，k=(0,1)，每步旋转 π/2；原始点积为 0")
    for query_pos, key_pos in ((0, 1), (2, 3), (1, 0)):
        q = rotate((1, 0), query_pos, (pi / 2,))
        k = rotate((0, 1), key_pos, (pi / 2,))
        print(f"m={query_pos}｜n={key_pos}｜n−m={key_pos - query_pos}｜旋转后点积={dot(q, k):.4f}")

    errors = []
    norm_errors = []
    for dimension in (2, 4, 8, 64):
        rates = frequencies(dimension)
        query = [sin(i + 1) for i in range(dimension)]
        key = [cos(2 * i + 1) for i in range(dimension)]
        query_norm, key_norm = hypot(*query), hypot(*key)
        for query_pos, key_pos in ((0, 0), (0, 3), (5, 2), (9, 9), (16, 7)):
            expected = relative_score(query, key, key_pos - query_pos, rates)
            for shift in (0, 1, 37, 1024):
                q = rotate(query, query_pos + shift, rates)
                k = rotate(key, key_pos + shift, rates)
                errors.append(abs(dot(q, k) - expected))
                norm_errors.extend((abs(hypot(*q) - query_norm), abs(hypot(*k) - key_norm)))

    assert max(errors) < 1e-11
    assert max(norm_errors) < 1e-12
    print(f"{len(errors)} 组｜两种点积计算的最大绝对差={max(errors):.3e}｜最大范数误差={max(norm_errors):.3e}")


if __name__ == "__main__":
    main()

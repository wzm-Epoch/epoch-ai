"""Pack teaching NF4 weights and update rank-one adapters on a frozen base."""

import math
import platform


# NF4 levels in bitsandbytes 0.46.1, indexed by stored 4-bit code.
NF4 = (
    -1.0, -0.6961928009986877, -0.5250730514526367, -0.39491748809814453,
    -0.28444138169288635, -0.18477343022823334, -0.09105003625154495, 0.0,
    0.07958029955625534, 0.16093020141124725, 0.24611230194568634, 0.33791524171829224,
    0.44070982933044434, 0.5626170039176941, 0.7229568362236023, 1.0,
)
WEIGHT_BLOCKS = ((-2.0, -0.9, 0.3, 1.6), (1.2, -0.33, 0.12, 0.4))


def pack_block(weights):
    scale = max(abs(weight) for weight in weights)
    normalized = [weight / scale if scale else 0.0 for weight in weights]
    codes = [min(range(len(NF4)), key=lambda index: abs(NF4[index] - value)) for value in normalized]
    padded = codes + [0] if len(codes) % 2 else codes
    payload = bytes((high << 4) | low for high, low in zip(padded[::2], padded[1::2], strict=True))
    return scale, payload


def unpack_codes(payload, count):
    return tuple(code for byte in payload for code in (byte >> 4, byte & 0x0F))[:count]


def dot(left, right):
    return sum(a * b for a, b in zip(left, right, strict=True))


def mse(actual, expected):
    return sum((a - b) ** 2 for a, b in zip(actual, expected, strict=True)) / len(actual)


def forward(base, inputs, down, up):
    # Rank r=1 and alpha=1, so the adapter is B(Ax).
    hidden = dot(down, inputs)
    return tuple(value + up_weight * hidden for value, up_weight in zip(base, up, strict=True))


def adapter_step(base, inputs, target, down, up, learning_rate):
    prediction = forward(base, inputs, down, up)
    gradient_y = tuple(2 * (y - t) / len(target) for y, t in zip(prediction, target, strict=True))
    gradient_hidden = dot(gradient_y, up)
    hidden = dot(down, inputs)
    next_down = tuple(weight - learning_rate * gradient_hidden * x for weight, x in zip(down, inputs, strict=True))
    next_up = tuple(weight - learning_rate * g * hidden for weight, g in zip(up, gradient_y, strict=True))
    return next_down, next_up


def main():
    print(f"Python {platform.python_version()}｜标准库｜NF4 重建与冻结基座")
    packed_blocks = tuple(pack_block(block) for block in WEIGHT_BLOCKS)
    assert sum(len(payload) for _, payload in packed_blocks) == 4
    for length in (3, 4):
        zero_scale, zero_payload = pack_block((0.0,) * length)
        assert zero_scale == 0 and unpack_codes(zero_payload, length) == (7,) * length

    reconstructed = []
    for block_id, (weights, (scale, payload)) in enumerate(zip(WEIGHT_BLOCKS, packed_blocks, strict=True), 1):
        codes = unpack_codes(payload, len(weights))
        rebuilt = tuple(scale * NF4[code] for code in codes)
        reconstructed.append(rebuilt)
        print(f"块 {block_id}｜缩放={scale:.4f}｜索引={list(codes)}｜重建={[round(w, 6) for w in rebuilt]}")
    reconstruction_mse = sum(mse(rebuilt, weights) for rebuilt, weights in zip(reconstructed, WEIGHT_BLOCKS, strict=True)) / len(WEIGHT_BLOCKS)
    assert math.isclose(reconstructed[0][2], 2 * NF4[9])
    print(f"8 个权重｜4 字节 NF4 载荷｜重建 MSE={reconstruction_mse:.6f}")

    inputs = (1.0, -1.0, 2.0, 1.0)
    base = tuple(dot(row, inputs) for row in reconstructed)
    target = (base[0] + 1, base[1] - 0.5)
    down, up = (1.0, 0.0, 0.5, -0.5), (0.0, 0.0)
    initial_loss = mse(forward(base, inputs, down, up), target)
    first_down, first_up = adapter_step(base, inputs, target, down, up, learning_rate=0.2)
    first_loss = mse(forward(base, inputs, first_down, first_up), target)
    second_down, second_up = adapter_step(base, inputs, target, first_down, first_up, learning_rate=0.2)
    second_loss = mse(forward(base, inputs, second_down, second_up), target)
    assert first_down == down and first_up != up and second_down != first_down
    assert second_loss < first_loss < initial_loss
    assert packed_blocks == tuple(pack_block(block) for block in WEIGHT_BLOCKS)
    assert base == tuple(dot(row, inputs) for row in reconstructed)
    print(f"只更新 A/B｜拟合 MSE：{initial_loss:.8f} → {first_loss:.8f} → {second_loss:.8f}")

    width, rank = 4096, 16
    parameters = width ** 2
    weight_payload = parameters // 2
    full_scales = parameters // 64 * 4
    double_scales = parameters // 64 + parameters // (64 * 256) * 4
    adapter_bytes = 2 * width * rank * 2
    assert (weight_payload, full_scales, double_scales, adapter_bytes) == (8_388_608, 1_048_576, 266_240, 262_144)
    print(f"4096×4096｜权重载荷 {weight_payload:,} 字节｜FP32 缩放 {full_scales:,} 字节")
    print(f"双重量化缩放 {double_scales:,} 字节｜秩 {rank} BF16 适配器 {adapter_bytes:,} 字节")


if __name__ == "__main__":
    main()

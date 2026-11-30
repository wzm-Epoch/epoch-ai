"""Verify scaled dot-product attention and causal masking on three tokens."""

import numpy as np


def attention(query, key, value, *, causal=False):
    logits = (query @ key.T) / np.sqrt(key.shape[1])
    if causal:
        # Query and key rows represent the same sequence positions in this demo.
        future = np.triu(np.ones(logits.shape, dtype=bool), k=1)
        logits = np.where(future, -np.inf, logits)

    exponentials = np.exp(logits - logits.max(axis=1, keepdims=True))
    weights = exponentials / exponentials.sum(axis=1, keepdims=True)
    return weights, weights @ value


def main():
    query = key = np.array([[1., 0.], [0., 1.], [1., 1.]])
    value = np.array([[10.], [20.], [30.]])
    edited = value.copy()
    edited[2, 0] = 300.
    value_change = (edited - value)[2, 0]

    weights, output = attention(query, key, value)
    causal_weights, causal_output = attention(query, key, value, causal=True)
    _, edited_output = attention(query, key, edited)
    _, edited_causal_output = attention(query, key, edited, causal=True)

    np.testing.assert_allclose(weights.sum(axis=1), np.ones(len(query)))
    np.testing.assert_allclose(causal_weights.sum(axis=1), np.ones(len(query)))
    np.testing.assert_array_equal(np.triu(causal_weights, k=1), np.zeros_like(causal_weights))
    np.testing.assert_array_equal(edited_causal_output[:2], causal_output[:2])
    np.testing.assert_allclose(edited_output - output, value_change * weights[:, 2:3])
    np.testing.assert_allclose(edited_causal_output - causal_output, value_change * causal_weights[:, 2:3])

    np.set_printoptions(precision=6, floatmode="fixed")
    print("Unmasked weights:", weights, sep="\n")
    print("Causal weights:", causal_weights, sep="\n")
    print("Unmasked outputs:", output[:, 0])
    print("Causal outputs:", causal_output[:, 0])
    print("Unmasked output change:", (edited_output - output)[:, 0])
    print("Causal output change:", (edited_causal_output - causal_output)[:, 0])
    print("All attention checks passed.")


if __name__ == "__main__":
    main()

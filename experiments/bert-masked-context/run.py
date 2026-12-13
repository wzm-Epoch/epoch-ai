"""Compare two attention masks on the same synthetic masked-token task."""

from copy import deepcopy
from random import Random

import torch
from torch import nn


SEEDS = (17, 42, 73)
LENGTH = 7
MASK_POSITION = 3
RIGHT_POSITION = 5
MASK_TOKEN = 2
VOCAB_SIZE = 19
TRAIN_GROUPS = 512
TEST_GROUPS = 256
EPOCHS = 12
BATCH_SIZE = 64


def make_splits(seed):
    rng = Random(seed)
    # Sample distinct (left cue, four noise tokens) groups before splitting.
    groups = rng.sample(range(2 * 16**4), TRAIN_GROUPS + TEST_GROUPS)

    def encode(selected_groups):
        rows, labels = [], []
        for group in selected_groups:
            left = group % 2
            noise = [3 + (group // (2 * 16**i)) % 16 for i in range(4)]
            # Each prefix occurs with both labels, in matched right-cue pairs.
            for right in (0, 1):
                rows.append([noise[0], left, noise[1], MASK_TOKEN, noise[2], right, noise[3]])
                labels.append(left ^ right)
        return torch.tensor(rows), torch.tensor(labels)

    return encode(groups[:TRAIN_GROUPS]), encode(groups[TRAIN_GROUPS:])


class MaskedTokenModel(nn.Module):
    def __init__(self):
        super().__init__()
        width = 24
        self.token = nn.Embedding(VOCAB_SIZE, width)
        self.position = nn.Embedding(LENGTH, width)
        self.encoder = nn.TransformerEncoderLayer(
            d_model=width, nhead=2, dim_feedforward=48, dropout=0.0,
            activation="gelu", batch_first=True,
        )
        self.predict = nn.Linear(width, 2)

    def forward(self, tokens, attention_mask):
        embeddings = self.token(tokens) + self.position(torch.arange(LENGTH))
        encoded = self.encoder(embeddings, src_mask=attention_mask)
        return self.predict(encoded[:, MASK_POSITION])


def fit(model, training_data, orders, attention_mask):
    tokens, labels = training_data
    optimizer = torch.optim.AdamW(model.parameters(), lr=0.003)
    criterion = nn.CrossEntropyLoss()
    model.train()
    for order in orders:
        for indices in order.split(BATCH_SIZE):
            optimizer.zero_grad()
            loss = criterion(model(tokens[indices], attention_mask), labels[indices])
            loss.backward()
            optimizer.step()


@torch.inference_mode()
def evaluate(model, test_data, attention_mask):
    tokens, labels = test_data
    model.eval()
    logits = model(tokens, attention_mask)
    swapped = tokens.clone()
    swapped[:, RIGHT_POSITION] = 1 - swapped[:, RIGHT_POSITION]
    swapped_logits = model(swapped, attention_mask)
    correct = (logits.argmax(dim=1) == labels).sum().item()
    flips = (logits.argmax(dim=1) != swapped_logits.argmax(dim=1)).sum().item()
    return correct, flips, (logits - swapped_logits).abs().max().item()


def run_pair(seed):
    training_data, test_data = make_splits(seed)
    torch.manual_seed(seed)
    bidirectional = MaskedTokenModel()
    causal = deepcopy(bidirectional)
    causal_mask = torch.ones(LENGTH, LENGTH, dtype=torch.bool).triu(diagonal=1)
    shuffle = torch.Generator().manual_seed(seed + 1000)
    orders = [torch.randperm(len(training_data[1]), generator=shuffle) for _ in range(EPOCHS)]
    fit(bidirectional, training_data, orders, None)
    fit(causal, training_data, orders, causal_mask)
    bidirectional_correct, bidirectional_flips, _ = evaluate(bidirectional, test_data, None)
    causal_correct, causal_flips, causal_max_change = evaluate(causal, test_data, causal_mask)
    if causal_max_change > 1e-6 or causal_flips or causal_correct != TEST_GROUPS:
        raise RuntimeError("因果检查失败：右侧干预改变了遮盖位置，或配对测试结果异常。")
    return bidirectional_correct, causal_correct, bidirectional_flips, causal_flips


def main():
    torch.set_num_threads(1)
    torch.use_deterministic_algorithms(True)
    # Both branches use the same unfused encoder path for the comparison.
    torch.backends.mha.set_fastpath_enabled(False)
    train_size, test_size = 2 * TRAIN_GROUPS, 2 * TEST_GROUPS
    print(f"PyTorch {torch.__version__}，CPU 单线程")
    print(f"每种子：训练 {train_size} 条，独立配对测试 {test_size} 条，训练 {EPOCHS} 轮")
    results = []
    for seed in SEEDS:
        result = run_pair(seed)
        results.append(result)
        bidirectional, causal, bidirectional_flips, causal_flips = result
        print(
            f"种子 {seed}｜双向 {bidirectional}/{test_size}｜因果 {causal}/{test_size}"
            f"｜翻转右侧线索后预测改变：双向 {bidirectional_flips}，因果 {causal_flips}"
        )

    total = len(SEEDS) * test_size
    bidirectional_total = sum(result[0] for result in results)
    causal_total = sum(result[1] for result in results)
    print(f"三次等权平均｜双向 {bidirectional_total / total:.2%}｜因果 {causal_total / total:.2%}")
    print("因果检查通过：翻转右侧线索，遮盖位置的两个输出分数在容差内保持不变。")


if __name__ == "__main__":
    main()

"""Compare language-model pretraining and training from scratch on synthetic data."""

from copy import deepcopy

import torch
from torch import nn
from torch.nn import functional as F


VOCAB_SIZE = 8
EXTRACT = VOCAB_SIZE
SEQUENCE_LENGTH = 9
SEEDS = (17, 42, 73)


class TinyDecoder(nn.Module):
    def __init__(self):
        super().__init__()
        width = 24
        self.tokens = nn.Embedding(VOCAB_SIZE + 1, width)
        self.positions = nn.Embedding(SEQUENCE_LENGTH + 1, width)
        # Use the self-attention block with a causal mask and no cross-attention.
        self.block = nn.TransformerEncoderLayer(
            width, 2, dim_feedforward=48, dropout=0.0, activation="gelu", batch_first=True,
        )
        self.language = nn.Linear(width, VOCAB_SIZE)
        self.classifier = nn.Linear(width, 2)
        mask = torch.ones(SEQUENCE_LENGTH + 1, SEQUENCE_LENGTH + 1, dtype=torch.bool)
        self.register_buffer("causal_mask", mask.triu(diagonal=1))

    def forward(self, tokens):
        length = tokens.size(1)
        hidden = self.tokens(tokens) + self.positions(torch.arange(length))
        return self.block(hidden, src_mask=self.causal_mask[:length, :length])

    def classify(self, sequences):
        extract = sequences.new_full((len(sequences), 1), EXTRACT)
        return self.classifier(self(torch.cat((sequences, extract), dim=1))[:, -1])


def make_splits(seed):
    generator = torch.Generator().manual_seed(seed)
    seen = set()

    def sample(count):
        rows, labels = [], []
        while len(rows) < count:
            label = len(rows) % 2
            group = torch.where(torch.rand(SEQUENCE_LENGTH, generator=generator) < 0.8, label, 1 - label)
            tokens = tuple((4 * group + torch.randint(4, (SEQUENCE_LENGTH,), generator=generator)).tolist())
            if tokens not in seen:
                seen.add(tokens)
                rows.append(tokens)
                labels.append(label)
        return torch.tensor(rows), torch.tensor(labels)

    source, _ = sample(1024)
    return source, sample(48), sample(512)


def update(loss, optimizer):
    optimizer.zero_grad()
    loss.backward()
    optimizer.step()


def pretrain(model, source, seed):
    optimizer = torch.optim.AdamW(model.parameters(), lr=0.003)
    generator = torch.Generator().manual_seed(seed)
    epoch_losses = []
    for _ in range(8):
        total = 0.0
        for indices in torch.randperm(len(source), generator=generator).split(64):
            tokens = source[indices]
            logits = model.language(model(tokens[:, :-1]))
            loss = F.cross_entropy(logits.flatten(0, 1), tokens[:, 1:].reshape(-1))
            update(loss, optimizer)
            total += loss.item() * len(indices)
        epoch_losses.append(total / len(source))
    return epoch_losses[0], epoch_losses[-1]


def fine_tune(model, samples, seed):
    sequences, labels = samples
    optimizer = torch.optim.AdamW(model.parameters(), lr=0.003)
    generator = torch.Generator().manual_seed(seed)
    for _ in range(4):
        for indices in torch.randperm(len(sequences), generator=generator).split(16):
            loss = F.cross_entropy(model.classify(sequences[indices]), labels[indices])
            update(loss, optimizer)


@torch.no_grad()
def score(model, samples):
    model.eval()
    sequences, labels = samples
    return int((model.classify(sequences).argmax(dim=-1) == labels).sum().item())


@torch.no_grad()
def check_mask(model, example):
    model.eval()
    edited = example.clone()
    edited[:, -1] = (edited[:, -1] + 1) % VOCAB_SIZE
    torch.testing.assert_close(model(example)[:, :-1], model(edited)[:, :-1])
    model.train()


def main():
    torch.set_num_threads(1)
    torch.use_deterministic_algorithms(True)
    print(f"PyTorch {torch.__version__}，CPU 单线程")
    print("每种种子：预训练 1024 条，分类训练 48 条，独立分类测试 512 条")
    results = []
    for seed in SEEDS:
        torch.manual_seed(seed)
        source, train, test = make_splits(seed)
        pretrained = TinyDecoder()
        scratch = deepcopy(pretrained)
        check_mask(pretrained, source[:2])
        first, last = pretrain(pretrained, source, seed)
        fine_tune(pretrained, train, seed)
        fine_tune(scratch, train, seed)
        transferred, baseline = score(pretrained, test), score(scratch, test)
        results.append((transferred, baseline))
        print(
            f"种子 {seed}｜语言模型训练损失 {first:.4f} → {last:.4f}"
            f"｜预训练后微调 {transferred}/512｜从头训练 {baseline}/512"
        )
    total = 512 * len(SEEDS)
    transferred = sum(pair[0] for pair in results)
    baseline = sum(pair[1] for pair in results)
    print(f"三次等权平均｜预训练后微调 {transferred / total:.2%}｜从头训练 {baseline / total:.2%}")
    print("因果掩码检查通过：修改最后一个词元，前面位置的表示保持不变。")


if __name__ == "__main__":
    main()

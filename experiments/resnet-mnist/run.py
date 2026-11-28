"""Compare plain and residual MNIST models at two depths on CPU."""
import argparse
from copy import deepcopy
from pathlib import Path
from time import perf_counter

import torch
from torch import nn
from torch.utils.data import DataLoader, Subset
from torchvision import datasets, transforms


class Block(nn.Module):
    def __init__(self, channels, use_residual=False):
        super().__init__()
        self.use_residual = use_residual
        self.branch = nn.Sequential(
            nn.Conv2d(channels, channels, 3, padding=1, bias=False),
            nn.BatchNorm2d(channels),
            nn.ReLU(),
            nn.Conv2d(channels, channels, 3, padding=1, bias=False),
            nn.BatchNorm2d(channels),
        )
        self.relu = nn.ReLU()

    def forward(self, x):
        output = self.branch(x)
        return self.relu(output + x if self.use_residual else output)


class SmallNet(nn.Module):
    def __init__(self, blocks):
        super().__init__()
        channels = 16
        self.stem = nn.Sequential(
            nn.Conv2d(1, channels, 3, padding=1, bias=False),
            nn.BatchNorm2d(channels),
            nn.ReLU(),
            nn.MaxPool2d(2),
        )
        self.blocks = nn.Sequential(*(Block(channels) for _ in range(blocks)))
        self.head = nn.Sequential(nn.AdaptiveAvgPool2d(1), nn.Flatten(), nn.Linear(channels, 10))

    def forward(self, x):
        return self.head(self.blocks(self.stem(x)))


def fixed_subset(dataset, count, seed):
    indices = torch.randperm(len(dataset), generator=torch.Generator().manual_seed(seed))
    return Subset(dataset, indices[:count].tolist())


def train_and_evaluate(model, train, test_loader, epochs, seed):
    train_loader = DataLoader(
        train, batch_size=128, shuffle=True, generator=torch.Generator().manual_seed(seed),
    )
    optimizer = torch.optim.SGD(model.parameters(), lr=0.01, momentum=0.9)
    criterion = nn.CrossEntropyLoss()
    for epoch in range(1, epochs + 1):
        model.train()
        loss_total = 0.0
        correct = 0
        for images, labels in train_loader:
            optimizer.zero_grad()
            logits = model(images)
            loss = criterion(logits, labels)
            loss.backward()
            optimizer.step()
            loss_total += loss.item() * labels.size(0)
            correct += (logits.argmax(dim=1) == labels).sum().item()
        print(f"epoch={epoch} train_loss={loss_total / len(train):.5f} train_accuracy={correct / len(train):.6f}")

    model.eval()
    with torch.no_grad():
        correct = sum((model(images).argmax(dim=1) == labels).sum().item() for images, labels in test_loader)
    size = len(test_loader.dataset)
    print(f"test_accuracy={correct / size:.6f} ({correct}/{size}) parameters={sum(p.numel() for p in model.parameters())}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--quick", action="store_true", help="2 epochs on fixed 2,048/1,024 subsets")
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--data-dir", type=Path, default=Path(__file__).resolve().parents[1] / "data")
    args = parser.parse_args()

    started = perf_counter()
    torch.set_num_threads(2)
    transform = transforms.ToTensor()
    train_full = datasets.MNIST(args.data_dir, train=True, download=True, transform=transform)
    test_full = datasets.MNIST(args.data_dir, train=False, download=True, transform=transform)
    epochs = 2 if args.quick else 5
    train = fixed_subset(train_full, 2048 if args.quick else 10000, args.seed)
    test = fixed_subset(test_full, 1024, args.seed) if args.quick else test_full
    test_loader = DataLoader(test, batch_size=256)
    print(f"device=cpu seed={args.seed} train={len(train)} test={len(test)} epochs={epochs}")

    for blocks in (2, 8):
        torch.manual_seed(args.seed)
        plain = SmallNet(blocks)
        residual = deepcopy(plain)
        for block in residual.blocks:
            block.use_residual = True
        for name, model in (("plain", plain), ("residual", residual)):
            print(f"model={name} weighted_layers={2 * blocks + 2}")
            train_and_evaluate(model, train, test_loader, epochs, args.seed)
    print(f"elapsed_seconds={perf_counter() - started:.2f}")


if __name__ == "__main__":
    main()

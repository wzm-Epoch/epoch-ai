"""Compare the study's modern LeNet-style CNN and MLP on MNIST."""
import argparse
from pathlib import Path
from time import perf_counter

import torch
from torch import nn
from torch.utils.data import DataLoader, Subset
from torchvision import datasets, transforms


class LeNet(nn.Module):
    def __init__(self):
        super().__init__()
        self.features = nn.Sequential(
            nn.Conv2d(1, 6, kernel_size=5), nn.ReLU(), nn.MaxPool2d(2),
            nn.Conv2d(6, 16, kernel_size=5), nn.ReLU(), nn.MaxPool2d(2),
        )
        self.classifier = nn.Sequential(
            nn.Flatten(), nn.Linear(16 * 4 * 4, 120), nn.ReLU(),
            nn.Linear(120, 84), nn.ReLU(), nn.Linear(84, 10),
        )

    def forward(self, images):
        return self.classifier(self.features(images))


def mlp():
    return nn.Sequential(
        nn.Flatten(), nn.Linear(28 * 28, 128), nn.ReLU(),
        nn.Linear(128, 64), nn.ReLU(), nn.Linear(64, 10),
    )


def subset(dataset, size, seed):
    indices = torch.randperm(len(dataset), generator=torch.Generator().manual_seed(seed))
    return Subset(dataset, indices[:size].tolist())


def evaluate(build_model, train_data, test_data, epochs, seed):
    # Reuse the same training sample order for the two models.
    torch.manual_seed(seed)
    model = build_model()
    train_loader = DataLoader(
        train_data, batch_size=128, shuffle=True,
        generator=torch.Generator().manual_seed(seed),
    )
    test_loader = DataLoader(test_data, batch_size=256)
    optimizer = torch.optim.Adam(model.parameters(), lr=0.001)
    criterion = nn.CrossEntropyLoss()

    for epoch in range(1, epochs + 1):
        model.train()
        total_loss = 0.0
        for images, labels in train_loader:
            optimizer.zero_grad()
            loss = criterion(model(images), labels)
            loss.backward()
            optimizer.step()
            total_loss += loss.item() * labels.size(0)
        print(f"epoch={epoch} train_loss={total_loss / len(train_data):.5f}")

    model.eval()
    with torch.no_grad():
        correct = sum(
            (model(images).argmax(dim=1) == labels).sum().item()
            for images, labels in test_loader
        )
    accuracy = correct / len(test_data)
    parameters = sum(value.numel() for value in model.parameters())
    print(f"test_accuracy={accuracy:.6f} ({correct}/{len(test_data)}) parameters={parameters}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--quick", action="store_true", help="2 epochs on fixed 4096/1024 subsets")
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--data-dir", type=Path, default=Path(__file__).resolve().parents[1] / "data")
    args = parser.parse_args()

    started = perf_counter()
    torch.set_num_threads(2)
    transform = transforms.ToTensor()
    train = datasets.MNIST(args.data_dir, train=True, download=True, transform=transform)
    test = datasets.MNIST(args.data_dir, train=False, download=True, transform=transform)
    epochs = 2 if args.quick else 3
    if args.quick:
        train = subset(train, 4096, args.seed)
        test = subset(test, 1024, args.seed)

    print(f"device=cpu seed={args.seed} train={len(train)} test={len(test)} epochs={epochs}")
    for name, build_model in (("LeNet", LeNet), ("MLP", mlp)):
        print(f"model={name}")
        evaluate(build_model, train, test, epochs, args.seed)
    print(f"elapsed_seconds={perf_counter() - started:.2f}")


if __name__ == "__main__":
    main()

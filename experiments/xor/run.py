import numpy as np

# 固定随机种子
np.random.seed(42)

# XOR 数据集
X = np.array([
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 1]
], dtype=float)

y = np.array([
    [0],
    [1],
    [1],
    [0]
], dtype=float)

# Sigmoid 激活函数
def sigmoid(z):
    return 1 / (1 + np.exp(-z))

# 网络结构：2 -> 4 -> 1
W1 = np.random.randn(2, 4) * 0.5
b1 = np.zeros((1, 4))

W2 = np.random.randn(4, 1) * 0.5
b2 = np.zeros((1, 1))

learning_rate = 1.0
epochs = 20000
m = len(X)

for epoch in range(epochs):

    # ---------- 前向传播 ----------

    z1 = X @ W1 + b1
    a1 = sigmoid(z1)

    z2 = a1 @ W2 + b2
    y_pred = sigmoid(z2)

    # 平均平方误差
    loss = np.mean((y_pred - y) ** 2) / 2

    # ---------- 反向传播 ----------

    # 输出层误差信号
    delta2 = (
        (y_pred - y)
        * y_pred
        * (1 - y_pred)
    )

    # 输出层梯度
    dW2 = a1.T @ delta2 / m
    db2 = np.mean(delta2, axis=0, keepdims=True)

    # 隐藏层误差信号
    delta1 = (
        (delta2 @ W2.T)
        * a1
        * (1 - a1)
    )

    # 隐藏层梯度
    dW1 = X.T @ delta1 / m
    db1 = np.mean(delta1, axis=0, keepdims=True)

    # ---------- 参数更新 ----------

    W1 -= learning_rate * dW1
    b1 -= learning_rate * db1

    W2 -= learning_rate * dW2
    b2 -= learning_rate * db2

    if epoch % 2000 == 0:
        print(f"Epoch {epoch}, Loss: {loss:.6f}")

# 最终预测
a1 = sigmoid(X @ W1 + b1)
y_pred = sigmoid(a1 @ W2 + b2)

print("\n预测概率：")
print(y_pred)

print("\n预测类别：")
print((y_pred >= 0.5).astype(int))

print("\n真实标签：")
print(y.astype(int))

import { expect, test } from "@playwright/test";

test("三期六个交互演示可键盘操作、计算和重置", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/papers/machine-learning/#prerequisites");
  const base = page.getByRole("region", { name: "准确率为何会误导" });
  const count = base.getByRole("slider", { name: "垃圾邮件数量" });
  await count.focus();
  await count.press("ArrowRight");
  await expect(base.getByText("94.0%", { exact: true })).toBeVisible();
  await base.getByRole("button", { name: "重置" }).click();
  await expect(count).toHaveValue("5");
  const thresholds = page.getByRole("region", { name: "移动垃圾邮件判定阈值" });
  await thresholds.getByRole("slider").press("End");
  await expect(thresholds.getByText("未定义", { exact: true })).toBeVisible();

  await page.goto("/papers/backpropagation/#motivation");
  const xor = page.getByRole("region", { name: "用两个 ReLU 表示 XOR" });
  await xor.getByRole("slider", { name: "输入 x₂" }).press("End");
  await expect(xor.locator("dd").last()).toHaveText("0");
  const gradient = page.getByRole("region", { name: "逐层看梯度与一次参数更新" });
  await gradient.getByRole("slider", { name: "学习率" }).press("ArrowRight");
  await expect(gradient.locator("dd").last()).toHaveText("0.0008");

  await page.goto("/papers/lenet/#method");
  const window = page.getByRole("region", { name: "移动卷积窗口，手算互相关" });
  await window.getByRole("slider", { name: "窗口起始列" }).press("End");
  await expect(window.locator("dd").last()).toHaveText("0");
  await expect(window.locator(".lesson-demo-grid .selected")).toHaveCount(4);
  const shape = page.getByRole("region", { name: "卷积输出尺寸和参数量" });
  await shape.getByRole("slider", { name: "步幅" }).press("ArrowRight");
  await expect(shape.getByText("6 × 14 × 14", { exact: true })).toBeVisible();
  await expect(shape.getByText("156", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("ResNet 可直接打开，演示和实测记录正常", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  expect((await page.goto("/papers/resnet/"))?.status()).toBe(200);
  const gradients = page.getByRole("region", { name: "多层梯度如何缩放" });
  await expect(gradients.getByText("0.0625", { exact: true })).toBeVisible();
  await gradients.getByRole("slider", { name: "层数" }).press("ArrowRight");
  await expect(gradients.getByText("0.03125", { exact: true })).toBeVisible();
  const mapping = page.getByRole("region", { name: "把预测拆成输入与修正量" });
  await mapping.getByRole("slider", { name: "目标输出" }).press("ArrowRight");
  await expect(mapping.locator("dd").nth(1)).toHaveText("3");
  const comparison = page.getByRole("figure", { name: "普通网络与残差网络的 ImageNet 验证误差" });
  await comparison.getByRole("button", { name: "查看交互图表" }).click();
  await expect(comparison.locator(".recharts-surface").first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await page.goto("/experiments/resnet-mnist/");
  await expect(page.getByText(/test_accuracy=0\.115234 \(118\/1024\)/)).toBeVisible();
});


test("Transformer 的未来值只改变可见它的输出", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  expect((await page.goto("/papers/transformer/#method"))?.status()).toBe(200);

  const attention = page.getByRole("region", { name: "从 Q、K、V 手算一个输出" });
  await expect(attention.getByText("22.0334", { exact: true })).toBeVisible();
  await attention.getByRole("slider", { name: "第三个值" }).press("End");
  await expect(attention.getByText("130.3336", { exact: true })).toBeVisible();
  await expect(attention.getByText("0.1978，0.4011，0.4011", { exact: true })).toBeVisible();

  const causal = page.getByRole("region", { name: "用因果掩码屏蔽未来位置" });
  await causal.getByRole("slider", { name: "第三个值" }).press("End");
  await expect(causal.locator("dd")).toHaveText(["0.3302，0.6698，0.0000", "130.3336", "16.6976"]);
  await causal.getByRole("slider", { name: "查询位置" }).press("End");
  await expect(causal.locator("dd").last()).toHaveText("158.4946");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});


test("GPT-1 用当前位置预测下一词元，辅助损失可独立调整", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  expect((await page.goto("/papers/gpt-1/#method"))?.status()).toBe(200);
  await expect(page.getByRole("link", { name: "阅读论文中文对照版" })).toHaveAttribute("href", "https://agidaily.cc/papers/gpt-1");

  const shift = page.getByRole("region", { name: "移动下一词元预测位置" });
  await expect(shift.locator("dd")).toHaveText(["我｜想", "想", "学"]);
  await shift.getByRole("slider", { name: "预测位置" }).press("ArrowRight");
  await expect(shift.locator("dd")).toHaveText(["我｜想｜学", "学", "机器"]);

  const loss = page.getByRole("region", { name: "改变微调时的辅助损失权重" });
  await expect(loss.locator("dd")).toHaveText(["0.2231", "0.3466", "0.5697"]);
  await loss.getByRole("slider", { name: "语言模型权重" }).press("Home");
  await expect(loss.locator("dd")).toHaveText(["0.2231", "0.0000", "0.2231"]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  await page.goto("/experiments/gpt1-transfer/");
  await expect(page.getByText(/三次等权平均.*90\.82%/)).toBeVisible();
});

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

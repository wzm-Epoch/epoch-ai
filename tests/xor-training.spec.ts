import { expect, test } from "@playwright/test";

test("XOR 网页训练与两组 NumPy 基准一致", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/experiments/xor/");
  const trainer = page.getByRole("region", { name: "网页训练" });
  const learningRate = trainer.getByLabel("学习率");
  const epochs = trainer.getByLabel("训练轮数");
  const start = trainer.getByRole("button", { name: "运行训练" });
  const result = trainer.getByRole("region", { name: "本次运行结果" });
  const predictions = result.getByRole("table", { name: "四条 XOR 样本的预测" }).locator("tbody tr td:nth-child(3)");

  await expect(learningRate).toHaveValue("1.0");
  await expect(epochs).toHaveValue("20000");
  await start.click();
  await expect(result.getByText("0.00013261", { exact: true })).toBeVisible();
  await expect(result.getByText("4 / 4", { exact: true })).toBeVisible();
  await expect(predictions).toHaveText(["0", "1", "1", "0"]);
  await expect(result.locator(".recharts-line-curve")).toBeVisible();

  await page.setViewportSize({ width: 360, height: 800 });
  await epochs.fill("1000");
  await expect(result.locator(".work-facts").getByText("20000", { exact: true })).toBeVisible();
  await start.press("Enter");
  await expect(result.getByText("0.12482986", { exact: true })).toBeVisible();
  await expect(result.getByText("2 / 4", { exact: true })).toBeVisible();
  await expect(predictions).toHaveText(["0", "1", "0", "1"]);
  await expect(result.locator(".recharts-line-curve")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  await result.getByRole("button", { name: "复制本次结果" }).click();
  await expect(result.getByText("已复制，可粘贴到「我的运行记录」。")).toBeVisible();
  const summary = (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, "\n");
  expect(summary).toContain("训练 1000 轮");
  expect(summary).toContain("最终半均方误差 0.12482986");
  await page.getByLabel("实际结果").fill(summary);
  await page.getByRole("button", { name: "保存实验记录" }).click();
  await expect(page.getByText("实验记录已保存到学习档案。")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("实际结果")).toHaveValue(summary);

  await learningRate.fill("0.5");
  await epochs.fill("1000");
  await start.click();
  await expect(result.locator(".work-facts").getByText("0.5", { exact: true })).toBeVisible();
  await expect(result.getByText("0.12498815", { exact: true })).toBeVisible();

  await learningRate.fill("0");
  await start.click();
  await expect(trainer.locator("form").getByRole("status")).toHaveText("学习率须为有限正数。");
  await trainer.getByRole("button", { name: "恢复默认" }).click();
  await expect(learningRate).toHaveValue("1.0");
  await expect(epochs).toHaveValue("20000");
});

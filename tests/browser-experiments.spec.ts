import { expect, test } from "@playwright/test";
import { browserCases } from "./browser-experiment-cases.mjs";

for (const [id, input, first, second] of browserCases) {
  test(id + " 网页运行符合基准，调参后重新计算", async ({ page }) => {
    await page.goto("/experiments/" + id + "/");
    const panel = page.getByRole("region", { name: "网页实验", exact: true });
    const result = panel.getByRole("region", { name: "本次运行结果" });
    const run = panel.getByRole("button", { name: "运行实验", exact: true });
    const output = result.locator('dl[aria-label="计算结果"] dd');
    await expect(result).toHaveCount(0);
    await run.click();
    await expect(output).toHaveText(first);
    await panel.getByRole("spinbutton", { name: input[0], exact: true }).fill(String(input[1]));
    await expect(output).toHaveText(first);
    await run.click();
    await expect(output).toHaveText(second);
  });
}

test("网页参数校验、恢复默认和结果复制", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/experiments/gqa-kv-cache/");
  const panel = page.getByRole("region", { name: "网页实验", exact: true });
  const input = panel.getByRole("spinbutton", { name: "序列词元数" });
  const result = panel.getByRole("region", { name: "本次运行结果" });
  await input.fill("0");
  await panel.getByRole("button", { name: "运行实验", exact: true }).click();
  await expect(result).toHaveCount(0);
  expect(await input.evaluate((element: HTMLInputElement) => element.validity.rangeUnderflow)).toBe(true);
  await panel.getByRole("button", { name: "恢复默认" }).click();
  await expect(input).toHaveValue("4096");
  await panel.getByRole("button", { name: "运行实验", exact: true }).click();
  await result.getByRole("button", { name: "复制本次结果" }).click();
  await expect(result.getByText("已复制，可粘贴到「我的运行记录」。")).toBeVisible();
  const summary = await page.evaluate(() => navigator.clipboard.readText());
  expect(summary).toContain("序列词元数 4096");
  expect(summary).toContain("2048 MiB");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

import { expect, test } from "@playwright/test";

const pages = [
  ["machine-learning", "机器学习基础与泛化"],
  ["backpropagation", "反向传播"],
  ["lenet", "LeNet 与卷积神经网络"],
] as const;

test("首次入口、筛选、三期直达、图表和 404", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /读懂 AI/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "开始第 01 期" })).toHaveAttribute("href", "/papers/machine-learning/");
  const reading = page.getByRole("region", { name: "论文研读" });
  await expect(reading.getByRole("heading", { level: 3 })).toHaveText(pages.map(([, title]) => title));
  await expect(reading.getByRole("link", { name: "浏览论文库" })).toHaveAttribute("href", "/papers/");
  await page.screenshot({ path: testInfo.outputPath("首页-桌面.png") });
  await page.getByRole("link", { name: "开始第 01 期" }).click();
  await expect(page.getByRole("heading", { name: pages[0][1], exact: true })).toBeVisible();
  await page.goto("/papers/");
  const catalogStatus = page.getByRole("status");
  await expect(catalogStatus).toHaveText(/共 \d+ 篇论文/);
  const fullCount = await catalogStatus.innerText();
  await page.getByRole("searchbox").fill("LeNet 与卷积神经网络");
  await expect(page.getByRole("status")).toHaveText("共 1 篇论文");
  await page.getByLabel("按难度筛选").selectOption("1");
  await expect(page.getByRole("heading", { name: "没有符合条件的论文" })).toBeVisible();
  await page.getByRole("button", { name: "清除筛选" }).click();
  await expect(catalogStatus).toHaveText(fullCount);
  for (const [slug, title] of pages) {
    const response = await page.goto("/papers/" + slug + "/");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
    await expect(page.locator(".reading-section-head")).toHaveCount(10);
    await expect(page.locator("math").first()).toBeAttached();
    await expect(page.getByRole("link", { name: "阅读原文" })).toHaveAttribute("href", /^https:\/\//);
  }
  await page.getByRole("link", { name: /实验与结果/ }).click();
  await expect(page.getByRole("table", { name: "MNIST 测试错误率" })).toBeVisible();
  const chart = page.getByRole("button", { name: "查看交互图表" });
  await chart.click();
  await expect(page.locator(".recharts-surface").first()).toBeVisible();
  await page.getByRole("button", { name: "收起交互图表" }).click();
  for (const route of ["/papers/draft-only/", "/quiz/unknown/", "/experiments/unknown/"]) {
    expect((await page.goto(route))?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "没有找到这个页面" })).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test("阅读恢复、实验下载与保存、自测判分、备份往返和坏文件保护", async ({ page }) => {
  await page.goto("/papers/machine-learning/#method");
  await page.getByRole("button", { name: "核心方法与公式 标为已读" }).click();
  await expect(page.getByRole("button", { name: "核心方法与公式 已读" })).toBeDisabled();
  await page.goto("/");
  await expect(page.getByRole("link", { name: "继续学习" })).toHaveAttribute("href", "/papers/machine-learning/#method");
  await page.goto("/papers/machine-learning/");
  await expect(page.getByRole("link", { name: /核心方法与公式/ }).first()).toHaveAttribute("aria-current", "location");
  await expect.poll(() => page.locator("#method").evaluate((element) => element.getBoundingClientRect().top)).toBeLessThan(170);

  await page.goto("/experiments/tree-depth/");
  const [sourceDownload] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "下载 Python 文件" }).click()]);
  expect(sourceDownload.suggestedFilename()).toBe("run.py");
  await expect(page.getByText(/已运行 ·/)).toBeVisible();
  await page.getByLabel("运行状态").selectOption("done");
  await page.getByLabel("观察笔记").fill("深度达到 3 时测试准确率最高。");
  await page.getByLabel("实际结果").fill("0.939");
  await page.getByRole("button", { name: "保存实验记录" }).click();
  await expect(page.getByRole("status")).toHaveText("实验记录已保存到学习档案。");
  await page.reload();
  await expect(page.getByLabel("实际结果")).toHaveValue("0.939");

  await page.goto("/quiz/machine-learning/");
  await page.getByRole("button", { name: "提交自测" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("请为每道客观题至少选择一个答案。");
  await page.getByRole("radio", { name: "用独立测试集评估最终模型" }).check();
  await page.getByRole("checkbox", { name: "表示", exact: true }).check();
  await page.getByRole("button", { name: "提交自测" }).click();
  await expect(page.getByRole("heading", { name: "客观题得分 1 / 2" })).toBeVisible();
  await expect(page.getByText("答错了", { exact: true })).toBeVisible();

  await page.getByRole("link", { name: "打开学习档案", exact: true }).click();
  await expect(page.getByText("1/10 节", { exact: true })).toBeVisible();
  await expect(page.getByText("已完成", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "回到原章节" })).toHaveAttribute("href", "/papers/machine-learning/#method");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "导出 JSON" }).click()]);
  expect(download.suggestedFilename()).toBe("epoch-ai-progress.json");
  const backupPath = await download.path();
  expect(backupPath).toBeTruthy();

  const file = page.locator('input[type="file"]');
  await file.setInputFiles({ name: "bad.json", mimeType: "application/json", buffer: Buffer.from("{ invalid") });
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("档案不是有效的 JSON。");
  await expect(page.getByText("1 / 2", { exact: true })).toBeVisible();

  const rows = page.locator("section").filter({ has: page.getByRole("heading", { name: "阅读进度" }) }).getByRole("listitem");
  const paperCount = await rows.locator("progress").count();
  expect(paperCount).toBeGreaterThanOrEqual(pages.length);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(rows.getByText("0/10 节", { exact: true })).toHaveCount(paperCount);
  await file.setInputFiles(backupPath!);
  await expect(page.getByRole("region", { name: "备份预览" })).toBeVisible();
  await page.getByRole("button", { name: "确认恢复" }).click();
  await expect(page.getByRole("status")).toHaveText("备份已恢复。");
  await page.reload();
  await expect(page.getByText("1 / 2", { exact: true })).toBeVisible();
  await expect(page.getByText("1/10 节", { exact: true })).toBeVisible();
});

test("跨标签页连续保存与损坏档案处理", async ({ context, page }) => {
  const second = await context.newPage();
  await page.goto("/progress/");
  await second.goto("/papers/backpropagation/#method");
  await second.getByRole("button", { name: "核心方法与公式 标为已读" }).click();
  await expect(page.getByText("1/10 节", { exact: true })).toBeVisible();
  await page.goto("/experiments/xor/");
  await page.getByLabel("运行状态").selectOption("done");
  await page.getByRole("button", { name: "保存实验记录" }).click();
  await expect(page.getByRole("status")).toHaveText("实验记录已保存到学习档案。");
  await second.goto("/progress/");
  await expect(second.getByText("1/10 节", { exact: true })).toBeVisible();
  await expect(second.getByText("已完成", { exact: true })).toBeVisible();

  await page.evaluate(() => localStorage.setItem("epoch-ai.progress", "{broken"));
  await expect(second.getByText(/本地档案无法解析/)).toBeVisible();
  await expect(second.getByRole("button", { name: "导出原始数据" })).toBeVisible();
  await page.reload();
  await page.getByLabel("运行状态").selectOption("done");
  await page.getByRole("button", { name: "保存实验记录" }).click();
  await expect(page.getByText(/浏览器尚未保存/)).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("epoch-ai.progress"))).toBe("{broken");
});

test("360px、键盘路径、移动目录和更新记录", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "跳到正文" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  await page.screenshot({ path: testInfo.outputPath("首页-360px.png") });
  const menu = page.locator("details.mobile-nav summary");
  await menu.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("navigation", { name: "移动主导航" })).toBeVisible();
  await page.getByRole("navigation", { name: "移动主导航" }).getByRole("link", { name: "论文库" }).click();
  await expect(page.getByRole("heading", { name: "论文库", exact: true })).toBeVisible();
  for (const route of ["/", "/roadmap/", "/papers/", "/papers/lenet/", "/quiz/backpropagation/", "/experiments/lenet-mnist/", "/progress/", "/updates/"]) {
    await page.goto(route);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), route).toBeLessThanOrEqual(360);
  }
  await expect(page.getByRole("heading", { name: "每周六 08:00" })).toBeVisible();
  await expect(page.getByText(/最近实际发布/)).toBeVisible();
  await page.goto("/papers/lenet/");
  const toc = page.locator("details.mobile-toc > summary");
  await toc.focus();
  await page.keyboard.press("Enter");
  const link = page.locator("details.mobile-toc").getByRole("link", { name: /核心方法与公式/ });
  await expect(link).toBeVisible();
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#method$/);
  await page.screenshot({ path: testInfo.outputPath("论文-360px.png") });
});

import { expect, test } from "@playwright/test";
import plannedRoadmap from "../content/planned-roadmap.json";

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

test("BERT 的替换标签、损失、实验下载和自测可用", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  expect((await page.goto("/papers/bert/#method"))?.status()).toBe(200);
  await expect(page.locator(".reading-section-head")).toHaveCount(10);
  await expect(page.getByRole("link", { name: "阅读原文" })).toHaveAttribute("href", "https://aclanthology.org/N19-1423.pdf");

  const mask = page.getByRole("region", { name: "替换输入，保留原始训练标签" });
  const mode = mask.getByRole("slider", { name: "替换方式" });
  await expect(mask.locator("dd")).toHaveText(["遮盖", "今天｜[MASK]｜很好", "天气"]);
  await mode.press("ArrowRight");
  await expect(mask.locator("dd")).toHaveText(["随机替换", "今天｜心情｜很好", "天气"]);
  await mode.press("End");
  await expect(mask.locator("dd")).toHaveText(["保留", "今天｜天气｜很好", "天气"]);

  const loss = page.getByRole("region", { name: "只对选中的位置计算 MLM 损失" });
  await expect(loss.locator("dd")).toHaveText(["0.6931", "1.3863", "1.0397"]);
  await loss.getByRole("slider", { name: /第二个目标/ }).press("End");
  await expect(loss.locator("dd").last()).toHaveText("0.3466");
  await expect(page.getByRole("table", { name: "预训练消融的 SQuAD 1.1 开发集 F1" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  await page.getByRole("link", { name: "查看运行记录与下载源码" }).click();
  await expect(page.getByText(/三次等权平均.*双向 83\.33%.*因果 50\.00%/)).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "下载 Python 文件" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("run.py");
  expect(await download.failure()).toBeNull();

  await page.goto("/quiz/bert/");
  await page.getByRole("radio", { name: "天气", exact: true }).check();
  await page.getByRole("checkbox", { name: /约 15%/ }).check();
  await page.getByRole("checkbox", { name: /80% 指/ }).check();
  await page.getByRole("checkbox", { name: /保留原词元/ }).check();
  await page.getByRole("radio", { name: /由每个输入词元/ }).check();
  await page.getByRole("radio", { name: /训练目标和上下文限制/ }).check();
  await page.getByRole("button", { name: "提交自测" }).click();
  await expect(page.getByRole("heading", { name: "客观题得分 4 / 4" })).toBeVisible();
});

test("RoBERTa 展示掩码覆盖率、固定预算和实测数据", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  expect((await page.goto("/papers/roberta/#method"))?.status()).toBe(200);
  await expect(page.locator(".reading-section-head")).toHaveCount(10);

  const coverage = page.getByRole("region", { name: "重读语料时，多少位置曾被选中？" });
  const reads = coverage.getByRole("slider", { name: "读取轮数" });
  await expect(coverage.locator("dd")).toHaveText(["15.00%", "80.31%", "80.31%"]);
  await reads.press("End");
  await expect(coverage.locator("dd")).toHaveText(["15.00%", "80.31%", "99.85%"]);

  const budget = page.getByRole("region", { name: "固定序列预算，换算优化步数" });
  await budget.getByRole("slider", { name: "批量档位" }).press("ArrowRight");
  await expect(budget.locator("dd")).toHaveText(["2048", "125000"]);
  await expect(page.getByRole("table", { name: "静态与动态掩码的 SQuAD 2.0 F1" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  await page.getByRole("link", { name: "查看运行记录与下载源码" }).click();
  await expect(page.getByText(/40｜15\.00%｜80\.32%｜99\.85%｜99\.85%/)).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "下载 Python 文件" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("run.py");
  expect(await download.failure()).toBeNull();

  await page.goto("/quiz/roberta/");
  await page.getByRole("radio", { name: "0.85² = 0.7225", exact: true }).check();
  await page.getByRole("checkbox", { name: /Full-sentences 可跨文档/ }).check();
  await page.getByRole("checkbox", { name: /Doc-sentences 保持/ }).check();
  await page.getByRole("checkbox", { name: /只切换 NSP/ }).check();
  await page.getByRole("radio", { name: "125,000 步", exact: true }).check();
  await page.getByRole("radio", { name: "MNLI-m 准确率", exact: true }).check();
  await page.getByRole("button", { name: "提交自测" }).click();
  await expect(page.getByRole("heading", { name: "客观题得分 4 / 4" })).toBeVisible();
});

test("GPT-3 已发布，可操作示例演示并查看之后的研读顺序", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/roadmap/");
  const published = page.getByRole("region", { name: "已发布研读" });
  const publishedLinks = await published.getByRole("heading", { level: 3 }).getByRole("link").evaluateAll((links) =>
    links.map((link) => link.getAttribute("href")),
  );
  const remaining = plannedRoadmap.filter(({ slug }) => !publishedLinks.includes(`/papers/${slug}/`));
  const upcoming = page.getByRole("region", { name: "后续研读计划" });
  if (remaining.length === 0) {
    await expect(upcoming).toHaveCount(0);
  } else {
    await page.getByRole("navigation", { name: "跳转到路线区段" }).getByRole("link", { name: /后续研读计划/ }).click();
    await expect(page).toHaveURL(/#upcoming-papers$/);
    const stages = [...new Set(remaining.map(({ stage }) => stage))];
    await expect(upcoming.getByRole("heading", { level: 3 })).toHaveText(stages);
    await expect(upcoming.getByRole("heading", { level: 4 })).toHaveText(remaining.map(({ title }) => title));
    const stageLink = upcoming.getByRole("navigation", { name: "规划主题" }).getByRole("link", { name: stages[0], exact: true });
    await stageLink.click();
    await expect(page).toHaveURL(/#stage-/);
    const stageId = await stageLink.getAttribute("href");
    await expect(page.locator(stageId!)).toHaveText(stages[0]);
    for (const { title, sourceUrl } of remaining) {
      await expect(upcoming.getByRole("link", { name: `阅读原论文 · ${title}`, exact: true })).toHaveAttribute("href", sourceUrl);
    }
    for (const { slug, prerequisiteSlugs } of remaining) {
      for (const prerequisite of prerequisiteSlugs) {
        const href = publishedLinks.includes(`/papers/${prerequisite}/`) ? `/papers/${prerequisite}/` : `#plan-${prerequisite}`;
        await expect(upcoming.locator(`#plan-${slug} a[href="${href}"]`)).toHaveCount(1);
      }
    }
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  await published.getByRole("heading", { level: 3, name: "GPT-3 与上下文中的少样本学习", exact: true }).getByRole("link").click();
  await expect(page.locator(".reading-section-head")).toHaveCount(10);
  const examples = page.getByRole("region", { name: "给同一查询添加示例" });
  const count = examples.getByRole("slider", { name: "示例数" });
  await expect(examples.locator("dd")).toHaveText(["无", "0、1、2、3", "25.00%"]);
  await count.press("ArrowRight");
  await expect(examples.locator("dd")).toHaveText(["0→1", "3", "75.00%"]);
  await count.press("End");
  await expect(examples.locator("dd")).toHaveText(["0→1，1→3，3→1", "0", "88.04%"]);

  const budget = page.getByRole("region", { name: "上下文能放进多少完整示例？" });
  await expect(budget.locator("dd")).toHaveText(["1664", "17", "32"]);
  await budget.getByRole("slider", { name: "每个示例的词元数" }).press("End");
  await expect(budget.locator("dd")).toHaveText(["1664", "6", "128"]);
  await expect(page.getByRole("table", { name: "GPT-3 的 LAMBADA 准确率" })).toBeVisible();

  await page.getByRole("link", { name: "查看运行记录与下载源码" }).click();
  await expect(page.getByText(/8｜98\.46%｜0\.0577/)).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "下载 Python 文件" }).click(),
  ]);
  expect(await download.failure()).toBeNull();

  await page.goto("/quiz/gpt-3/");
  await page.getByRole("radio", { name: "模型收到的上下文", exact: true }).check();
  await page.getByRole("checkbox", { name: /共用同一批/ }).check();
  await page.getByRole("checkbox", { name: /保持模板/ }).check();
  await page.getByRole("checkbox", { name: /用同一例题排列/ }).check();
  await page.getByRole("radio", { name: "零样本、单样本、少样本", exact: true }).check();
  await page.getByRole("radio", { name: "17 个", exact: true }).check();
  await page.getByRole("button", { name: "提交自测" }).click();
  await expect(page.getByRole("heading", { name: "客观题得分 4 / 4" })).toBeVisible();
});

test("InstructGPT 演示成对损失和 KL，实验与答案可用", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  expect((await page.goto("/papers/instructgpt/#method"))?.status()).toBe(200);
  await expect(page.locator(".reading-section-head")).toHaveCount(10);
  const loss = page.getByRole("region", { name: "用奖励差预测人工偏好" });
  await expect(loss.locator("dd")).toHaveText(["73.11%", "0.3133"]);
  await loss.getByRole("slider").press("Home");
  await expect(loss.locator("dd")).toHaveText(["4.74%", "3.0486"]);

  const constraint = page.getByRole("region", { name: "同一奖励下调节 KL 权重" });
  await expect(constraint.locator("dd")).toHaveText(["47.54%", "0.1180"]);
  await constraint.getByRole("slider").press("End");
  await expect(constraint.locator("dd")).toHaveText(["31.75%", "0.0115"]);
  await expect(page.getByRole("table", { name: "175B InstructGPT 的直接比较偏好率" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  await page.getByRole("link", { name: "查看运行记录与下载源码" }).click();
  await expect(page.getByText(/准确率 72\.46%.*平均测试损失 0\.5525/)).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "下载 Python 文件" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("run.py");
  expect(await download.failure()).toBeNull();

  await page.goto("/quiz/instructgpt/");
  await page.getByRole("checkbox", { name: /监督微调用人工示范/ }).check();
  await page.getByRole("checkbox", { name: /奖励模型用同一提示/ }).check();
  await page.getByRole("checkbox", { name: /PPO 从 SFT 策略/ }).check();
  await page.getByRole("radio", { name: /保持不变，因为分差/ }).check();
  await page.getByRole("radio", { name: "监督微调后的 SFT 策略", exact: true }).check();
  await page.getByRole("radio", { name: /分别对普通 GPT-3/ }).check();
  await page.getByRole("button", { name: "提交自测" }).click();
  await expect(page.getByRole("heading", { name: "客观题得分 4 / 4" })).toBeVisible();
});

test("DPO 区分拟合偏好和生成概率，并可完成实验与自测", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/papers/instructgpt/");
  await page.getByRole("navigation", { name: "相邻期数" }).getByRole("link", { name: /DPO/ }).click();
  await expect(page).toHaveURL(/\/papers\/dpo\/$/);
  await expect(page.locator(".reading-section-head")).toHaveCount(10);

  const loss = page.getByRole("region", { name: "用四个概率手算 DPO 损失" });
  await expect(loss.locator("dd")).toHaveText(["-0.5108", "-1.2040", "0.6931", "66.67%", "0.4055"]);
  const reference = loss.getByRole("slider", { name: "参考策略生成 A 的百分比" });
  await reference.press("End");
  await expect(loss.locator("dd")).toHaveText(["-0.5108", "-0.1054", "-0.4055", "40.00%", "0.9163"]);
  await loss.getByRole("button", { name: "重置" }).click();
  await expect(loss.locator("dd").last()).toHaveText("0.4055");

  const fit = page.getByRole("region", { name: "同样多的偏好票会给出同样的生成概率吗？" });
  await expect(fit.locator("dd")).toHaveText(["75%", "23.08%", "47.37%"]);
  await fit.getByRole("slider", { name: "DPO 权重 β" }).press("End");
  await expect(fit.locator("dd")).toHaveText(["75%", "23.08%", "34.19%"]);
  await expect(page.getByRole("table", { name: "CNN/DailyMail 参考摘要比较" })).toBeVisible();
  await expect(page.getByRole("table", { name: "三种评判对 DPO 摘要的偏好率" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  await page.getByRole("link", { name: "查看运行记录与下载源码" }).click();
  await expect(page.getByText("未使用随机数", { exact: true })).toBeVisible();
  await expect(page.getByText(/0\.5｜71\.47%｜26\.47%｜2\.06%｜0\.4833/)).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "下载 Python 文件" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("run.py");
  expect(await download.failure()).toBeNull();

  await page.goto("/quiz/dpo/");
  await page.getByRole("radio", { name: "约 66.67%", exact: true }).check();
  await page.getByRole("radio", { name: "ln 2", exact: true }).check();
  await page.getByRole("checkbox", { name: "同一提示下的胜者与败者", exact: true }).check();
  await page.getByRole("checkbox", { name: /当前策略给两份回答/ }).check();
  await page.getByRole("checkbox", { name: /固定参考策略给两份回答/ }).check();
  await page.getByRole("radio", { name: "CNN/DailyMail 数据集的参考摘要", exact: true }).check();
  await page.getByRole("button", { name: "提交自测" }).click();
  await expect(page.getByRole("heading", { name: "客观题得分 4 / 4" })).toBeVisible();
});

test("LoRA 演示矩阵更新和参数计数，实验与自测可用", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/papers/dpo/");
  await page.getByRole("navigation", { name: "相邻期数" }).getByRole("link", { name: /LoRA/ }).click();
  await expect(page).toHaveURL(/\/papers\/lora\/$/);
  await expect(page.locator(".reading-section-head")).toHaveCount(10);

  const update = page.getByRole("region", { name: "逐步计算秩 1 的更新" });
  await expect(update.locator("dd")).toHaveText(["1", "(2, 1)", "(2, 1)", "(4, 2)"]);
  const input = update.getByRole("slider", { name: "输入的第二项 t" });
  await input.press("ArrowRight");
  await input.press("ArrowRight");
  await expect(update.locator("dd")).toHaveText(["0", "(0, 0)", "(2, 2)", "(2, 2)"]);

  const count = page.getByRole("region", { name: "调秩，计算可训练参数量" });
  await expect(count.locator("dd")).toHaveText(["16,777,216", "65,536", "0.391%"]);
  await count.getByRole("slider", { name: "适配秩 r" }).press("End");
  await expect(count.locator("dd")).toHaveText(["16,777,216", "524,288", "3.125%"]);
  await expect(page.getByRole("table", { name: "GPT-3 175B 在 MNLI-m 的准确率" })).toBeVisible();
  await expect(page.getByRole("table", { name: "相同参数预算下的 WikiSQL 对照" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  await page.getByRole("link", { name: "查看运行记录与下载源码" }).click();
  await expect(page.getByText(/LoRA r=1｜16｜1｜0\.250000｜0\.250000/)).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "下载 Python 文件" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("run.py");
  expect(await download.failure()).toBeNull();

  await page.goto("/quiz/lora/");
  await page.getByRole("radio", { name: "40 个", exact: true }).check();
  await page.getByRole("checkbox", { name: "初始低秩更新为零。", exact: true }).check();
  await page.getByRole("checkbox", { name: /第一次反传给 A/ }).check();
  await page.getByRole("checkbox", { name: /第一次反传给 B/ }).check();
  await page.getByRole("radio", { name: "DPO 的成对对数概率比", exact: true }).check();
  await page.getByRole("radio", { name: /4\.7M 参数 LoRA 在 MNLI 匹配域/ }).check();
  await page.getByRole("button", { name: "提交自测" }).click();
  await expect(page.getByRole("heading", { name: "客观题得分 4 / 4" })).toBeVisible();
});

test("RAG 可以替换证据并验证两种边际化，实验与自测可用", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/papers/lora/");
  await page.getByRole("navigation", { name: "相邻期数" }).getByRole("link", { name: /RAG/ }).click();
  await expect(page).toHaveURL(/\/papers\/rag\/$/);
  await expect(page.locator(".reading-section-head")).toHaveCount(10);

  const evidence = page.getByRole("region", { name: "给同一查询换一份证据" });
  await expect(evidence.locator("dd").last()).toHaveText("三楼");
  const evidenceControl = evidence.getByRole("slider", { name: "证据档位" });
  await evidenceControl.press("ArrowLeft");
  await expect(evidence.locator("dd")).toHaveText(["S01 · 过期", "研讨会周四在二楼，具体时间待定。", "二楼"]);
  await evidenceControl.press("Home");
  await expect(evidence.locator("dd").last()).toHaveText("没有足够的证据");

  const mixture = page.getByRole("region", { name: "先乘再加，还是先加再乘？" });
  await expect(mixture.locator("dd")).toHaveText(["50%", "0.0900", "0.2500"]);
  await mixture.getByRole("slider", { name: "文档 A 的权重百分比" }).press("End");
  await expect(mixture.locator("dd")).toHaveText(["0%", "0.0900", "0.0900"]);
  await expect(page.getByRole("table", { name: "Natural Questions 测试集完全匹配" })).toBeVisible();
  await expect(page.getByRole("table", { name: "FEVER 三分类的标签准确率" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  await page.getByRole("link", { name: "查看运行记录与下载源码" }).click();
  await expect(page.getByText(/全量索引，k=2｜4\/4｜2\/4｜0\/4/)).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "下载 Python 文件" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("run.py");
  expect(await download.failure()).toBeNull();

  await page.goto("/quiz/rag/");
  await page.getByRole("radio", { name: /先用每份候选文档计算/ }).check();
  await page.getByRole("checkbox", { name: /用 DPR 双编码器检索/ }).check();
  await page.getByRole("checkbox", { name: /用 BART 计算/ }).check();
  await page.getByRole("checkbox", { name: /微调查询编码器和生成器/ }).check();
  await page.getByRole("radio", { name: /该题的检索从未命中变为命中/ }).check();
  await page.getByRole("radio", { name: /RAG-Sequence 在 Natural Questions/ }).check();
  await page.getByRole("button", { name: "提交自测" }).click();
  await expect(page.getByRole("heading", { name: "客观题得分 4 / 4" })).toBeVisible();
});

test("FlashAttention 在线分块与稠密输出一致，实验与自测可用", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/papers/rag/");
  await page.getByRole("navigation", { name: "相邻期数" }).getByRole("link", { name: /FlashAttention/ }).click();
  await expect(page).toHaveURL(/\/papers\/flashattention\/$/);
  await expect(page.locator(".reading-section-head")).toHaveCount(10);

  const rescale = page.getByRole("region", { name: "新分块到来时，重标定旧的累计量" });
  await expect(rescale.locator("dd")).toHaveText(["2", "0.5000", "2.2500", "27.7778", "27.7778"]);
  await rescale.getByRole("slider", { name: "第二块最大分数的系数 b" }).press("Home");
  await expect(rescale.locator("dd")).toHaveText(["1", "1.0000", "1.8750", "20.0000", "20.0000"]);

  const size = page.getByRole("region", { name: "计算完整矩阵与分块的元素数" });
  await expect(size.locator("dd")).toHaveText(["262,144", "512", "1,048,576", "0"]);
  await size.getByRole("slider", { name: "序列长度 N" }).press("End");
  await expect(size.locator("dd")).toHaveText(["1,048,576", "512", "4,194,304", "0"]);
  await expect(page.getByRole("table", { name: "注意力前向与反向的 HBM 读写量" })).toBeVisible();
  await expect(page.getByRole("table", { name: "注意力前向与反向的用时" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  await page.getByRole("link", { name: "查看运行记录与下载源码" }).click();
  await expect(page.getByText(/129｜因果｜1｜7｜16641｜112/)).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "下载 Python 文件" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("run.py");
  expect(await download.failure()).toBeNull();

  await page.goto("/quiz/flashattention/");
  await page.getByRole("radio", { name: "1/2", exact: true }).check();
  await page.getByRole("checkbox", { name: /保留原来被允许/ }).check();
  await page.getByRole("checkbox", { name: /用分块在片上计算/ }).check();
  await page.getByRole("checkbox", { name: /反向传播可以从保存的统计量/ }).check();
  await page.getByRole("radio", { name: "FlashAttention 前向和反向的 HBM 读写量", exact: true }).check();
  await page.getByRole("radio", { name: "112", exact: true }).check();
  await page.getByRole("button", { name: "提交自测" }).click();
  await expect(page.getByRole("heading", { name: "客观题得分 4 / 4" })).toBeVisible();
});

test("DeepSeek-R1 从学习路线可达，规则奖励、组内优势与自测可用", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/roadmap/");
  const published = page.getByRole("region", { name: "已发布研读" });
  await published.getByRole("heading", { level: 3, name: "DeepSeek-R1 与可验证的推理奖励" }).getByRole("link").click();
  await expect(page).toHaveURL(/\/papers\/deepseek-r1\/$/);
  await expect(page.locator(".reading-section-head")).toHaveCount(10);

  const verify = page.getByRole("region", { name: "分别给正确答案和格式打分" });
  await expect(verify.locator("dd")).toHaveText(["推导：移项得 3x=36，再除以 3。", "答案：12", "1", "1", "1.25"]);
  const candidate = verify.getByRole("slider", { name: "候选档位" });
  await candidate.press("ArrowRight");
  await verify.getByRole("slider", { name: "格式奖励权重" }).press("End");
  await expect(verify.locator("dd").last()).toHaveText("1.50");
  await candidate.press("ArrowRight");
  await expect(verify.locator("dd")).toHaveText(["无", "12", "1", "0", "1.00"]);

  const group = page.getByRole("region", { name: "同一个奖励在组内相对有多好？" });
  await expect(group.locator("dd")).toHaveText(["0.2500", "0.4330", "1.7321", "-0.5774"]);
  await group.getByRole("slider", { name: "组内答对的份数" }).press("End");
  await expect(group.locator("dd")).toHaveText(["1.0000", "0.0000", "0.0000", "无此类样本"]);
  await expect(page.getByRole("table", { name: "R1-Zero 在 AIME 2024 的训练变化" })).toBeVisible();
  await expect(page.getByRole("table", { name: "两条 Qwen 32B 训练路径的 AIME 2024 对照" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  await page.getByRole("link", { name: "查看运行记录与下载源码" }).click();
  await expect(page.getByText(/1\.5｜50\.00%/)).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "下载 Python 文件" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("run.py");
  expect(await download.failure()).toBeNull();

  await page.goto("/quiz/deepseek-r1/");
  await page.getByRole("checkbox", { name: /R1-Zero 从已预训练/ }).check();
  await page.getByRole("checkbox", { name: /多阶段路径含冷启动/ }).check();
  await page.getByRole("checkbox", { name: /筛出的教师样本监督微调/ }).check();
  await page.getByRole("radio", { name: "1.7321", exact: true }).check();
  await page.getByRole("radio", { name: "R1-Zero 在 AIME 2024 的训练后 Pass@1", exact: true }).check();
  await page.getByRole("radio", { name: "格式合规但答错的候选", exact: true }).check();
  await page.getByRole("button", { name: "提交自测" }).click();
  await expect(page.getByRole("heading", { name: "客观题得分 4 / 4" })).toBeVisible();
});

test("Chinchilla 从已发布路线可达，训练算力演示、实验与自测可用", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/roadmap/");

  const upcoming = page.getByRole("region", { name: "后续研读计划" });
  await expect(upcoming.locator("#plan-chinchilla")).toHaveCount(0);

  const published = page.getByRole("region", { name: "已发布研读" });
  await published.getByRole("heading", { name: "Chinchilla 与训练算力的分配", exact: true }).getByRole("link").click();
  await expect(page).toHaveURL(/\/papers\/chinchilla\/$/);
  await expect(page.locator(".reading-section-head")).toHaveCount(10);

  const fixed = page.getByRole("region", { name: "固定训练算力，调整模型参数数" });
  await expect(fixed.locator("dd")).toHaveText(["100.000", "2.3856"]);
  await fixed.getByRole("slider", { name: "模型参数数（十亿）" }).press("ArrowRight");
  await expect(fixed.locator("dd")).toHaveText(["80.000", "2.3817"]);

  const growth = page.getByRole("region", { name: "预算增加时，比较两种扩展估计" });
  await expect(growth.locator("dd")).toHaveText(["2.000 倍", "1.870 倍", "2.139 倍"]);
  await growth.getByRole("slider", { name: "训练算力倍率" }).press("End");
  await expect(growth.locator("dd")).toHaveText(["4.000 倍", "3.498 倍", "4.574 倍"]);
  await expect(page.getByRole("table", { name: "MMLU 五示例平均正确率" })).toBeVisible();
  await expect(page.getByRole("table", { name: "WikiText-103 困惑度" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  await page.getByRole("link", { name: "查看运行记录与下载源码" }).click();
  await expect(page.getByText(/1\.448｜69\.042｜2\.3810/)).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "下载 Python 文件" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("run.py");
  expect(await download.failure()).toBeNull();

  await page.goto("/quiz/chinchilla/");
  await page.getByRole("radio", { name: "500 亿", exact: true }).check();
  await page.getByRole("radio", { name: "参数与词元都约为原来的 2 倍", exact: true }).check();
  await page.getByRole("checkbox", { name: /预训练 FLOPs 相当/ }).check();
  await page.getByRole("checkbox", { name: /7\.6 个百分点/ }).check();
  await page.getByRole("radio", { name: "14.48 亿", exact: true }).check();
  await page.getByRole("button", { name: "提交自测" }).click();
  await expect(page.getByRole("heading", { name: "客观题得分 4 / 4" })).toBeVisible();
});

test("RoFormer 共同平移保留点积，旋转演示、实验与自测可用", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/roadmap/");
  await expect(page.locator("#plan-roformer")).toHaveCount(0);
  await page.getByRole("region", { name: "已发布研读" })
    .getByRole("link", { name: "RoFormer 与旋转位置编码", exact: true }).click();
  await expect(page).toHaveURL(/\/papers\/roformer\/$/);
  await expect(page.locator(".reading-section-head")).toHaveCount(10);

  const shift = page.getByRole("region", { name: "一起平移查询和键，观察点积" });
  await expect(shift.locator("dd")).toHaveText(["(0, 1)", "(1, 0)", "(-1, 0)", "-1"]);
  await shift.getByRole("slider", { name: "共同平移量 m" }).press("ArrowRight");
  await expect(shift.locator("dd")).toHaveText(["(1, 2)", "(0, 1)", "(0, -1)", "-1"]);
  await shift.getByRole("slider", { name: "位置差 Δ" }).press("Home");
  await expect(shift.locator("dd")).toHaveText(["(1, 1)", "(0, 1)", "(-1, 0)", "0"]);

  const frequencies = page.getByRole("region", { name: "比较快慢两对通道的相位" });
  await frequencies.getByRole("slider", { name: "相对位置 n−m" }).press("ArrowRight");
  await expect(frequencies.locator("dd")).toHaveText(["1", "0.01", "0.5403", "1.0000", "1.5403"]);
  await expect(page.getByRole("table", { name: "WMT 2014 英德翻译测试 BLEU" })).toBeVisible();
  await expect(page.getByRole("table", { name: "中文案件匹配测试准确率" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  await page.getByRole("link", { name: "查看运行记录与下载源码" }).click();
  await expect(page.getByText(/80 组｜两种点积计算的最大绝对差/)).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "下载 Python 文件" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("run.py");
  expect(await download.failure()).toBeNull();

  await page.goto("/quiz/roformer/");
  await page.getByRole("radio", { name: "−1", exact: true }).check();
  await page.getByRole("checkbox", { name: /共同平移两位置/ }).check();
  await page.getByRole("checkbox", { name: /欧氏范数/ }).check();
  await page.getByRole("checkbox", { name: /相同旋转后/ }).check();
  await page.getByRole("radio", { name: "0.1 弧度", exact: true }).check();
  await page.getByRole("radio", { name: "1.50 个百分点", exact: true }).check();
  await page.getByRole("button", { name: "提交自测" }).click();
  await expect(page.getByRole("heading", { name: "客观题得分 4 / 4" })).toBeVisible();
});

test("GQA 的头共享和缓存容量可核对，实验与自测可用", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/roadmap/");
  await expect(page.locator("#plan-gqa")).toHaveCount(0);
  await page.getByRole("region", { name: "已发布研读" })
    .getByRole("heading", { name: "GQA 与分组查询注意力", exact: true }).getByRole("link").click();
  await expect(page).toHaveURL(/\/papers\/gqa\/$/);
  await expect(page.locator(".reading-section-head")).toHaveCount(10);

  const sharing = page.getByRole("region", { name: "哪个查询头读同一组 K/V？" });
  await expect(sharing.locator("dd")).toHaveText(["GQA-2", "2", "1", "4、5、6、7"]);
  await sharing.getByRole("slider", { name: "查询头编号" }).press("Home");
  await expect(sharing.locator("dd")).toHaveText(["GQA-2", "2", "0", "0、1、2、3"]);
  const groups = sharing.getByRole("slider", { name: "分组指数" });
  await groups.press("Home");
  await expect(sharing.locator("dd")).toHaveText(["MQA", "1", "0", "0、1、2、3、4、5、6、7"]);
  await groups.press("End");
  await expect(sharing.locator("dd")).toHaveText(["MHA", "8", "0", "0"]);

  const sizes = page.getByRole("region", { name: "比较三种注意力的 KV 缓存载荷" });
  await expect(sizes.locator("dd")).toHaveText(["2,048 MiB", "512 MiB", "64 MiB"]);
  await sizes.getByRole("slider", { name: "序列数" }).press("ArrowRight");
  await expect(sizes.locator("dd")).toHaveText(["4,096 MiB", "1,024 MiB", "128 MiB"]);

  await expect(page.getByRole("table", { name: "T5-XXL 在 TPUv4 的推理时间" })).toBeVisible();
  await expect(page.getByRole("table", { name: "T5-XXL 七项任务开发集平均分" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  await page.getByRole("link", { name: "查看运行记录与下载源码" }).click();
  await expect(page.getByText(/36 个查询头输出｜与显式逐头复制 K\/V 的最大绝对差=0\.000e\+00/)).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "下载 Python 文件" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("run.py");
  expect(await download.failure()).toBeNull();

  await page.goto("/quiz/gqa/");
  await page.getByRole("radio", { name: "KV 组 1", exact: true }).check();
  await page.getByRole("radio", { name: "512 MiB", exact: true }).check();
  await page.getByRole("checkbox", { name: /一组对应一个共享/ }).check();
  await page.getByRole("checkbox", { name: /同组查询头可以输出不同/ }).check();
  await page.getByRole("checkbox", { name: /每个查询头配自己的 KV 头/ }).check();
  await page.getByRole("radio", { name: /平均组内 K\/V 投影/ }).check();
  await page.getByRole("button", { name: "提交自测" }).click();
  await expect(page.getByRole("heading", { name: "客观题得分 4 / 4" })).toBeVisible();
});


test("Switch Transformers 的容量、专家参数与实验记录可核对", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/roadmap/");
  await expect(page.locator("#plan-switch-transformers")).toHaveCount(0);
  await page.getByRole("region", { name: "已发布研读" })
    .getByRole("heading", { name: "Switch Transformers 与稀疏专家路由", exact: true }).getByRole("link").click();
  await expect(page).toHaveURL(/\/papers\/switch-transformers\/$/);
  await expect(page.locator(".reading-section-head")).toHaveCount(10);

  const routing = page.getByRole("region", { name: "容量变化怎样影响 Top-1 路由？" });
  const capacity = routing.getByRole("slider", { name: "容量系数" });
  await expect(routing.locator("dd")).toHaveText(["2", "2、1、2、0", "3", "3"]);
  await capacity.press("ArrowRight");
  await expect(routing.locator("dd")).toHaveText(["3", "3、1、2、0", "2", "6"]);
  await capacity.press("End");
  await expect(routing.locator("dd")).toHaveText(["5", "5、1、2、0", "0", "12"]);

  const parameters = page.getByRole("region", { name: "专家变多时，一个词元用多少参数？" });
  await expect(parameters.locator("dd")).toHaveText(["4", "8,388,608", "2,097,152", "25.0%"]);
  await parameters.getByRole("slider", { name: "专家数的指数（2 的几次方）" }).press("ArrowRight");
  await expect(parameters.locator("dd")).toHaveText(["8", "16,777,216", "2,097,152", "12.5%"]);

  await expect(page.getByRole("table", { name: "达到同一预训练质量门槛的用时" })
    .getByRole("cell", { name: "62.8", exact: true })).toBeVisible();
  await expect(page.getByRole("table", { name: "32 专家 Switch-Base 的训练吞吐" })
    .getByRole("rowheader", { name: "全 BF16（发散）", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  await page.getByRole("link", { name: "查看运行记录与下载源码" }).click();
  await expect(page.getByText(/容量系数 2\.5｜每专家容量=5｜接收=\[5, 1, 2, 0\]｜溢出=0/)).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "下载 Python 文件" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("run.py");
  expect(await download.failure()).toBeNull();

  await page.goto("/quiz/switch-transformers/");
  await page.getByRole("radio", { name: "3 个", exact: true }).check();
  await page.getByRole("radio", { name: "1.4", exact: true }).check();
  await page.getByRole("checkbox", { name: /其他专家可能仍有空槽/ }).check();
  await page.getByRole("checkbox", { name: /分配给专家 i 的 softmax 概率/ }).check();
  await page.getByRole("checkbox", { name: /在容量裁剪前计数/ }).check();
  await page.getByRole("radio", { name: "62.8 小时", exact: true }).check();
  await page.getByRole("button", { name: "提交自测" }).click();
  await expect(page.getByRole("heading", { name: "客观题得分 4 / 4" })).toBeVisible();
});

test("QLoRA 的 NF4 索引、存储预算与实验记录可核对", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/roadmap/");
  await expect(page.locator("#plan-qlora")).toHaveCount(0);
  await page.getByRole("region", { name: "已发布研读" })
    .getByRole("heading", { name: "QLoRA 与量化基座上的低秩微调", exact: true }).getByRole("link").click();
  await expect(page).toHaveURL(/\/papers\/qlora\/$/);
  await expect(page.locator(".reading-section-head")).toHaveCount(10);

  const reconstruction = page.getByRole("region", { name: "从一个 NF4 索引重建权重" });
  const weight = reconstruction.getByRole("slider", { name: "原权重" });
  await expect(reconstruction.locator("dd")).toHaveText(["0.1500", "9", "0.3219", "0.0219"]);
  await weight.press("Home");
  await expect(reconstruction.locator("dd")).toHaveText(["-1.0000", "0", "-2.0000", "0.0000"]);
  await weight.press("End");
  await expect(reconstruction.locator("dd")).toHaveText(["1.0000", "15", "2.0000", "0.0000"]);

  const storage = page.getByRole("region", { name: "量化元数据和 LoRA 因子各占多少？" });
  await expect(storage.locator("dd")).toHaveText(["16", "8.000 MiB", "1.000 MiB", "0.254 MiB", "0.250 MiB"]);
  await storage.getByRole("slider", { name: "秩的指数（2 的几次方）" }).press("ArrowRight");
  await expect(storage.locator("dd")).toHaveText(["32", "8.000 MiB", "1.000 MiB", "0.254 MiB", "0.500 MiB"]);

  await expect(page.getByRole("table", { name: "Pile Common Crawl 平均困惑度" })
    .getByRole("cell", { name: "27.41", exact: true })).toBeVisible();
  await expect(page.getByRole("table", { name: "LLaMA 适配器微调后的 MMLU 5-shot 平均准确率" })
    .getByRole("cell", { name: "53.1", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  await page.getByRole("link", { name: "查看运行记录与下载源码" }).click();
  await expect(page.getByText(/8 个权重｜4 字节 NF4 载荷｜重建 MSE=0\.004639/)).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "下载 Python 文件" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("run.py");
  expect(await download.failure()).toBeNull();

  await page.goto("/quiz/qlora/");
  await page.getByRole("radio", { name: "0.3219", exact: true }).check();
  await page.getByRole("radio", { name: "约 0.127 位", exact: true }).check();
  await page.getByRole("checkbox", { name: /基座权重反量化到 BF16/ }).check();
  await page.getByRole("checkbox", { name: /输入梯度会经过冻结/ }).check();
  await page.getByRole("checkbox", { name: /优化器更新低秩因子/ }).check();
  await page.getByRole("radio", { name: "在 BF16 基座上做适配器微调。", exact: true }).check();
  await page.getByRole("button", { name: "提交自测" }).click();
  await expect(page.getByRole("heading", { name: "客观题得分 4 / 4" })).toBeVisible();
});

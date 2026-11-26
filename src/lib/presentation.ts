export const issueLabel = (issue: number) => "第 " + String(issue).padStart(2, "0") + " 期";

const dateFormat = new Intl.DateTimeFormat("zh-CN", { dateStyle: "medium", timeZone: "Asia/Shanghai" });
const timeFormat = new Intl.DateTimeFormat("zh-CN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Shanghai", hourCycle: "h23" });

export const displayDate = (value: string) => dateFormat.format(new Date(value));
export const displayTime = (value: string) => timeFormat.format(new Date(value));

export const navigation = [
  { href: "/", label: "首页" },
  { href: "/roadmap/", label: "学习路线" },
  { href: "/papers/", label: "论文库" },
  { href: "/experiments/", label: "实验中心" },
  { href: "/quiz/", label: "自测中心" },
  { href: "/progress/", label: "学习档案" },
  { href: "/updates/", label: "更新记录" },
];

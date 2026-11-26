import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumb, PageHead } from "@/components/common";
import { StorageStatus } from "@/components/storage-status";
import { QuizForm } from "@/components/quiz-form";
import { AnswerText } from "@/components/answer-text";
import { getPaperBySlug, papers } from "@/lib/catalog";

type Params = { params: Promise<{ paperSlug: string }> };
export const dynamicParams = false;

export function generateStaticParams() {
  return papers.map(({ slug }) => ({ paperSlug: slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const paper = getPaperBySlug((await params).paperSlug);
  return paper ? { title: paper.title + "自测" } : {};
}

export default async function PaperQuiz({ params }: Params) {
  const paper = getPaperBySlug((await params).paperSlug);
  if (!paper) notFound();
  const answers = paper.quiz.questions.map((q) => q.type === "open" ? <AnswerText key={q.id} text={q.answer} /> :
    <div key={q.id}><p>正确选项 {q.options.filter(({ id }) => q.correct.includes(id)).map(({ label }) => label).join("、")}</p><p>{q.explanation}</p></div>);
  return <>
    <Breadcrumb list="自测中心" href="/quiz/" current={paper.title} />
    <PageHead title={paper.title + "自测"} description="答完客观题后提交。开放题由你按参考答案自评。" />
    <StorageStatus /><QuizForm quiz={paper.quiz} slug={paper.slug} answers={answers} />
  </>;
}

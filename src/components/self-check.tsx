import Link from "next/link";
import { ClipboardCheck } from "lucide-react";
import type { Quiz } from "@/lib/catalog";
import { AnswerText } from "./answer-text";

export function SelfCheck({ quiz, slug }: { quiz: Quiz; slug: string }) {
  return <div className="self-check">
    <Link className="button button-primary" href={"/quiz/" + slug + "/"}><ClipboardCheck size={18} /> 去答题并保存记录</Link>
    <div className="reference-answers">
      {quiz.questions.map((question) => <details key={question.id}>
        <summary>{question.prompt}</summary>
        {question.type === "open" ? <AnswerText text={question.answer} /> : <div className="answer-text">
          <p><strong>答案</strong> {question.options.filter(({ id }) => question.correct.includes(id)).map(({ label }) => label).join("、")}</p>
          <p>{question.explanation}</p>
        </div>}
      </details>)}
    </div>
  </div>;
}

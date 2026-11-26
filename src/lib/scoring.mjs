export function scoreQuiz(quiz, submitted) {
  const answers = quiz.questions.map((question) => {
    const selection = submitted[question.id];
    const selectedIds = question.type === "open" ? [] :
      question.options.map(({ id }) => id).filter((id) => Array.isArray(selection) && selection.includes(id));
    const correct = question.type === "open" ? null :
      selectedIds.length === question.correct.length && question.correct.every((id) => selectedIds.includes(id));
    const base = { questionId: question.id, prompt: question.prompt, sectionId: question.sectionId, selectedIds, correct };
    return question.type === "open" && typeof selection === "string" ? { ...base, response: selection.trim() } : base;
  });
  return { answers, score: answers.filter(({ correct }) => correct === true).length,
    total: answers.filter(({ correct }) => correct !== null).length };
}

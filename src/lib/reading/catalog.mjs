export function toReadingCatalog(tests = []) {
  return tests.map(({ slug, title, subtitle, difficulty, difficultyRationale, passages = [] }) => ({
    slug,
    title,
    subtitle: subtitle || "",
    difficulty: difficulty || "",
    difficultyRationale: difficultyRationale || "",
    passages: passages.map(({ wordCount, questionGroups = [] }) => ({
      wordCount: wordCount || 0,
      questionGroups: questionGroups.map(({ questions = [] }) => ({
        questions: questions.map(({ type }) => ({ type })),
      })),
    })),
  }));
}

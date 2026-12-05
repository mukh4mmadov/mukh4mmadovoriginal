export const COMPLETION_TYPES = ["sentence-completion", "summary-completion", "note-completion", "table-completion", "flow-chart-completion"];
export const OPTION_BANK_TYPES = ["matching-features", "matching-sentence-endings"];
export const PARAGRAPH_LETTER_TYPES = ["matching-information"];
export const TEXT_ANSWER_TYPES = [...COMPLETION_TYPES, "short-answer"];

export const QUESTION_TYPE_LABELS = {
  "true-false-not-given": "True / False / Not Given",
  "yes-no-not-given": "Yes / No / Not Given",
  "multiple-choice": "Multiple Choice",
  "matching-headings": "Matching Headings",
  "matching-information": "Matching Information",
  "matching-features": "Matching Features",
  "matching-sentence-endings": "Matching Sentence Endings",
  "sentence-completion": "Sentence Completion",
  "summary-completion": "Summary Completion",
  "note-completion": "Note Completion",
  "table-completion": "Table Completion",
  "flow-chart-completion": "Flow-chart Completion",
  "short-answer": "Short Answer",
};

export const RENDERED_QUESTION_TYPES = Object.keys(QUESTION_TYPE_LABELS);

export const isCompletion = (type) => COMPLETION_TYPES.includes(type);
export const isTextAnswer = (type) => TEXT_ANSWER_TYPES.includes(type);
export const usesOptionBank = (type) => OPTION_BANK_TYPES.includes(type);
export const usesParagraphLetters = (type) => PARAGRAPH_LETTER_TYPES.includes(type);

export function findGroupOf(passage, question) {
  return passage?.questionGroups?.find((group) => group.questions?.some((item) => item.id === question.id)) || null;
}

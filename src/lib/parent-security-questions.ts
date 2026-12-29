export const PARENT_SECURITY_QUESTIONS = [
  { id: "first_school", prompt: "What was the name of your first school?" },
  { id: "first_town", prompt: "What was the name of the first town or village you lived in?" },
  { id: "childhood_job", prompt: "What job did you first want to do when you were young?" },
  { id: "memorable_teacher", prompt: "What was the name of a teacher you remember well?" },
  { id: "childhood_friend", prompt: "What was the first name of a childhood friend?" },
  { id: "first_book", prompt: "What was the title or name of a book you remember enjoying?" },
  { id: "first_team", prompt: "What was the name of a team or club you first joined?" },
  { id: "special_place", prompt: "What was the name of a place that was special to you growing up?" },
] as const;

export type ParentSecurityQuestionId = typeof PARENT_SECURITY_QUESTIONS[number]["id"];

export function getParentSecurityQuestionPrompt(id: string): string | null {
  return PARENT_SECURITY_QUESTIONS.find((question) => question.id === id)?.prompt ?? null;
}

export function normalizeSecurityAnswer(value: string): string {
  return value.normalize("NFKC").trim().replace(/\\s+/g, " ").toLocaleLowerCase("en-US");
}

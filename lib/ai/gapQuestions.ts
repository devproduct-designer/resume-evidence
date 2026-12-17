import type { GapQuestionsAnswer } from "./schemas";
import type { GapQuestions } from "./types";

/*
  Questions for one gap. Used by the server (to check the AI's questions) and
  by the browser (when the questions call fails, the loop still goes on).
  Nothing here touches the API key.
*/

const MAX_QUESTION_CHARS = 200;

// The fixed questions (plan: "if the questions call fails, a fixed question is used").
// Copy: JPG 4a ("The job post asks for …") and JPG 4d ("What did you do that was similar to …?").
export function fallbackQuestions(requirement: string): GapQuestions {
  return {
    question: `The job post asks for ${requirement}. Have you done this?`,
    followUps: ["What did you do, and what was it for?"],
    similarQuestion: `What did you do that was similar to ${requirement}?`,
  };
}

const clean = (q: string) => q.replace(/\s+/g, " ").trim();
const usable = (q: string) => !!q && q.length <= MAX_QUESTION_CHARS;

// The AI's questions, cleaned. A missing or too-long one is replaced by the fixed one.
export function checkQuestions(requirement: string, answer: GapQuestionsAnswer): { questions: GapQuestions; replaced: number } {
  const fixed = fallbackQuestions(requirement);
  let replaced = 0;
  const pick = (q: string, backup: string) => {
    const c = clean(q);
    if (usable(c)) return c;
    replaced++;
    return backup;
  };
  const followUps = answer.follow_ups.map(clean).filter(usable).slice(0, 2);
  if (followUps.length === 0) replaced++;
  return {
    questions: {
      question: pick(answer.question, fixed.question),
      followUps: followUps.length ? followUps : fixed.followUps,
      similarQuestion: pick(answer.similar_question, fixed.similarQuestion),
    },
    replaced,
  };
}

/*
  Is there enough in the user's answer to write a resume line from?
  Used in the browser (before drafting) AND on the server (before any AI call,
  and by the mock drafter), so "Hey", "ok" or "abc" never become a resume line.

  Rule (Dev): at least 3 meaningful words across all answers of one gap.
  Not meaningful: greetings and fillers ("hey", "ok", "test"), small joining
  words ("the", "and", "I"), keyboard mashing ("asdf", "aaaa"), single letters.
  Hinglish words count like any other word ("vendors ko daily call kiya" = 4).
*/

export const MIN_MEANINGFUL_WORDS = 3;

// Greetings, yes/no, "don't know" and test words.
const FILLER = new Set([
  "hi", "hey", "hello", "hii", "heyy", "hiya", "yo", "sup", "namaste", "hlo", "helo",
  "ok", "okay", "okk", "k", "kk", "fine", "cool", "nice", "good", "great", "thanks", "thank", "thx", "ty",
  "yes", "yeah", "yep", "yup", "ya", "haan", "han", "ha", "no", "nope", "nah", "na", "nahi", "nahin",
  "hmm", "hm", "umm", "um", "uh", "ah", "oh", "lol", "idk", "dunno", "nothing", "none", "nil",
  "test", "testing", "abc", "abcd", "xyz", "qwerty", "asdf", "asd", "sdf", "jkl", "zxcv", "blah", "etc",
  "something", "stuff", "things", "whatever", "same", "done", "did", "do",
]);

// Small joining words: fine inside a real answer, but not "content" on their own.
const SMALL = new Set([
  "i", "me", "my", "we", "our", "you", "it", "its", "is", "am", "are", "was", "were", "be", "been",
  "a", "an", "the", "and", "or", "but", "so", "to", "of", "in", "on", "at", "for", "with", "by", "from",
  "this", "that", "these", "those", "there", "here", "just", "also", "very", "really", "some", "all",
  "have", "has", "had", "can", "will", "would", "not", "dont", "don't", "ive", "i've", "im", "i'm",
]);

// "aaaa", "hahaha", "asdfgh": the same letter again and again, or a row of the keyboard.
function isMashing(word: string): boolean {
  if (/^(.)\1+$/.test(word)) return true; // aaaa
  if (/^(..?)\1{2,}$/.test(word)) return true; // hahaha, ababab
  return ["qwertyuiop", "asdfghjkl", "zxcvbnm"].some((row) => word.length >= 3 && row.includes(word));
}

// The meaningful words in one or more answers (lower case).
export function meaningfulWords(answers: string[]): string[] {
  const words = answers.join(" ").toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? [];
  return words
    .map((w) => w.replace(/[’]/g, "'").replace(/['-]+$/, ""))
    .filter((w) => {
      if (/^\d/.test(w)) return true; // a number the user gave ("5 vendors") counts
      if (w.length < 2) return false;
      return !FILLER.has(w) && !SMALL.has(w) && !isMashing(w);
    });
}

// true = enough to draft from. false = ask "Tell me a bit more…".
export function hasEnoughToDraft(answers: string[]): boolean {
  return meaningfulWords(answers).length >= MIN_MEANINGFUL_WORDS;
}

// "I haven't done this", "never", "nahi kiya": on "Type something else" this is a real
// answer (the card stays Not shown), even though it is short.
const NOT_DONE = /\b(haven'?t|have not|never|not done|didn'?t|did not|nahi|nahin|nhi)\b/i;
export function saysNotDone(answers: string[]): boolean {
  return NOT_DONE.test(answers.join(" "));
}

// The one check used everywhere before drafting.
export function needsMore(path: "used" | "similar" | "other", answers: string[]): boolean {
  if (path === "other" && saysNotDone(answers)) return false; // let it be declined
  return !hasEnoughToDraft(answers);
}

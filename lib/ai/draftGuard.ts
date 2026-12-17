/*
  DRAFT GUARD (CLAUDE.md "Never break these" + Dev's S5 rule 6).
  Runs in CODE on every drafted line, live or mock. The AI is never trusted to
  follow the rules by itself.

  A drafted line may only use what the user wrote. We check 4 groups of words:
  1. numbers            "5", "five", "30%"   → must be in the user's answer (Hinglish "paanch" counts as 5)
  2. tool / name words  "Tableau", "SAP"     → must be in the user's answer
  3. level words        "led", "managed", "trained" → the user must have used a word of the same family
  4. result words       "reduced", "improved" → same (Hinglish "kam hua", "badhaya", "bachaya" count)
  And: the line must be English, not empty, and not too long.
  Two more (Dev 2026-12-17), for AI drafts only:
  5. every number the user typed in digits is still in the line ("5 logon" → "a team of 5")
  6. no "I", "my" or "me"
  A line the user writes or edits in "Change" is NOT checked here (see checkEditedLine).

  Joining words and ordinary verbs ("updated", "built", "checked") are not
  checked: the AI may turn the user's meaning into clean English.
*/

export type ProblemKind =
  | "number"
  | "name"
  | "level"
  | "outcome"
  | "dropped_number"
  | "pronoun"
  | "not_english"
  | "empty"
  | "too_long";
export type DraftProblem = { kind: ProblemKind; word: string };

export const MAX_LINE_CHARS = 300;

/*
  What the line may use:
  - answers: everything the user typed (all 4 groups may come from here)
  - confirmedNames: the requirement the user said "I've used it" to (e.g.
    "Tableau dashboards"). Only its NAME words count, never a number, level or
    result word in it. Empty for Similar work and Type something else.
*/
export type DraftSources = { answers: string[]; confirmedNames?: string };

// ---------- Words ----------

// Split text into words. Keeps symbols inside a word ("C++", "C#", ".NET", "20-25").
export function wordsOf(text: string): string[] {
  return text
    .split(/[\s/]+/)
    .map((w) => w.replace(/^["'“”‘’([{]+/, "").replace(/["'“”‘’.,;:!?)\]}]+$/, ""))
    .filter(Boolean);
}

/*
  A rough word stem, so "updated" and "update", "boards" and "board" match.
  New concept: a stem is the start of a word without its ending. Example:
  "shared" → "shar", "share" → "shar".
*/
export function stem(word: string): string {
  let w = word.toLowerCase().replace(/[’']s$/, "");
  const cut = w.replace(/(ing|ed|es|s)$/, "");
  if (cut.length >= 3) w = cut;
  return w.length > 3 ? w.replace(/e$/, "") : w;
}

// Joining words: never underlined on their own, never checked.
const SMALL_WORDS = new Set(
  "a an the and or of for in on at to with by from as into per via our their my his her its this that these those".split(" "),
);

// ---------- 1. Numbers ----------

const EN_NUMBERS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60,
  seventy: 70, eighty: 80, ninety: 90, hundred: 100, thousand: 1000, million: 1_000_000,
  dozen: 12, lakh: 100_000, lakhs: 100_000, crore: 10_000_000, crores: 10_000_000,
};

// Hinglish number words. Only used on the USER's side (an English draft never has "do" = 2).
const HI_NUMBERS: Record<string, number> = {
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, chhah: 6, saat: 7,
  aath: 8, nau: 9, das: 10, gyarah: 11, barah: 12, baarah: 12, pandrah: 15, bees: 20,
  pachees: 25, tees: 30, chalis: 40, chaalis: 40, pachas: 50, pachaas: 50, sau: 100,
  hazaar: 1000, hazar: 1000, lakh: 100_000, crore: 10_000_000,
};

// Every number in a text, as plain digits: "1,200" → "1200", "20-25" → "20" and "25".
function numbersOf(text: string, withHinglish: boolean): Set<string> {
  const found = new Set<string>();
  for (const m of text.matchAll(/\d+(?:[.,]\d+)*/g)) found.add(String(Number(m[0].replace(/,/g, ""))));
  for (const w of wordsOf(text.toLowerCase())) {
    for (const part of w.split("-")) {
      const n = EN_NUMBERS[part] ?? (withHinglish ? HI_NUMBERS[part] : undefined);
      if (n !== undefined) found.add(String(n));
    }
  }
  return found;
}

// ---------- 2. Tool and name words ----------

/*
  A word that looks like a name: a capital letter in the middle of the line
  ("Tableau", "Monday"), two or more capitals ("SAP", "VLOOKUP", "PowerBI"), or
  letters mixed with digits or symbols ("S3", "C++", ".NET"). The first word of
  the line is only checked if it is all capitals or has a symbol (it starts
  with a capital anyway, as a sentence does).
*/
function looksLikeName(word: string, first: boolean): boolean {
  if (!/[A-Za-z]/.test(word)) return false;
  const capitals = (word.match(/[A-Z]/g) ?? []).length;
  const mixed = /[A-Za-z]/.test(word) && /[\d+#.]/.test(word);
  if (capitals >= 2 || mixed) return true;
  return !first && /^[A-Z]/.test(word);
}

// ---------- 3. Level words and 4. result words, in families ----------

/*
  If the draft uses a word of a family, the user's answer must have a word of
  the SAME family. "maine team lead kiya" has "lead", so "Led" is fine;
  "team ke saath kaam kiya" has none, so "Led" fails.
*/
const LEVEL: Record<string, RegExp> = {
  lead: /^(lead|leads|led|leading|leader|leaders|leadership)$/,
  manage: /^manag(e|es|ed|ing|er|ers|ement)$/,
  own: /^(own|owns|owned|owning|owner|ownership)$/,
  head: /^(head|heads|headed)$/,
  supervise: /^supervis(e|es|ed|ing|or|ors|ion)$/,
  oversee: /^(oversee|oversees|oversaw|overseeing|overseen)$/,
  direct: /^(directed|directing|director|directors)$/,
  spearhead: /^spearhead(s|ed|ing)?$/,
  mentor: /^mentor(s|ed|ing|ship)?$/,
  // Dev 2026-12-17: teaching verbs are a level too. "Showed new joiners how to…" stays as said.
  train: /^(train|trains|trained|training|trainer|trainers)$/,
  coach: /^coach(es|ed|ing)?$/,
  senior: /^(senior|principal|chief)$/,
  charge: /^(charge|incharge)$/,
};

// Result words. `hi` = Hinglish phrases in the user's answer that mean the same (Dev's list and more).
const OUTCOME: Record<string, { en: RegExp; hi?: RegExp }> = {
  reduce: {
    en: /^(reduc(e|es|ed|ing|tion|tions)|decreas(e|es|ed|ing)|lower(ed|ing)|cut|cuts|cutting|minimi[sz](e|es|ed|ing)|halved|eliminat(e|es|ed|ing))$/,
    hi: /\b(kam (hua|hui|hue|huye|kiya|kiye|ki|kar\w*|ho\w*)|ghat(a|aya|ayi|aye|i|e))\b/,
  },
  increase: {
    en: /^(increas(e|es|ed|ing)|grew|grow(s|n|ing|th)?|boost(s|ed|ing)?|rais(e|es|ed|ing)|doubl(e|ed|ing)|tripl(e|ed|ing)|maximi[sz](e|es|ed|ing)|expand(s|ed|ing)?)$/,
    hi: /\b(badh\w*|zyada (hua|kiya|kar\w*))\b/,
  },
  improve: {
    en: /^(improv(e|es|ed|ing|ement|ements)|enhanc(e|es|ed|ing)|optimi[sz](e|es|ed|ing|ation)|streamlin(e|es|ed|ing)|accelerat(e|es|ed|ing))$/,
    hi: /\b(sudhar\w*|sudhaar\w*|behtar)\b/,
  },
  save: { en: /^sav(e|es|ed|ing|ings)$/, hi: /\b(bacha\w*|bachat)\b/ },
};

function familyOf(word: string, families: Record<string, RegExp>): string | null {
  const w = word.toLowerCase();
  for (const [name, re] of Object.entries(families)) if (re.test(w)) return name;
  return null;
}

// ---------- English check ----------

// Hinglish words that are never English words (one is enough), and short ones (two are needed).
const HINGLISH_STRONG = new Set(
  "maine humne hamne mujhe kiya kiye kari karta karti karte karna banaya banayi banaye tha thi hai hain aur nahi nahin kaam saath liye raha rahi rahe wala wali wale apna apne mera meri hua hui".split(" "),
);
const HINGLISH_WEAK = new Set("ka ki ke ko se mein bhi pe ye yeh woh vo".split(" "));

// Is this text Hindi / Hinglish rather than English? (Hindi script, or Hinglish words.)
export function looksNotEnglish(text: string): boolean {
  if (/[ऀ-ॿ]/.test(text)) return true;
  const words = wordsOf(text.toLowerCase());
  if (words.some((w) => HINGLISH_STRONG.has(w))) return true;
  return words.filter((w) => HINGLISH_WEAK.has(w)).length >= 2;
}

// ---------- The check ----------

export function checkDraft(line: string, sources: DraftSources): DraftProblem[] {
  const text = line.replace(/\s+/g, " ").trim();
  if (!text) return [{ kind: "empty", word: "" }];

  const problems: DraftProblem[] = [];
  const add = (kind: ProblemKind, word: string) => {
    if (!problems.some((p) => p.kind === kind && p.word.toLowerCase() === word.toLowerCase())) problems.push({ kind, word });
  };

  if (text.length > MAX_LINE_CHARS) add("too_long", "");
  if (looksNotEnglish(text)) add("not_english", "");

  const answerText = sources.answers.join("\n");
  const answerLower = answerText.toLowerCase();
  const answerWords = wordsOf(answerText);
  const answerStems = new Set(answerWords.map(stem));
  const nameStems = new Set([...answerStems, ...wordsOf(sources.confirmedNames ?? "").map(stem)]);

  // 1. Numbers: every number in the draft must be in the answer.
  const allowedNumbers = numbersOf(answerText, true);
  for (const n of numbersOf(text, false)) if (!allowedNumbers.has(n)) add("number", n);

  const draftWords = wordsOf(text);
  draftWords.forEach((word, i) => {
    // 2. Names: "Power BI" needs "power" and "bi" in the answer (capitals don't matter).
    if (looksLikeName(word, i === 0)) {
      const parts = word.split("-").filter((p) => /[A-Za-z]/.test(p));
      if (parts.some((p) => !nameStems.has(stem(p)))) add("name", word);
    }

    // 3. Level words: the same family must be in the answer.
    const level = familyOf(word, LEVEL);
    if (level && !answerWords.some((w) => familyOf(w, LEVEL) === level)) add("level", word);

    // 4. Result words: the same family in the answer, in English or Hinglish.
    for (const { en, hi } of Object.values(OUTCOME)) {
      if (!en.test(word.toLowerCase())) continue;
      const said = answerWords.some((w) => en.test(w.toLowerCase())) || (hi?.test(answerLower) ?? false);
      if (!said) add("outcome", word);
    }
  });

  // 5. Dropped numbers: every number the user typed in DIGITS must be in the line
  //    (as digits or a word: "5" or "five"). Only digits, because words like
  //    "do" (Hinglish 2) or "one" are often not numbers at all.
  const lineNumbers = numbersOf(text, false);
  for (const m of answerText.matchAll(/\d+(?:[.,]\d+)*/g)) {
    const n = String(Number(m[0].replace(/,/g, "")));
    if (!lineNumbers.has(n)) add("dropped_number", n);
  }

  // 6. No "I", "my" or "me" in a resume line ("I've" and "I'm" count too).
  for (const m of text.matchAll(/\b(i|my|me)\b/gi)) add("pronoun", m[0]);

  return problems;
}

// ---------- Underline: which words of the line are the user's own ----------

export type LinePart = { text: string; mine: boolean };

/*
  Splits the line into parts for the green underline: a part is "mine" when
  its words are in the user's answer. Joining words between two of the user's
  words are underlined too, so "stock returns and shared snapshots" is one
  line, not five. Punctuation is never underlined.
*/
export function userWordParts(line: string, answers: string[]): LinePart[] {
  const mineStems = new Set(answers.flatMap(wordsOf).map(stem));
  // Tokens: words, spaces, and the punctuation after a word.
  const tokens = line.match(/\s+|[^\s]+/g) ?? [];
  type Tok = { text: string; kind: "space" | "word" | "punct"; mine: boolean };
  const toks: Tok[] = [];
  for (const t of tokens) {
    if (/^\s+$/.test(t)) {
      toks.push({ text: t, kind: "space", mine: false });
      continue;
    }
    const m = /^(.*?)([.,;:!?)"”]*)$/.exec(t)!;
    const core = m[1];
    const isSmall = SMALL_WORDS.has(core.toLowerCase());
    const mine = !!core && !isSmall && mineStems.has(stem(core.replace(/^["“(]+/, "")));
    toks.push({ text: core, kind: "word", mine });
    if (m[2]) toks.push({ text: m[2], kind: "punct", mine: false });
  }

  // A small word or space between two of the user's words joins them.
  const isMineWord = (i: number) => toks[i]?.kind === "word" && toks[i].mine;
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.mine || t.kind === "punct") continue;
    if (t.kind === "space" || SMALL_WORDS.has(t.text.toLowerCase())) {
      // look left and right over spaces / small words to the nearest real word
      let l = i - 1;
      while (l >= 0 && (toks[l].kind === "space" || (toks[l].kind === "word" && !toks[l].mine && SMALL_WORDS.has(toks[l].text.toLowerCase())))) l--;
      let r = i + 1;
      while (r < toks.length && (toks[r].kind === "space" || (toks[r].kind === "word" && !toks[r].mine && SMALL_WORDS.has(toks[r].text.toLowerCase())))) r++;
      if (isMineWord(l) && isMineWord(r)) t.mine = true;
    }
  }

  // Join neighbours with the same "mine" value.
  const parts: LinePart[] = [];
  for (const t of toks) {
    const last = parts[parts.length - 1];
    if (last && last.mine === t.mine) last.text += t.text;
    else parts.push({ text: t.text, mine: t.mine });
  }
  return parts;
}

// ---------- A line the user typed in the edit box ("Save line") ----------

export type EditProblem = "empty" | "too_long" | "not_english";

/*
  The edit box holds the user's OWN words, so it is not checked against their
  earlier answers (Dev, point D). Only: not empty, one line, not too long, English.
*/
export function checkEditedLine(line: string): EditProblem | null {
  const text = line.replace(/\s+/g, " ").trim();
  if (!text) return "empty";
  if (text.length > MAX_LINE_CHARS) return "too_long";
  if (looksNotEnglish(text)) return "not_english";
  return null;
}

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { userWordParts } from "@/lib/ai/draftGuard";
import BotLine from "./BotLine";
import Button from "./Button";
import FieldError from "./FieldError";
import { QuestionIcon, StopIcon } from "./icons";
import { COMING_SOON } from "./s4Copy";
import { GAP } from "./s5Copy";
import { answeredBodies, formLabel, questionsFor, type ActiveGap, type EntryBody, type FormPath, type GapLoop } from "./useGapLoop";

/*
  S5 GAP LOOP CHAT (JPG 4a, 4d, 4e, 4f, 5a–5d, M4).
  Two parts:
  - the history: everything already answered, frozen (no buttons work)
  - the open piece: the one card the user is answering now
  All text is the user's own or our fixed copy, and React escapes it.
*/

// ---------- Small building blocks ----------

const CARD = "w-full max-w-[480px] rounded-xl border border-default bg-surface p-3";
const PILL = "inline-flex min-h-9 items-center rounded-full border px-3 py-1.5 text-sm leading-5";
const PILL_OFF = "border-default bg-surface text-primary";
const PILL_ON = "border-action bg-action text-white";
// Same box as every other textarea in the app (focus border comes from globals.css).
const BOX = "mt-2 block h-20 w-full resize-none rounded-lg border bg-surface px-3 py-3 text-sm text-primary placeholder:text-secondary";

// "?" + the question. `focus`: the open card's question gets keyboard focus, so it is read out.
function Question({ id, children, focus }: { id?: string; children: ReactNode; focus?: boolean }) {
  return (
    <p id={id} tabIndex={focus ? -1 : undefined} data-focus={focus || undefined} className="flex gap-2 text-base text-primary focus:outline-none">
      <QuestionIcon className="mt-0.5 h-5 w-5 shrink-0 text-secondary" />
      <span>{children}</span>
    </p>
  );
}

// "The job post asks for **Tableau dashboards**. Have you…": the requirement in bold, if the question names it.
function withBold(text: string, bold?: string): ReactNode {
  const at = bold ? text.toLowerCase().indexOf(bold.toLowerCase()) : -1;
  if (!bold || at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <strong className="font-semibold">{text.slice(at, at + bold.length)}</strong>
      {text.slice(at + bold.length)}
    </>
  );
}

// Dev decision 4: the exact job-post line under the first question.
function FromJobPost({ line }: { line?: string }) {
  if (!line) return null;
  return (
    <p className="mt-2 pl-7 text-sm leading-5 text-secondary">
      {GAP.fromJobPost} “{line}”
    </p>
  );
}

// The user's answer, on the right (JPG 4a)
function UserBubble({ text }: { text: string }) {
  return (
    <p className="ml-auto max-w-[500px] whitespace-pre-line rounded-lg border border-default bg-surface px-3 py-2 text-base leading-6 text-primary">
      {text}
    </p>
  );
}

// The drafted line, with the user's own words underlined in green (the text stays black).
function Underlined({ line, answers }: { line: string; answers: string[] }) {
  return (
    <>
      {userWordParts(line, answers).map((part, i) =>
        part.mine ? (
          <span key={i} className="underline decoration-success decoration-1 underline-offset-4">
            {part.text}
          </span>
        ) : (
          <Fragment key={i}>{part.text}</Fragment>
        ),
      )}
      <span className="sr-only"> {GAP.underlineNote}</span>
    </>
  );
}

// Quick replies after the user picked one: same look, but only a picture (the bubble below says it).
function FrozenPills({ options, picked }: { options: string[]; picked: string }) {
  return (
    <div aria-hidden="true" className="mt-3 flex flex-wrap gap-2">
      {options.map((o) => (
        <span key={o} className={`${PILL} ${o === picked ? PILL_ON : PILL_OFF}`}>
          {o}
        </span>
      ))}
    </div>
  );
}

// ---------- The history ----------

function Entry({ body }: { body: EntryBody }) {
  switch (body.kind) {
    case "label":
      return <p className="text-base text-secondary">{body.text}</p>;
    case "ask":
      return (
        <div className={CARD}>
          <Question>{withBold(body.text, body.bold)}</Question>
          {body.from && <FromJobPost line={body.from} />}
          <FrozenPills options={body.options} picked={body.picked} />
        </div>
      );
    case "user":
      return <UserBubble text={body.text} />;
    case "bot":
      return (
        <div className={CARD}>
          <p className="text-base text-primary">{body.text}</p>
          {body.sub && <p className="mt-1 text-sm leading-5 text-secondary">{body.sub}</p>}
        </div>
      );
    case "asked":
      return (
        <div>
          <BotLine>{body.label}</BotLine>
          <div className={`${CARD} mt-4 flex flex-col gap-3`}>
            {body.questions.map((q) => (
              <Question key={q}>{q}</Question>
            ))}
          </div>
        </div>
      );
    case "line":
      return (
        <div>
          <BotLine>{GAP.draftLabel}</BotLine>
          <p className={`${CARD} mt-4 text-base leading-6 text-primary`}>
            <Underlined line={body.line} answers={body.answers} />
          </p>
        </div>
      );
  }
}

// ---------- The open gap ----------

// The answer boxes (+ the role question when the resume has more than one role).
function AnswerForm({ loop, gap, path, roles }: { loop: GapLoop; gap: ActiveGap; path: FormPath; roles: string[] }) {
  const step = gap.step.name === "form" ? gap.step : null;
  const questions = questionsFor(gap, path);
  const [values, setValues] = useState<string[]>(() => step?.values ?? questions.map(() => ""));
  const [role, setRole] = useState(() => step?.role ?? (roles.length === 1 ? roles[0] : ""));
  const [error, setError] = useState<string | null>(step?.error ?? null);
  const askRole = roles.length > 1; // one role (or none found): no question (Dev, A)
  const errorId = `${gap.key}-error`;

  function send() {
    if (!values.some((v) => v.trim())) {
      setError(path === "similar" ? GAP.errors.emptySimilar : GAP.errors.empty);
      return;
    }
    if (askRole && !role) {
      setError(GAP.errors.role);
      return;
    }
    setError(null);
    loop.submitForm(path, values, role);
  }

  const boxes = questions.map((q, i) => {
    const qid = `${gap.key}-q${i}`;
    return (
      <div key={qid} className={i > 0 ? "mt-4" : ""}>
        {/* "Type something else" (JPG 5a): the box sits under the first question, with no question of its own */}
        {path !== "other" && <Question id={qid}>{q}</Question>}
        {/* Focus goes straight into the first box; its label (the question) is read out with it */}
        <textarea
          value={values[i] ?? ""}
          onChange={(e) => setValues((v) => v.map((old, j) => (j === i ? e.target.value : old)))}
          data-focus={i === 0 || undefined}
          aria-labelledby={path === "other" ? undefined : qid}
          aria-label={path === "other" ? GAP.otherQuestion : undefined}
          aria-invalid={error && error !== GAP.errors.role ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          placeholder={path === "other" ? GAP.otherPlaceholder : GAP.placeholder}
          maxLength={800}
          className={`${BOX} ${error && error !== GAP.errors.role ? "border-error" : "border-default"}`}
        />
      </div>
    );
  });

  const roleChoice = askRole && (
    <fieldset className="mt-4">
      <legend className="flex gap-2 text-base text-primary">
        <QuestionIcon className="mt-0.5 h-5 w-5 shrink-0 text-secondary" />
        {GAP.roleQuestion}
      </legend>
      {/* Native radio buttons, drawn as pills: only roles from the resume can be picked (Dev, A) */}
      <div className="mt-2 flex flex-wrap gap-2">
        {roles.map((r) => (
          <label
            key={r}
            className={`${PILL} cursor-pointer ${PILL_OFF} has-[input:checked]:border-action has-[input:checked]:bg-action has-[input:checked]:text-white has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-action`}
          >
            <input type="radio" name={`${gap.key}-role`} value={r} checked={role === r} onChange={() => setRole(r)} className="sr-only" />
            {r}
          </label>
        ))}
      </div>
    </fieldset>
  );

  const button = (
    <div className="mt-4 flex lg:justify-end">
      <Button onClick={send}>{path === "used" ? GAP.draftLine : path === "similar" ? GAP.relatedDraft : GAP.send}</Button>
    </div>
  );

  if (path === "other") {
    // JPG 5a: inside the question card, under the quick replies
    return (
      <div className={CARD}>
        <Question>{withBold(gap.questions?.question ?? "", gap.requirement)}</Question>
        <FromJobPost line={gap.jobPostLine} />
        <FrozenPills options={Object.values(GAP.replies)} picked={GAP.replies.other} />
        <div className="mt-3">{boxes}</div>
        {roleChoice}
        <FieldError id={errorId} message={error} />
        {button}
      </div>
    );
  }
  return (
    <div>
      <BotLine>{formLabel(path)}</BotLine>
      <div className={`${CARD} mt-4`}>
        {boxes}
        {roleChoice}
        <FieldError id={errorId} message={error} />
        {button}
      </div>
    </div>
  );
}

// JPG 4f: "Using only what you told me…" + green bars, with the S3 stop icon.
function DraftingLoader({ onStop }: { onStop: () => void }) {
  return (
    <div>
      <div className="flex items-center gap-2">
        <div role="status" tabIndex={-1} data-focus className="focus:outline-none">
          <BotLine>{GAP.drafting}</BotLine>
        </div>
        {/* Stop: back to the answers, nothing lost. Tooltip like S3. */}
        <span className="group relative">
          <button
            type="button"
            onClick={onStop}
            aria-label={GAP.stopDrafting}
            className="flex h-8 w-8 items-center justify-center rounded-md text-secondary hover:bg-subtle hover:text-primary"
          >
            <StopIcon className="h-5 w-5" />
          </button>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-full z-10 mt-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-action px-2 py-1 text-sm text-white shadow-md group-focus-within:block group-hover:block"
          >
            {GAP.stopDrafting}
          </span>
        </span>
      </div>
      <div aria-hidden="true" className="ml-7 mt-2 flex max-w-[422px] flex-col gap-2">
        {/* Top bar: the green line draws left to right, 1s per loop (still with reduce motion). */}
        <span className="relative h-1.5 w-full overflow-hidden rounded-full bg-highlight">
          <span className="draw-line absolute inset-0 rounded-full bg-gradient-to-r from-shown-accent/60 to-highlight" />
        </span>
        <span className="h-1.5 w-4/5 rounded-full bg-highlight" />
        <span className="h-1.5 w-3/5 rounded-full bg-highlight" />
      </div>
    </div>
  );
}

// JPG 4a (draft) and 4e (edit in place)
function DraftCard({ loop, gap }: { loop: GapLoop; gap: ActiveGap }) {
  const step = gap.step.name === "draft" ? gap.step : null;
  const [text, setText] = useState(step?.line ?? "");
  if (!step) return null;
  const errorId = `${gap.key}-edit-error`;

  if (step.editing) {
    return (
      <div>
        <BotLine>{GAP.editLabel}</BotLine>
        <div className={`${CARD} mt-4`}>
          {/* Dev's fallback, step 4: no clean English line, so the user writes it */}
          {step.needsEdit && <p className="mb-2 text-base text-primary">{GAP.needsEdit}</p>}
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            data-focus
            aria-label={GAP.editBox}
            aria-invalid={step.editError ? true : undefined}
            aria-describedby={step.editError ? errorId : undefined}
            maxLength={400}
            className={`${BOX} mt-0 ${step.editError ? "border-error" : "border-default"}`}
          />
          <FieldError id={errorId} message={step.editError ?? null} />
          <div className="mt-4 flex items-center justify-end gap-4">
            <Button variant="text" onClick={loop.cancelEdit}>
              {GAP.cancel}
            </Button>
            <Button onClick={() => loop.saveEdit(text)}>{GAP.saveLine}</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <BotLine>{GAP.draftLabel}</BotLine>
      <div className={`${CARD} mt-4`}>
        <p tabIndex={-1} data-focus className="text-base leading-6 text-primary focus:outline-none">
          <Underlined line={step.line} answers={step.sources} />
        </p>
        {/* Dev, C: only when something was left out */}
        {step.leftOut.length > 0 && <p className="mt-2 text-sm leading-5 text-secondary">{GAP.leftOut(step.leftOut)}</p>}
        <div className="mt-4 flex items-center justify-end gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setText(step.line);
              loop.change();
            }}
          >
            {GAP.change}
          </Button>
          <Button onClick={loop.accept}>{GAP.looksRight}</Button>
        </div>
      </div>
    </div>
  );
}

function OpenGap({ loop, gap, roles }: { loop: GapLoop; gap: ActiveGap; roles: string[] }) {
  const s = gap.step;
  switch (s.name) {
    case "loading":
      return (
        <div className={CARD} role="status" tabIndex={-1} data-focus aria-label={GAP.loadingQuestion}>
          <span aria-hidden="true" className="block h-4 w-4/5 rounded bg-subtle" />
          <span aria-hidden="true" className="mt-2 block h-4 w-3/5 rounded bg-subtle" />
        </div>
      );
    case "choice":
      return (
        <div className={CARD}>
          <Question focus>{withBold(gap.questions?.question ?? "", gap.requirement)}</Question>
          <FromJobPost line={gap.jobPostLine} />
          <div className="mt-3 flex flex-wrap gap-2">
            {(Object.keys(GAP.replies) as (keyof typeof GAP.replies)[]).map((r) => (
              <button key={r} type="button" onClick={() => loop.pickReply(r)} className={`${PILL} ${PILL_OFF} hover:bg-subtle`}>
                {GAP.replies[r]}
              </button>
            ))}
          </div>
        </div>
      );
    case "form":
      // key: a fresh form (and its boxes) for each path
      return <AnswerForm key={`${gap.key}-${s.path}`} loop={loop} gap={gap} path={s.path} roles={roles} />;
    case "havent":
      // JPG 5c
      return (
        <div className={CARD}>
          <p tabIndex={-1} data-focus className="text-base text-primary focus:outline-none">
            {GAP.haventQuestion}
          </p>
          <div className="mt-3 flex justify-end gap-2">
            <Button variant="outline" onClick={loop.haventYes}>
              {GAP.yesSimilar}
            </Button>
            <Button onClick={loop.haventNo}>{GAP.no}</Button>
          </div>
        </div>
      );
    case "declined":
      return (
        <div className={CARD}>
          <p tabIndex={-1} data-focus className="text-base text-primary focus:outline-none">
            {GAP.declined}
          </p>
          <p className="mt-1 text-sm leading-5 text-secondary">{GAP.declinedSub}</p>
          <div className="mt-4 flex justify-end">
            <Button onClick={loop.declinedContinue}>{GAP.continue}</Button>
          </div>
        </div>
      );
    case "drafting":
      // While drafting, the answers already show as sent (frozen).
      return (
        <div className="flex flex-col gap-10">
          {answeredBodies(gap, s.path, s.values).map((body, i) => (
            <Entry key={i} body={body} />
          ))}
          <DraftingLoader onStop={loop.stopDrafting} />
        </div>
      );
    case "draft":
      // The answers show above the draft until the line is accepted (then they join the history).
      return (
        <div className="flex flex-col gap-10">
          {answeredBodies(gap, s.path, s.values).map((body, i) => (
            <Entry key={i} body={body} />
          ))}
          <DraftCard key={`${gap.key}-${s.editing}`} loop={loop} gap={gap} />
        </div>
      );
  }
}

// ---------- The whole chat ----------

export default function GapChat({ loop, roles }: { loop: GapLoop; roles: string[] }) {
  const { entries, active } = loop;
  const [buildSoon, setBuildSoon] = useState(false); // S6 not built yet
  const openRef = useRef<HTMLDivElement>(null);

  // A new open piece: keyboard focus goes to it (the old buttons are gone), and it scrolls into view.
  const stepKey = active ? `${active.key}-${active.kind === "gap" ? active.step.name + (active.step.name === "draft" ? active.step.editing : "") : ""}` : "";
  useEffect(() => {
    const target = openRef.current?.querySelector<HTMLElement>("[data-focus]");
    if (!target) return;
    target.focus({ preventScroll: true });
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
  }, [stepKey]);

  const buildButton = (
    <Button variant="confirm" onClick={() => setBuildSoon(true)}>
      {GAP.buildYourResume}
    </Button>
  );
  const soonLine = (
    <p role="status" className={buildSoon ? "mt-2 text-right text-sm text-secondary" : ""}>
      {buildSoon ? COMING_SOON : ""}
    </p>
  );

  return (
    <div className="mt-10 flex flex-col gap-10">
      {entries.map((e) => (
        <Entry key={e.key} body={e} />
      ))}

      <div ref={openRef}>
        {active?.kind === "gap" && <OpenGap loop={loop} gap={active} roles={roles} />}

        {/* Every 5 gaps (Dev decision 2) */}
        {active?.kind === "checkpoint" && (
          <div className={CARD}>
            <Question focus>{GAP.checkpoint(active.done, active.left)}</Question>
            <div className="mt-3 flex justify-end gap-2">
              <Button onClick={loop.checkpointContinue}>{GAP.continue}</Button>
              {buildButton}
            </div>
            {soonLine}
          </div>
        )}

        {/* JPG 5d */}
        {active?.kind === "all_done" && (
          <div>
            <BotLine>{GAP.allDoneLabel(active.done)}</BotLine>
            <div className={`${CARD} mt-4`}>
              <p tabIndex={-1} data-focus className="text-base text-primary focus:outline-none">
                {GAP.allDoneTitle(active.done)}
              </p>
              <p className="mt-1 text-sm leading-5 text-secondary">{GAP.allDoneSub(loop.added.lines, loop.added.related)}</p>
              <div className="mt-4 flex justify-end">{buildButton}</div>
              {soonLine}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

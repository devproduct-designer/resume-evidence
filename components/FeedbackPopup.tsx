import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { CheckError, sendFeedback } from "@/lib/ai/api";
import { EMAIL_PATTERN, FEEDBACK_COMMENT_MAX } from "@/lib/feedbackRules";
import Button from "./Button";
import FieldError from "./FieldError";
import { CheckIcon, CloseIcon } from "./icons";
import { FEEDBACK } from "./s6Copy";

/*
  S8 Feedback (JPG 8a form, 8b thank-you card).
  - Opens once, after the first PDF download. It never blocks: Skip, Close or Esc
    closes it. Desktop: a card in the corner, the page behind stays usable.
    Mobile (Dev 18 Dec): a bottom sheet that slides up over a dark backdrop;
    tapping the backdrop closes it, same as Skip.
  - 1–5 is required to Send; the comment and the email are optional.
  - Send saves it (POST /api/feedback): rating, comment, email if given, date,
    source (sample / own). The thank-you card shows ONLY after a real save.
    3 today already → "Thanks, we've got your feedback for today." (nothing saved).
    Saving failed → "Couldn't send your feedback. Try again." (everything kept).
  - The download already happened before this opens: feedback never blocks it.
*/

type FeedbackPopupProps = {
  checkId: string; // only to tell "sample" from "own"; not saved
  onClose: () => void;
  onCheckAnother: () => void; // keeps the resume, asks for a new job post
};

const SCALE = [1, 2, 3, 4, 5] as const;

// Native radio buttons drawn as the grey tiles of JPG 8a; the picked one turns black.
// Shorter than before (Dev 18 Dec): 48px tiles on mobile, 56px on desktop.
const TILE =
  "flex h-12 cursor-pointer items-center justify-center rounded-lg bg-subtle text-base font-medium text-primary hover:bg-default/60 has-[input:checked]:bg-action has-[input:checked]:text-white has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-action sm:h-14 sm:text-lg";
const BOX = "block w-full rounded-lg border bg-surface px-3 text-sm text-primary placeholder:text-secondary";

export default function FeedbackPopup({ checkId, onClose, onCheckAnother }: FeedbackPopupProps) {
  // null = the form; "thanks" = saved (8b); "limit" = 3 today already, nothing saved
  const [sent, setSent] = useState<null | "thanks" | "limit">(null);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [rating, setRating] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<{ rating?: string; email?: string }>({});
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstTileRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  // Where keyboard focus was before the popup (the Download button): it goes back there on close.
  const returnTo = useRef<HTMLElement | null>(null);

  useEffect(() => {
    returnTo.current ??= document.activeElement as HTMLElement | null;
  }, []);

  // Form open, or thank-you card open: focus its heading, so screen readers read it.
  useEffect(() => {
    headingRef.current?.focus();
  }, [sent]);

  function close() {
    returnTo.current?.focus();
    onClose();
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape") close();
  }

  function send() {
    const next: typeof errors = {};
    if (rating === null) next.rating = FEEDBACK.errors.rating;
    if (email.trim() && !EMAIL_PATTERN.test(email.trim())) next.email = FEEDBACK.errors.email;
    setErrors(next);
    if (next.rating) return firstTileRef.current?.focus();
    if (next.email) return emailRef.current?.focus();
    if (sending || rating === null) return;
    // Only these 3 fields (+ the check ID for sample / own). Never the resume or the job post.
    setSending(true);
    setSendError(null);
    sendFeedback({ rating, comment, email: email.trim() }, checkId, new AbortController().signal)
      .then(() => setSent("thanks"))
      .catch((failure) => {
        if (failure instanceof CheckError && failure.kind === "feedback_limit") setSent("limit");
        else setSendError(FEEDBACK.failed); // never pretend it was saved; the form keeps everything
      })
      .finally(() => setSending(false));
  }

  const shell =
    "fixed inset-x-0 bottom-0 z-40 max-h-[calc(100dvh-16px)] overflow-y-auto bg-surface shadow-[0_8px_32px_rgba(0,0,0,0.12)] sm:inset-x-auto sm:bottom-8 sm:right-8";
  // Mobile only: the dark backdrop. Tapping it = Skip / Close.
  const backdrop = <div aria-hidden="true" onClick={close} className="fade-in fixed inset-0 z-30 bg-scrim sm:hidden" />;

  if (sent) {
    return (
      <>
      {backdrop}
      <section
        role="dialog"
        aria-labelledby="thanks-title"
        onKeyDown={onKeyDown}
        className={`${shell} fade-in rounded-t-2xl border-l-4 border-l-shown p-4 sm:w-[440px] sm:rounded-2xl sm:p-6`}
      >
        <button
          type="button"
          onClick={close}
          aria-label={FEEDBACK.close}
          title={FEEDBACK.close}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full text-secondary hover:bg-subtle hover:text-primary"
        >
          <CloseIcon className="h-4 w-4" />
        </button>
        <h2 id="thanks-title" ref={headingRef} tabIndex={-1} className="pr-10 text-lg font-medium text-primary focus:outline-none">
          {sent === "limit" ? FEEDBACK.limit : FEEDBACK.thanks}
        </h2>
        {sent === "thanks" && <p className="mt-1 text-sm text-secondary">{FEEDBACK.thanksBody}</p>}
        <div className="mt-4 flex justify-end">
          <Button variant="outline" onClick={onCheckAnother} className="h-11 w-full sm:h-9 sm:w-auto">
            {FEEDBACK.checkAnother}
          </Button>
        </div>
      </section>
      </>
    );
  }

  return (
    <>
    {backdrop}
    <section
      role="dialog"
      aria-labelledby="feedback-title"
      onKeyDown={onKeyDown}
      // enter-sheet: slides up from the bottom on mobile, fades + rises 8px on desktop (globals.css)
      className={`${shell} enter-sheet rounded-t-2xl p-4 sm:w-[544px] sm:rounded-2xl sm:p-6`}
    >
      <p className="flex items-center gap-2 text-sm text-secondary sm:text-base">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-shown text-white">
          <CheckIcon className="h-3 w-3" />
        </span>
        {FEEDBACK.downloaded}
      </p>
      <h2 id="feedback-title" ref={headingRef} tabIndex={-1} className="mt-2 text-lg font-medium text-primary focus:outline-none sm:text-xl">
        {FEEDBACK.title}
      </h2>

      <fieldset className="mt-2" aria-describedby={errors.rating ? "rating-error" : undefined}>
        <legend className="text-sm text-secondary sm:text-base">{FEEDBACK.scaleQuestion}</legend>
        <div className="mt-3 grid grid-cols-5 gap-2 sm:gap-4">
          {SCALE.map((n) => (
            <label key={n} className={TILE}>
              <input
                ref={n === 1 ? firstTileRef : undefined}
                type="radio"
                name="rating"
                value={n}
                checked={rating === n}
                onChange={() => {
                  setRating(n);
                  setErrors((e) => ({ ...e, rating: undefined }));
                }}
                className="sr-only"
              />
              {n}
              {/* The words under 1 and 5, for screen readers on the button itself */}
              {n === 1 && <span className="sr-only">, Not useful</span>}
              {n === 5 && <span className="sr-only">, Very useful</span>}
            </label>
          ))}
        </div>
        <div aria-hidden="true" className="mt-1 flex justify-between text-sm text-secondary">
          <span>{FEEDBACK.low}</span>
          <span>{FEEDBACK.high}</span>
        </div>
        <FieldError id="rating-error" message={errors.rating ?? null} />
      </fieldset>

      <label htmlFor="feedback-comment" className="mt-4 block text-sm text-primary sm:text-base">
        {FEEDBACK.commentLabel} <span className="text-secondary">{FEEDBACK.optional}</span>
      </label>
      <textarea
        id="feedback-comment"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder={FEEDBACK.commentPlaceholder}
        maxLength={FEEDBACK_COMMENT_MAX}
        className={`${BOX} mt-2 h-16 resize-none border-default py-2`}
      />

      <label htmlFor="feedback-email" className="mt-4 block text-sm text-primary sm:text-base">
        {FEEDBACK.emailLabel}
      </label>
      <input
        id="feedback-email"
        ref={emailRef}
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          setErrors((er) => ({ ...er, email: undefined }));
        }}
        placeholder={FEEDBACK.emailPlaceholder}
        aria-invalid={errors.email ? true : undefined}
        aria-describedby={errors.email ? "email-error" : undefined}
        className={`${BOX} mt-2 h-10 ${errors.email ? "border-error" : "border-default"}`}
      />
      <FieldError id="email-error" message={errors.email ?? null} />

      <p className="mt-3 text-sm text-secondary">{FEEDBACK.privacy}</p>

      {/* Saving failed: say so, keep everything, Send tries again */}
      <div role="alert">{sendError && <p className="mt-3 text-sm text-error">{sendError}</p>}</div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button variant="outline" onClick={close} className="h-11 sm:h-10">
          {FEEDBACK.skip}
        </Button>
        <Button onClick={send} aria-busy={sending || undefined} className="h-11 sm:h-10">
          {sending ? FEEDBACK.sending : FEEDBACK.send}
        </Button>
      </div>
    </section>
    </>
  );
}

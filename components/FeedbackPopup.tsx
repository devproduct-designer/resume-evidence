import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import Button from "./Button";
import FieldError from "./FieldError";
import { CheckIcon, CloseIcon } from "./icons";
import { FEEDBACK } from "./s6Copy";

/*
  S8 Feedback (JPG 8a form, 8b thank-you card).
  - Opens once, after the first PDF download. It never blocks: the page behind
    stays usable (no dark overlay, no focus trap). Skip, Close or Esc closes it.
  - 1–5 is required to Send; the comment and the email are optional.
  - Nothing is saved yet (Dev). TODO(19 Dec): store the rating and comment with
    the anonymous counts. Until then Send only shows the thank-you card.
*/

type FeedbackPopupProps = {
  onClose: () => void;
  onCheckAnother: () => void; // keeps the resume, asks for a new job post
};

const SCALE = [1, 2, 3, 4, 5] as const;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Native radio buttons drawn as the grey tiles of JPG 8a; the picked one turns black.
const TILE =
  "flex h-14 cursor-pointer items-center justify-center rounded-lg bg-subtle text-lg font-medium text-primary hover:bg-default/60 has-[input:checked]:bg-action has-[input:checked]:text-white has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-action sm:h-[72px] sm:text-xl";
const BOX = "block w-full rounded-lg border bg-surface px-3 text-sm text-primary placeholder:text-secondary";

export default function FeedbackPopup({ onClose, onCheckAnother }: FeedbackPopupProps) {
  const [sent, setSent] = useState(false);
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
    if (email.trim() && !EMAIL.test(email.trim())) next.email = FEEDBACK.errors.email;
    setErrors(next);
    if (next.rating) return firstTileRef.current?.focus();
    if (next.email) return emailRef.current?.focus();
    // TODO(19 Dec): store { rating, comment } with the anonymous counts (and the email only if given).
    // Never log or keep the resume or the job post here.
    setSent(true);
  }

  const shell =
    "fixed inset-x-0 bottom-0 z-40 max-h-[calc(100dvh-16px)] overflow-y-auto bg-surface shadow-[0_8px_32px_rgba(0,0,0,0.12)] sm:inset-x-auto sm:bottom-8 sm:right-8";

  if (sent) {
    return (
      <section
        role="dialog"
        aria-labelledby="thanks-title"
        onKeyDown={onKeyDown}
        className={`${shell} fade-in rounded-t-2xl border-l-4 border-l-shown px-6 pb-6 pt-7 sm:w-[544px] sm:rounded-2xl sm:px-8 sm:pt-9`}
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
        <h2 id="thanks-title" ref={headingRef} tabIndex={-1} className="flex items-center gap-3 text-xl font-medium text-primary focus:outline-none">
          <span aria-hidden="true">😁</span>
          {FEEDBACK.thanks}
        </h2>
        <p className="mt-3 text-base text-secondary">{FEEDBACK.thanksBody}</p>
        <div className="mt-6 flex justify-end">
          <Button variant="outline" onClick={onCheckAnother} className="h-10">
            {FEEDBACK.checkAnother}
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section
      role="dialog"
      aria-labelledby="feedback-title"
      onKeyDown={onKeyDown}
      className={`${shell} enter-panel rounded-t-2xl px-6 pb-6 pt-6 sm:w-[544px] sm:rounded-2xl sm:px-8 sm:pt-8`}
    >
      <p className="flex items-center gap-3 text-base text-secondary">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-shown text-white">
          <CheckIcon className="h-3 w-3" />
        </span>
        {FEEDBACK.downloaded}
      </p>
      <h2 id="feedback-title" ref={headingRef} tabIndex={-1} className="mt-3 text-xl font-medium text-primary focus:outline-none">
        {FEEDBACK.title}
      </h2>

      <fieldset className="mt-2" aria-describedby={errors.rating ? "rating-error" : undefined}>
        <legend className="text-base text-secondary">{FEEDBACK.scaleQuestion}</legend>
        <div className="mt-5 grid grid-cols-5 gap-3 sm:gap-6">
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
        <div aria-hidden="true" className="mt-2 flex justify-between text-sm text-secondary">
          <span>{FEEDBACK.low}</span>
          <span>{FEEDBACK.high}</span>
        </div>
        <FieldError id="rating-error" message={errors.rating ?? null} />
      </fieldset>

      <label htmlFor="feedback-comment" className="mt-6 block text-base text-primary">
        {FEEDBACK.commentLabel} <span className="text-secondary">{FEEDBACK.optional}</span>
      </label>
      <textarea
        id="feedback-comment"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder={FEEDBACK.commentPlaceholder}
        maxLength={1000}
        className={`${BOX} mt-3 h-24 resize-none border-default py-3`}
      />

      <label htmlFor="feedback-email" className="mt-6 block text-base text-primary">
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
        className={`${BOX} mt-3 h-10 ${errors.email ? "border-error" : "border-default"}`}
      />
      <FieldError id="email-error" message={errors.email ?? null} />

      <p className="mt-4 text-sm text-secondary">{FEEDBACK.privacy}</p>

      <div className="mt-5 grid grid-cols-2 gap-2">
        <Button variant="outline" onClick={close} className="h-10">
          {FEEDBACK.skip}
        </Button>
        <Button onClick={send} className="h-10">
          {FEEDBACK.send}
        </Button>
      </div>
    </section>
  );
}

Read AGENTS.md first
@AGENTS.md

# Proofline — project rules

## What this is
Product name: **Proofline** (Dev, 23 Dec; before: "Resume Evidence" / "REvidence"). In code it lives in one place, `lib/product.ts`. Internal names stay: repo and folder `resume-evidence`, package name, cookie `rev_did`, Redis keys, env vars. The old name also stays in `docs/design/prototype-v2.html` and old log rows (history).
A tool that matches a user's own resume to a job post. For each requirement it shows the exact resume line, or says "Not shown in your resume". For gaps it asks the user short questions and drafts a line only from the user's own answer.

The user stays in control (human-in-the-loop). It is not an agent: it never acts on its own, never watches jobs, never stores anything.

## Never break these
- Never add a skill, tool, number, outcome or job title the user did not write or say. Every word in a drafted line must come from the user's answers; only small joining words ("and", "for", "in") may be added.
- No level inflation: "led", "owned", "managed a team" only if the user used those words.
- No match score or percentage. Use "shown", never "proven".
- Never promise "ATS pass" or shortlisting, and never show an ATS score. S7 says "ATS-readable format" with an info button: "Single column, selectable text, standard headings: the format ATS tools read most reliably."
- Must-have tags only when the job post itself says "must have", "required", "mandatory" or "essential" (in the line or in the nearest heading above it). Never guessed. "Additional" / "nice to have" sections are not must-have.
- Do not store resumes or job posts. Track only anonymous counts.
- Phone and email are hidden while checking and always put back in the final resume.
- Highlights and NEW tags are preview only. Never in the downloaded PDF or copied text.

## Statuses and counts
- Each requirement is exactly one card, with one of these statuses: Shown, Needs your input, Related work added, Not shown.
- shown + related + needs input + not shown = total. The same numbers appear in the chat, the board, the section headings, "View all (n)", the header pill and the Ready screen.
- A card becomes Shown only after the user taps "Looks right ✓". "Similar work" answers become Related work added and are NOT counted in "x of 12 shown".
- "I haven't done this" → No → the card stays Not shown and nothing is added.
- v1 shows no AI suggestions on cards. The AI's "similar work" line is kept in the data (`suggestion`) for evals only; Needs-your-input cards just ask.
- If the user adds 0 lines, the resume stays exactly as it was. Never fill lines in by default.
- A Shown card quotes the resume line word for word.
- A newly added line is shown with a green highlight on its card (no "Added" pill). Must-have pills stay.
- Blocker flags (location, work authorisation, level) sit above the gap cards and are never part of the count.
- Not shown cards offer "I've done this", which opens the gap loop for that card.
- A job-post line is either a requirement card or a blocker flag, never both (the card stays).
- Years of experience is always a requirement card, never a blocker, checked against the resume dates. "Level" blockers mean only job-title levels (Senior, Junior, Lead).

## Needs your input vs Not shown
- Profile = the current designation on the resume. Older roles still count as proof or hints.
- One general rule. Not shown ONLY in 2 cases:
  1. A named tool, platform, certification or industry (e.g. Amazon FBA, SAP, Figma, D2C / e-commerce) with no hint line in the resume.
  2. fields_match is false AND the requirement is core work of the job's field (not a soft skill, not normal for the person's own role). Not shown even if a weak hint exists.
- Everything else is Needs your input: weak hints, languages, everyday work, soft skills. If unsure, Needs your input. Fresher or unclear profile → always Needs your input.
- The CODE applies this rule, so the AI judges as little as possible. The AI only says what KIND of requirement a gap is (`gapCategory`, saved on the card and in the eval report):
  - soft_skill · profile_normal (everyday work of the person's OWN role) · named_item · job_field_core (core work of the job's field, not everyday for the person) · other (languages, unsure, anything else)
  - Code: named_item without a real hint line → Not shown; job_field_core while fields_match is false → Not shown; everything else → Needs your input.
- Mixed requirement (everyday task + named platform, e.g. "Pack and dispatch replenishment stock to dark store and quick commerce platforms"): the everyday part decides → Needs your input. The user then says what they actually did, and the draft uses only their words.
- Everyday tasks (picking, packing, dispatch) are never a named item. "Process" means a named method or platform (Amazon FBA, Six Sigma).
- A named item's hint line (`hintLine`) must be a real resume line; the code checks it. No real line → no hint. The hint line is data only, never shown in the UI.
- Unsure between Shown and a lower status → the lower one.
- Eval status for v1 (fixed eval set in `lib/ai/evals`, `npm run eval`): the "must" checks pass: no invented lines, all requirements found, Shown only from real lines, named tools and other-field work stable. Borderline flips (like WMS: needs input in some runs, not shown in others) are accepted for v1. Tune them in v2, after the 5-user test.
- The profile never makes anything Shown. Shown always needs an exact resume line.
- Field match: the check also returns resume field, job field and whether they match. If they don't (and the profile is clear, so never for freshers), the results show a note at the top: "Your resume is for a different kind of role than this job." / "I tailor your resume to a job post, using only what you've done. I don't rewrite it for a new field. For a closer match, use a resume that fits this role." It never blocks the results and is never part of the count (like blocker flags). Copy in `components/s4Copy.ts`.

## Drafting a line (S5)
- Route `/api/gap` (server only): step "questions" sees only the requirement + its job-post line; step "draft" sees only the questions + the user's answers. Mock by default.
- The resume line is ALWAYS English and ALWAYS passes the never-invent guard (`lib/ai/draftGuard.ts`): no number, tool/name, level word (led, managed, owned, trained, mentored, coached…) or result word (reduced, increased, improved, saved) the user didn't say, English or Hinglish ("kam hua", "badhaya", "bachaya"…). The requirement's name counts as said only after "I've used it".
- Order: draft → guard → redraft once with the problems → "translate only" try → guard → if it still fails, the edit box opens empty: "I couldn't write this one cleanly. Write it in English, in your words." Never put the user's raw Hinglish into the resume.
- The drafted line keeps the user's own verb ("Showed new joiners how to…", never "Trained" unless they said it), keeps every number they gave ("5 logon" → "a team of 5"), and never uses "I", "my" or "me". The guard blocks AI drafts that drop a number the user typed in digits or use "I" / "my" / "me" (same flow: redraft → translate only → edit box).
- These two checks are for AI drafts only. A line the user writes or edits in "Change" may use "I", "my" or "me": it's their own edit.
- A line the user types or edits is their own words: checked only for empty, one line ≤300 characters, English.
- Before drafting (browser AND server, `lib/ai/answerCheck.ts`): fewer than 3 meaningful words across the gap's answers (greetings, "ok", "abc", keyboard mashing and small joining words don't count) → no draft, no AI call: "Tell me a bit more: what did you do, and where?", answer kept in the box. Same when the AI returns an empty line. Exception: "I haven't done it" / "nahi kiya" on "Type something else" still goes on to be declined. The mock drafter follows the same rule.
- Role: buttons with the roles found in the resume (each part checked to be real resume text). Asked only with 2+ roles. Never free text.
- No role (freshers, unclear resumes): "Which project should this go under?" with buttons for the resume's projects (names checked to be real resume text) + "None of these". None of these, or no projects → the Skills / Key Skills section → else the end of the resume.
- Similar work → Related work added (blue), never Shown. "Type something else" that says the user hasn't done it → stays Not shown.
- Live draft eval: `lib/ai/evals/draftEvalSet.ts`, run with `npm run eval:draft` (dev server with AI_MODE=live and LIMITS_OFF=1). `npm run eval` also needs LIMITS_OFF=1 on the dev server, or the free-check limit stops it after 5 checks.

## Free checks and limits (v1, `lib/ai/checks.ts`, `lib/ai/store.ts`)
- Demo vs live, decided by the server for each check:
  - Sample job post + sample resume (same text, spaces and line breaks ignored) → demo: saved answers, no AI call, never counted, works after the limit too. An edited sample is own input.
  - Own input + AI_MODE=live → the real AI, counted.
  - Own input in demo (mock) mode → never run the mock on it: "Demo mode works only with the sample. Try a sample to see how it works." + "Try a sample". `?mock=…` test scenarios still run on any input, in demo mode only.
  - Stage 1 never sees the resume: the browser sends only "resume is the sample: yes/no". Stage 2 checks it against the real resume.
- The demo strip shows only while demo answers are in use: always in demo mode; in live mode only during a sample check.
- Limits per day, India time (a new day at midnight IST): 5 live checks per browser, 40 for everyone. A check = one call to `/api/requirements`; stage 2 and the gap chat belong to it.
- Each check gets a check ID, linked to the browser. It lives 2h after its LAST use (sliding: every valid request resets the 2h). `/api/match` and `/api/gap` need a valid one from the same browser, else 403 (check_invalid). A real-looking ID that Redis no longer knows (2h unused, or given back) → 403 check_expired: "This check has expired. Start a new check to continue." + "Start a new check", which keeps the job post and resume and runs a new, counted check. Gap chat: at most 30 requests per live check (questions = 1, one draft = 1); then "You've reached the limit for this check. Start a new check to continue."
- Our side fails (AI error, server error, unusable answer): the check is given back (both counts −1) and its ID stops working.
- Stop by the person still counts as a check (Dev's decision, 18 Dec): the AI cost was already spent.
- Limit messages: "You've used today's 5 free checks. Come back tomorrow, or try the sample anytime." (browser) / "Today's free checks are used up. Come back tomorrow, or try the sample anytime." (everyone). "Try a sample" fills both boxes and goes to the job post step. Inputs kept until then.
- Browser ID: cookie `rev_did`, a random UUID, HttpOnly, Secure in production, SameSite=Lax, 180 days, set on the first API call. No personal data.
- Storage: Upstash Redis (`@upstash/redis`), env KV_REST_API_URL / KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_URL / _TOKEN). Keys start with the environment (`production:`, `preview:`, `development:`). Only counters, random IDs and dates: never resume or job-post text, never an IP.
- Returning browsers (anonymous): on each counted check, the date goes into `days:{id}` (90 days). First day ever → `metric:devices_total` +1; exactly a 2nd day → `metric:devices_returning` +1.
- Redis down or slower than 1.5s → fail open: the check runs uncounted, one log line `LIMITS_DB_DOWN`. `GET /api/health` → {"limits":"ok"} or {"limits":"down"}.
- Production never uses the pretend (in-memory) database. On Vercel without the Upstash settings: no database, checks fail open (uncounted), `LIMITS_NOT_CONFIGURED` logged once, and `/api/health` → {"limits":"down","reason":"not_configured"}. The in-memory store is only for a laptop without the settings, and for tests.
- LIMITS_OFF=1 turns limits off on a laptop (for evals); ignored on Vercel.
- The $5 monthly spend limit in the Anthropic Console stays as the last safety net.
- Privacy: the privacy popup, and the privacy page when there is one, must include: "A random ID in a cookie counts your free checks for the day and whether this browser came back on another day. It isn't linked to you."

## Flow (v1)
S1 job post → S1 resume (paste or PDF) → S2 check PDF text (PDF only, editable box) → S3 checking (live steps, stop icon) + privacy choice → S4 results → S5 gap loop → S6 ready → S7 final draft + Download PDF → S8 feedback popup → Check another job post.
- Matching runs only on the text the user checked in S2.
- PDF text (`lib/resume/pdfLines.ts`): a bullet printed on several rows (also over a page break) is joined back into one line, using the place of the rows on the page. Unsure → not joined. The exact-quote guard stays as strict. Test PDF (made up): `lib/ai/evals/long-resume.pdf`, made from the .html next to it.
- Gap loop: question → quick replies (I've used it / Similar work / I haven't done this / Type something else) → 1–2 follow-ups → drafting loader → draft with the user's words underlined → "Looks right ✓" or "Change" (inline edit).
- "I'm done, build my resume" is available during the gap loop.
- Every error keeps the job post and resume the user already entered.

## Building the resume (S6–S8)
- `lib/resume/build.ts` builds the final text in the browser: the text checked in S2 (contacts included) + each added line under its role / project, at the top or end of the role (the "New lines on top" switch on S7, on by default; the preview updates at once). The role's own bullet sign is used. 0 lines → the exact same text.
- Look (`lib/resume/layout.ts`, used by BOTH the S7 preview and the PDF, so they always match): name and contact line centered; section names in capitals with a thin rule; role + company bold on the left, dates on the right of the same line; "•" bullets; Noto Sans. Only the look: every word stays, in its order; Copy text stays as written. Never name a school or template style in the UI.
- "End of the role" stops at the next line with dates after the bullets, even if the AI didn't list that role.
- S6 lists every new line (related in blue) with "Change" (same checks as a user's own edit). "Back to gaps" returns to the same chat (S4/S5 stays mounted, hidden).
- S7: preview with highlights (colour bar + light background, NEW at the end of the line). "Highlight new lines" (desktop only; always on on mobile) turns them off. Copy text and the PDF never have highlights or NEW tags.
- S7 "Copy new lines" (only when lines were added) copies ONLY the added lines, under their role without dates (`newLinesText` in build.ts). "Copy text" still copies the full resume.
- PDF: `lib/resume/pdf.ts`, jsPDF + Noto Sans (`public/fonts`, OFL), both loaded only on click. Made in the browser, never sent anywhere. Real selectable text, A4, one column. File name from the person's name. The test reads it back with pdf.js.
- S8: feedback popup after the first download only, once per visit (Start over doesn't reset it). Never blocks: Skip / Esc closes. 1–5 required; comment and email optional. Send saves it (see "Feedback and counts"); the Thank you card shows only after a real save. Download is never blocked by feedback.
- "Check another job post" keeps the checked resume and starts again at the job post.

## Agent-UX controls (decision D9, all in v1)
1. S3 shows live steps that follow the real backend stages (no fake animation).
2. S3: a stop icon stops checking in place, inputs kept, with Check again.
   The pencil on the chip opens the job post and resume for editing on the same screen.
3. "Job post line" on each Shown card shows the job-post line it matched.
4. "Not a match?" moves a card back to Needs your input, with the toast "Moved to Needs your input. I'll ask you about it."; count it anonymously (wrong-match rate).
5. After "Looks right ✓", a toast "Line added · Undo" removes the line and returns the card.

## Feedback and counts (v1, `lib/ai/feedback.ts`, `lib/ai/metrics.ts`)
- `POST /api/feedback` (same own-site check) saves `{env}:feedback:{random id}` = {rating, comment?, email?, date, source}, deleted after 365 days. source = "sample" or "own" (from the check ID; the check ID itself is not saved). Comment max 1000 characters; email optional, format checked (browser and server, `lib/feedbackRules.ts`).
- NEVER stored with feedback: resume or job-post text, answers, the browser ID, the check ID, an IP. The email links to nothing else.
- Max 3 feedback per browser per day: `{env}:lim:fb:{browser id}:{date}` (48h). Over → "Thanks, we've got your feedback for today.", nothing saved.
- Feedback is NOT fail open: Redis down → "Couldn't send your feedback. Try again." (form kept). Never pretend it was saved.
- Anonymous counts (numbers only): checks_started (live check started), gap_filled_first (first "Looks right ✓" in a check, once per check), downloads, feedback_sent (own only), wrong_match. Keys `{env}:metric:{event}:{date}` (India date, 400 days) and `{env}:metric:{event}:total` (no expiry). `{env}:metric:once:gap_filled_first:{check id}` (48h) only stops double counting.
- The sample (demo checks) is never counted in the real counts (design rule 12). It has its own counts, never mixed: sample_checks_started (sample job post + sample resume), sample_downloads. Counting runs after the answer is sent (Next.js `after()`) and skips silently if Redis fails: it never blocks or slows anyone.
- Contact email: env NEXT_PUBLIC_CONTACT_EMAIL; when it isn't set, Dev's address hey.dev.design@gmail.com (`components/LegalPage.tsx`). Never a made-up address.

## Admin dashboard (`/admin`, 24 Dec, `lib/admin/`)
- Private page for Dev: totals, funnel, daily charts for the last 14 days (India dates), sample usage on its own, feedback list. Read-only: `readDashboard` gets a store with only reading commands. The one thing /admin can write is "Exclude this browser" / "Count this browser again".
- Access: env ADMIN_PASSWORD (Dev sets it in `.env.local` and on Vercel; never ask for it, never log it). Missing → "Not configured". Session cookie `rev_admin`: signed, HttpOnly, Secure, SameSite=Strict, 8h. A new password ends every session.
- Max 5 wrong tries per IP per 15 minutes: `{env}:admin:tries:{fingerprint}`. The key holds a fingerprint made with the password, never the IP itself. NOT fail open: database down → nobody signs in.
- Shows `production:*` by default; the switch shows preview / development.
- `{env}:admin:excluded` (`lib/ai/excluded.ts`): browser IDs (rev_did) left out of every metric, sample and returning browsers included. The site's own environment only: production is excluded from the live site's /admin. Free-check limits still count them, their feedback is still saved, past counts don't change. "Count this browser again" (only shown while excluded) counts new events from then on; the ones in between stay uncounted.
- noindex, nofollow. Never put /admin in a sitemap, in robots.txt, or in a link on the site.
- Every new count or data read here must go through `isSignedIn` first.

## Speed, time limits and crashes (22 Dec)
- Stage 2 (`lib/ai/matching.ts`): live requirements are split into even groups of at most 5 that run at the same time (same prompt, effort and guard per group), then merged in job-post order. One profile for the whole check: most groups decide, a tie takes the careful side. One group fails → the whole check fails; never show unchecked requirements as Not shown. The demo isn't split.
- Time limits, shortest first (`lib/ai/deadline.ts`): one AI try 100s < whole request 110s < Vercel maxDuration 120s < browser 125s. Keep this order: if the browser hangs up first, the server thinks it's Stop and the check stays counted.
- Our timeout gives the check back; "Try again" starts a new check with the same inputs.
- Each stage logs {"event":"stage_ms","stage":…,"ms":…}. Numbers only.
- `components/FlowBoundary.tsx` catches a crash in the browser (never a white screen). The inputs and results are copied outside it, in memory only. The server log gets the error's name from a fixed list (`lib/crashNames.ts`), never its message.
- Long live test pair (made up): `lib/ai/evals/longPair.ts`. Never use a real resume.

## Pre-launch UI rules (19 Dec)
- S5: a pencil "Change answer" (icon only, tooltip on desktop, 44px tap area on mobile) inside the open gap's picked reply bubble, right of the text (like the S3 chip; for "Type something else", in the card next to the picked options), takes the person back to the 4 options: the pick leaves the chat, the boxes are cleared, focus goes to the first option. Never on finished gaps.
- Mobile (under 768px): every text input and textarea is 16px, so iPhone Safari doesn't zoom on focus. Desktop stays 14px. Never disable zoom (no maximum-scale / user-scalable=no).
- Buttons never cut their text with "…": a long label (e.g. "Start with Forecasting weekly demand") wraps to 2 lines, on every screen size.
- Location blocker: the chat says "One thing to check: this job is On-site, Berlin." (the job post's own words, plain text); the board flag keeps icon + text. When results load, keyboard focus goes to the question card's main action, never the flag.
- S6: under the bar, a small legend "Shown · Not answered · Not shown" (colour square + word) whenever the full legend isn't shown.
- Desktop S4/S5: the page itself never scrolls (it fits the screen, `[data-fit-screen]` in globals.css); chat and board scroll separately with thin, light scrollbars (`.scroll-thin`, never hidden); the board stays put. The chat follows new messages only while the person is near the bottom (150px); otherwise "↓ New message" jumps to the latest. Reduced motion: no smooth scroll. Mobile unchanged. "Draft line" is the person's own step: the chat always follows it, no "↓ New message".
- S7 header row: file name + ATS pill + ⓘ on ONE line on every size; the name gets "…" first, the pill never wraps (23 Dec, replaces "never cut off").
- Board tabs (mobile sheet): focus ring only after a key, never after a tap (`data-input` in BoardSheet + globals.css).
- S4/S5 bar legend shows "Related work added (n)" when there is some; on mobile it opens the Shown tab.

## Privacy and Terms pages
- `/privacy` and `/terms` (`components/LegalPage.tsx`), with a "Last updated" date. Footer: "Privacy" still opens the popup, which links to the full page; "Terms" links to /terms; "Built by Dev" opens https://devdesign.framer.ai in a new tab.
- "← Back" (`components/BackButton.tsx`) goes back inside our site, or home when the page was opened directly. Never to another site.
- Every line must stay true to the code. Change the page (and its date) whenever what is sent, stored or counted changes.

## Case study page (`/case-study`, version D "One idea per screen", 29 Dec)
- Four versions, one branch each: A `case-study`, B `case-study-b`, C `case-study-c`, D `case-study-d`. Same story, numbers and links; the design differs. Dev picks one.
- Grid: 12 columns, 1200px at most, 24px gutters. Every block starts and ends on a column line (`.g`, `--cols`). Spacing only 4, 8, 12, 16, 24, 32, 48, 64, 96, 128 (section gap 128, phone 80).
- Layout, like a product launch page: each section opens with a large centred heading and one big picture, and the supporting text sits below in 2 or 3 even columns (`Section` in `parts.tsx`). `band` = a pale green section (#E6F5EC) that runs to both edges of the window. Centred text sits in the middle of the grid.
- Three widths: from 1200px the menu is a rail on the left; 900 to 1199px it is a sticky row on top; below 900px one column with the phone screenshots.
- A static page: `app/case-study/page.tsx` (all the text), `parts.tsx` (section, arrow, frame, step, and other parts that repeat), `case-study.css`. Images in `public/case-study`, used as they are. Share image: `opengraph-image.png` in the same folder. The logo and "Try the live tool" go to `/`. No link to it inside the tool.
- The CSS is scoped to `.cs` (`:where(.cs) …`), so it never reaches the tool's screens. It doesn't use the app's tokens, and globals.css doesn't know about it.
- Next.js keeps the last pages in the background with `display: none`. So any rule on `body` must use `body:has(.cs:not([style*="display: none"]))`, or the tool gets the case study's background after a click on the logo.
- The text is final: change a word, number or claim only when Dev asks.
- Type sizes, laptop / phone: cover 72/42, section heading 40/30, subheading 24/21, lead 20/18, body 18/16, captions and labels 15/14, numbers 112/72 and 72/52. Nothing below 14px. At most 68 characters per line. One h1, one h2 per section, no skipped levels.
- One highlighter per section heading. Four headings use mixed weight instead (`mixed`): never both in one heading. Green text is #166534 (the paper texture makes #15803D 4.45:1).
- One frame style: a hairline and soft layered shadows (`--soft`, `--lift`). Big browser frames at the cover, step 2, decision 1 and the ending. A phone overlaps the laptop at the cover and the ending, over nothing important.
- One arrow style (`Arrow`), only where one thing leads to another. It touches both things and never crosses text.
- Second-level details sit in closed native `<details>` (`More`). Four edge cases are large, the other 8 are in "+8 more states".
- Never show another product's name in text, alt text or images.
- Section menu (`SectionMenu.tsx`, sticky, the only client component): `aria-current` marks the chapter you are reading. The chapter comes from `data-ch` on each section. The links are Next.js `Link`s, not plain `<a>`, so the browser's Back button works from the tool. The scroll listener is removed when the page is hidden or left.
- Notes on a screenshot are numbered points at every width, never on top of text. The number in the list matches the number on the picture.
- Drawn pictures must stay true to the numbers: 19 × 7 = 133 tiles, the 13 s bar is 25.5% of the 51 s bar, the contrast bars are contrast ÷ 16.1 with a line at 4.5.
- No animations, no dark mode.

## Not in v1
Login, stored resumes, Word export, job-suggestion emails, a proactive "job watcher" agent, an open free-chat box, match scores.

## Design sources
- Look: Figma file "Resume Builder", page "06 Screens (hi-fi)". Follow the screens, not the older components.
- Behaviour: the HTML prototype v2 (states, counts, copy), plus the fixes listed in the Notion Build Doc.
- If the two disagree: behaviour from v2, look from Figma. Ask Dev if still unclear.

## Design tokens (use these, not raw hex)
- bg/page #FFFCF9 · bg/surface #FFFFFF · bg/subtle #F9F9F9 · bg/highlight #85B7A1 at 20%
- text/primary #211F1E · text/secondary #6B6E7D · text/success #15803D · text/error #DC2626
- text/error-strong #B91C1C (red text on bg/blocker, 5.87:1) · text/success-strong #166534 (green text on the bg/highlight wash, 6.18:1). text/error and text/success are just under 4.5:1 on those tinted backgrounds.
- border/default #D5D6DF · border/highlight #85B7A1 at 30%
- action/primary #211F1E (black: chat actions) · action/confirm #16A34A (green: finishing actions only — Build your resume, Download PDF)
- status/shown #16A34A · status/shown-accent #0FB96F · status/needs-input #C0A400 · status/not-shown #6B6E7D · status/related-work #2A5AC1 · status/blocker #DC2626
- bg/blocker #F97066 at 10% · bg/needs-input #F8A959 at 10% · overlay/scrim #000000 at 20%
- Green #16A34A and #0FB96F are too light for text: use text/success for green text.
- Font: Geist. Spacing 4/8/12/16/24/32/48. Radius 2/4/8/12/16/20/24/full.

## Accessibility
- Every interactive element is a real button, link or input, reachable by keyboard.
- Visible focus ring: 2px #211F1E, 2px offset, on buttons, links and everything else.
- Text inputs and textareas: no ring with offset. On focus the box's own border becomes 2px #211F1E with no gap (red #DC2626 if the box has an error). The box keeps its size: nothing moves on focus.
- Icon-only buttons (like the S3 retry) need an aria-label and a tooltip ("Try again").
- Body text contrast at least 4.5:1.

## Using design skills
Installed for this project only (`.claude/skills/`, listed in `skills-lock.json`):
better-accessibility, better-interface, better-colors, build-design, interface-review (Jakub Krehel);
find-animation-opportunities, review-animations (Emil Kowalski). These rules win over anything a skill says.
- Look: the Figma JPGs in `docs/design` are the source of truth. Never change layout, colours, fonts, spacing or copy on your own. Don't use the Figma connector; use the JPGs.
- Behaviour: `docs/design/prototype-v2.html`. Never remove a loading, error or empty state that exists in v2, even if the JPG doesn't show it.
- Skills may FIND problems (accessibility, contrast, focus, keyboard, motion). Before fixing, show Dev a list: what is wrong, which rule, the exact change. Fix only what Dev approves.
- Log every approved change in `docs/design/design-changes.md`, so Dev can update Figma later.
- better-colors may only report contrast problems and suggest the closest existing token. It never changes colours on its own.
- Animations: Claude writes the animation code itself, only after Dev approves the list. Only on user actions and state changes (steps appearing, card moving, toast, popup open/close). Up to 300ms by default; longer timing or any bounce only as a suggestion in the list, with a reason. No bounce on text, no decorative motion. Always respect `prefers-reduced-motion`.
- Focus ring stays 2px #211F1E with 2px offset; text inputs and textareas use the 2px border instead (see Accessibility).
- OK to add: 44px tap areas on mobile using invisible padding only, and a "Skip to content" link that shows only on keyboard focus. Neither may change the visible layout.
- Green text: #16A34A on white is 3.30:1 (3.22:1 on bg/page) and fails 4.5:1. Green text always uses text/success #15803D (5.02:1 on white, 4.91:1 on bg/page). #16A34A and #0FB96F stay for fills, icons and the logo only.

## Stack
Next.js (App Router, TypeScript, Tailwind) on Vercel. Code on GitHub, branch `master`.
Windows + VS Code with Command Prompt (not PowerShell).
Work on a branch, check the Vercel preview, then merge to `master`.

## How to work with me (Dev)
I'm a designer learning to code. I want to understand the code, not just copy-paste it.
1. Before any code, explain in 2–3 simple lines what it does and why.
2. Say exactly which file it goes in (full path) and where in the file.
3. Put short, simple comments inside longer code.
4. For every terminal command, add one line saying what it does.
5. End with one question to check I understood.
6. When a new concept comes up, explain it in 2 lines with a simple example.
- Keep jargon low. One command or one step at a time.
- Ask before big changes (new library, new folder, deleting files).
- Small commits with clear messages.
- Never put API keys in code or chat. Keys go in `.env.local` (never committed) and Vercel env vars.
- Escape all user text before showing it (no raw HTML from user input).

## Copy rules
Plain, human, confident. No "leverage", "seamless", "unlock". No "please" or "successfully".
Fixed strings: "Not shown in your resume" · "Looks right ✓" · "I'm done, build my resume" · "Using only what you told me…" · "Every new line uses only what you told me." · "Download PDF" · toast "PDF downloaded" / "Copied" · "Okay, I won't add it. It stays as Not shown."

# Design changes log

Changes Dev approved in code that differ from the Figma JPGs.
Use this list to update Figma ("Resume Builder" → "06 Screens (hi-fi)").
When Figma is updated, tick the last column.

| Date | Screen | Change in the app | Why | Figma updated |
| --- | --- | --- | --- | --- |
| 2026-12-15 | 2b Checking + privacy choice | No upcoming ○ row. Steps appear one by one as each starts (fade + 4px slide up, 250ms). | Steps show up as the AI reaches them, so it feels like it's working. | ☐ |
| 2026-12-15 | 2b Checking + privacy choice | The green bot icon sits next to the step being worked on (gentle pulse, text shimmer) and moves between rows: down to "Before we show results" when the privacy question appears, back to the running step after the answer, then to "Results coming soon". 300ms move. | Shows where the AI's attention is. The icon never disappears. | ☐ |
| 2026-12-15 | 2b Checking + privacy choice | When the icon has moved down to the privacy question, the running step shows the → arrow in the icon's place (as in the JPG). | The running step still needs a marker while the icon is elsewhere. | ☐ |
| 2026-12-15 | 2b Checking + privacy choice | New step order (4 steps): 1 "Pulled 12 requirements from the job post" → 2 "Read your resume" → privacy question (only if a phone or email was found; the next step shows "Waiting for your answer…" with no shimmer) → 3 "Matched each requirement to your exact resume lines" → 4 "Grouped gaps so I can ask you one by one". With no phone/email, no question: it goes straight on. | Privacy: the resume is read in the browser, and matching (the first time the resume could be sent) starts only after the answer. | ☐ |
| 2026-12-15 | 2b Checking + privacy choice | No layout shift: the height of all 4 step rows is reserved from the start (rows not reached yet are invisible), so Stop and the privacy card never move when a step appears. | Things jumping while you read or click feels broken. | ☐ |
| 2026-12-15 | 2b Checking + privacy choice | "Before we show results" appears together with the privacy card (and the bot icon arriving), not before it. | It reads as one message. | ☐ |
| 2026-12-15 | 2b Checking + privacy choice | Each step line starts with a 20px icon spot (✓, →, or the bot icon), so step text moves about 15px right and lines up with the "Before we show results" text. | The 20px bot icon needs room next to each step, same as on bot lines. | ☐ |

// SERVER ONLY. Stage 2 in parallel batches.
import { guardMatches, guardProjects, guardRoles, toFit, type Rejections } from "./guard";
import { askMatches } from "./run";
import type { MatchAnswer } from "./schemas";
import { timed } from "./track";
import type { MatchResult, Requirement } from "./types";

/*
  One AI call for 24 requirements took longer than 50 seconds. So the list is
  split into small groups that run AT THE SAME TIME, like five people each
  checking five lines instead of one person checking all of them.
  Every group gets the same resume, the same prompt rules and the same effort.
*/
export const BATCH_SIZE = 5;

// 24 → 5, 5, 5, 5, 4. Even groups: 6 → 3 and 3, not 5 and 1.
export function splitRequirements(requirements: Requirement[], size = BATCH_SIZE): Requirement[][] {
  const groups = Math.ceil(requirements.length / size);
  const batches: Requirement[][] = [];
  let start = 0;
  for (let i = 0; i < groups; i++) {
    const end = start + Math.ceil((requirements.length - start) / (groups - i));
    batches.push(requirements.slice(start, end));
    start = end;
  }
  return batches;
}

/*
  Every group describes the same person and job, so the profile must be ONE
  answer for the whole check (otherwise the same kind of gap could get two
  different statuses). Most groups decide. A tie takes the careful side:
  "profile unclear" and "fields match" both mean Needs your input, not Not shown.
*/
export function mergeProfile(profiles: MatchAnswer["profile"][]): MatchAnswer["profile"] {
  const clear = profiles.filter((p) => p.profile_clear).length * 2 > profiles.length;
  const mismatch = profiles.filter((p) => !p.fields_match).length * 2 > profiles.length;
  const base = profiles.find((p) => p.profile_clear === clear && p.fields_match === !mismatch) ?? profiles[0];
  return { ...base, profile_clear: clear, fields_match: !mismatch };
}

export async function matchAll(
  resume: string,
  requirements: Requirement[],
  mock: string,
  signal: AbortSignal,
  live: boolean,
): Promise<{ result: MatchResult; rejections: Rejections }> {
  // The saved demo answer covers all requirements at once: no need to split it.
  const batches = live ? splitRequirements(requirements) : [requirements];

  // One group fails → the whole check fails and the others are cancelled. Never show
  // its requirements as "Not shown": nobody checked them.
  const oneFailed = new AbortController();
  const both = AbortSignal.any([signal, oneFailed.signal]);
  let answers: MatchAnswer[];
  try {
    answers = await Promise.all(
      batches.map((batch) => timed("match_batch", () => askMatches(resume, batch, mock, both, live))),
    );
  } catch (error) {
    oneFailed.abort();
    throw error;
  }

  // The guard runs on each group, against exactly the resume text that was sent.
  const profile = mergeProfile(answers.map((a) => a.profile));
  const rejections: Rejections = {};
  const cards = batches.flatMap((batch, i) => {
    const checked = guardMatches(resume, batch, { ...answers[i], profile });
    for (const [event, n] of Object.entries(checked.rejections)) rejections[event] = (rejections[event] ?? 0) + n;
    return checked.cards; // batches keep the job-post order, so the merged list does too
  });

  // Every group also lists the roles and projects. Take the fullest list that is real resume text.
  const roles = answers.map((a) => guardRoles(resume, a.roles)).reduce((a, b) => (b.roles.length > a.roles.length ? b : a));
  const projects = answers.map((a) => guardProjects(resume, a.projects)).reduce((a, b) => (b.places.length > a.places.length ? b : a));
  rejections.role_rejected = roles.rejected;
  rejections.project_rejected = projects.rejected;

  return { result: { cards, fit: toFit(profile), roles: roles.roles, projects: projects.places }, rejections };
}

// SERVER ONLY. The time limits of one request, in one place. Shortest first:
//   100s  one AI try (run.ts)
//   110s  the whole request (here): every AI call in it is cancelled, so OUR code
//         still has time to answer "timeout" and give the check back
//   120s  Vercel stops the function (maxDuration in each route). Vercel needs a plain
//         number in the route file, so it can't be imported from here.
//   125s  the browser gives up (CHECK_TIMEOUT_MS in components/s2s3Copy.ts).
//         Must stay the longest: if the browser hangs up first, the server thinks the
//         person pressed Stop, and the check would stay counted.
export const TRY_TIMEOUT_MS = 100_000;
export const REQUEST_DEADLINE_MS = 110_000;

// Ends when the person leaves / presses Stop, or when the request's time is up.
export function withDeadline(request: Request): AbortSignal {
  return AbortSignal.any([request.signal, AbortSignal.timeout(REQUEST_DEADLINE_MS)]);
}

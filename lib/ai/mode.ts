// SERVER ONLY. Which AI the app uses, from the AI_MODE setting (.env.local / Vercel).
// Mock by default: only AI_MODE=live calls the real API, so a missing setting never spends money.
// Its own small file, so the layout can ask without loading the AI SDK.
export function isLive(): boolean {
  return process.env.AI_MODE === "live";
}

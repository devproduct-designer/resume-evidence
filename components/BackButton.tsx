"use client";

import { useRouter } from "next/navigation";
import Button from "./Button";
import { ArrowLeftIcon } from "./icons";

// Is there an earlier page of OUR site to go back to? The browser's Navigation API
// counts only our own pages, so "Back" never sends anyone to another site.
// Older browsers don't have it: then any earlier page counts.
function cameFromApp(): boolean {
  const nav = (window as { navigation?: { canGoBack?: boolean } }).navigation;
  return nav?.canGoBack ?? window.history.length > 1;
}

// "← Back" on /privacy and /terms (Dev, 23 Dec): back to where the person was,
// or the home page if they opened this page directly.
export default function BackButton() {
  const router = useRouter();
  return (
    // -ml-1 = the button's own side padding: the arrow lines up with the title
    <Button variant="text" onClick={() => (cameFromApp() ? router.back() : router.push("/"))} className="-ml-1 inline-flex items-center gap-1.5">
      <ArrowLeftIcon className="h-4 w-4" />
      Back
    </Button>
  );
}

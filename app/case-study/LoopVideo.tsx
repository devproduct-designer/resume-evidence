"use client";

import { useEffect, useRef, useState } from "react";

/*
  The silent 20 second loop on the cover. Laptops get the wide one (loop.mp4). At 900px and below the text
  in it would be too small, so phones get the same video with a camera that moves in on the part that matters
  (loop-phone.mp4).
  The still picture behind it (loop.jpg, loop-phone.jpg) is in case-study.css.
  It has a pause button, and it doesn't start by itself when the person asked for reduced motion.
*/
export function LoopVideo({ label }: { label: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const el = video.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.muted = true; // browsers only start a video by themselves when it is muted
    el.play().catch(() => {}); // blocked (for example battery saver): the poster stays, the button still works
    return () => el.pause();
  }, []);

  function toggle() {
    const el = video.current;
    if (!el) return;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  }

  return (
    <div className="loop" id="hb" style={{ left: "392px", top: 0, width: "808px" }}>
      <video
        ref={video}
        muted
        loop
        playsInline
        aria-label={label}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      >
        <source src="/case-study/loop-phone.mp4" type="video/mp4" media="(max-width: 900px)" />
        <source src="/case-study/loop.mp4" type="video/mp4" />
      </video>
      <button type="button" className="pp" onClick={toggle} aria-label={playing ? "Pause the video" : "Play the video"}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d={playing ? "M7 5v10M13 5v10" : "M7 4.5v11l9-5.5z"} />
        </svg>
      </button>
    </div>
  );
}

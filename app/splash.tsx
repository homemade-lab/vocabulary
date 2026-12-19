"use client";
import { useEffect, useState } from "react";
import "./splash.css";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Resolves once every image that is (partly) on screen has loaded or failed. */
function imagesInView() {
  const visible = Array.from(document.images).filter((img) => {
    const box = img.getBoundingClientRect();
    return box.width > 0 && box.bottom > 0 && box.top < innerHeight;
  });
  return Promise.all(
    visible.map(
      (img) =>
        img.complete ||
        new Promise((resolve) => {
          img.addEventListener("load", resolve, { once: true });
          img.addEventListener("error", resolve, { once: true });
        }),
    ),
  );
}

/**
 * Loading screen, part of the server HTML so it shows on first paint. Leaves as
 * soon as the page has hydrated and its fonts and on-screen pictures are in, or
 * after 3 s. The drawing is app/icon.svg split into parts: keep them in sync.
 */
export default function Splash() {
  const [phase, setPhase] = useState<"shown" | "leaving" | "gone">("shown");
  useEffect(() => {
    let timer = 0;
    Promise.race([
      Promise.all([document.fonts.ready, imagesInView()]),
      wait(3000),
    ]).then(() => {
      setPhase("leaving");
      timer = window.setTimeout(() => setPhase("gone"), 300);
    });
    return () => clearTimeout(timer);
  }, []);
  if (phase === "gone") return null;
  return (
    <div className={phase === "leaving" ? "splash leaving" : "splash"} aria-hidden="true">
      <svg viewBox="0 0 100 112" width="150" height="168">
        <defs>
          <g id="splash-braid" fill="#543125">
            <path d="M23 64Q7 63 12 75Q3 80 9 87Q4 90 4 98Q15 99 16 90Q24 88 22 81Q31 76 23 64" />
            <path d="M12 68Q23 68 22 77Q13 76 12 68M9 79Q19 78 19 86Q11 86 9 79" fill="#854831" />
            <path d="M12 86Q0 78 2 90Q5 94 12 90Q19 99 22 90Q23 84 12 86" fill="#f65f50" />
          </g>
        </defs>
        <ellipse className="splash-shadow" cx="50" cy="106" rx="30" ry="4" fill="#76441b" />
        <g className="splash-pop">
          <g className="splash-bob">
            <use className="splash-braid" href="#splash-braid" />
            {/* Mirror on the outer group: a CSS transform on the <use> would replace it. */}
            <g transform="translate(100 0) scale(-1 1)">
              <use className="splash-braid" href="#splash-braid" />
            </g>
            <ellipse className="splash-hat" cx="50" cy="40" rx="49" ry="16" fill="#dd8a24" />
            <path fill="#543125" d="M14 62Q9 21 50 21Q91 21 86 62Q86 83 50 83T14 62" />
            <g fill="#ffba8c">
              <circle cx="19" cy="63" r="8" />
              <circle cx="81" cy="63" r="8" />
            </g>
            <path fill="#ffd6ae" d="M20 60Q20 32 50 32T80 60Q83 86 50 86T20 60" />
            <path fill="#543125" d="M16 61Q13 27 50 27T84 61Q71 59 64 43Q61 49 52 50L54 43Q49 51 36 52L39 45Q31 56 16 61" />
            <g fill="none" stroke="#402821" strokeWidth="4.6" strokeLinecap="round">
              <path className="splash-eyes" d="M36 59v4m28-4v4" />
              <path d="M44 69q6 8 12 0" />
            </g>
            <path d="M27 69h6m34 0h6" stroke="#ff8c79" strokeWidth="6" strokeLinecap="round" />
            <g className="splash-hat">
              <path fill="#ffbf36" d="M18 34Q20 2 50 2T82 34" />
              <path d="M31 17q4-6 12-7" fill="none" stroke="#ffdf7b" strokeWidth="5" strokeLinecap="round" />
              <path fill="#269362" d="M20 22Q50 14 80 22L82 32H18Z" />
              <path fill="#ffcb4a" d="M1 40Q3 26 50 26T99 40Q98 45 91 43Q50 34 9 43Q2 45 1 40" />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}

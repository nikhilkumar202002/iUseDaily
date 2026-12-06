"use client";

import { useEffect, useRef, useState } from "react";

const keywords = [
  "merge PDF",
  "compress image",
  "word counter",
  "GST calculator",
  "images to PDF",
  "remove background",
  "QR code",
  "resize photo",
  "loan EMI",
  "clean CSV file",
  "password generator",
  "invoice generator",
];

const typeDelay = 70;
const eraseDelay = 35;
const holdDelay = 1600;
const reducedMotionDelay = 2600;

/** Search input whose placeholder types out example keywords in a loop. */
export function HomeSearchInput() {
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  const [text, setText] = useState(keywords[0]);
  // Animation position survives pauses (focus/typing) so it resumes cleanly.
  const position = useRef({ index: 0, length: keywords[0].length, erasing: true });

  useEffect(() => {
    // Stop animating while the visitor is typing or the field has text.
    if (focused || value) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const state = position.current;
    let timer: ReturnType<typeof setTimeout>;

    function tick() {
      if (reduceMotion) {
        state.index = (state.index + 1) % keywords.length;
        state.length = keywords[state.index].length;
        setText(keywords[state.index]);
        timer = setTimeout(tick, reducedMotionDelay);
        return;
      }

      if (state.erasing) {
        state.length -= 1;
        if (state.length <= 0) {
          state.erasing = false;
          state.index = (state.index + 1) % keywords.length;
          state.length = 0;
        }
      } else {
        state.length += 1;
      }
      const word = keywords[state.index];
      setText(word.slice(0, state.length));

      if (!state.erasing && state.length >= word.length) {
        state.erasing = true;
        timer = setTimeout(tick, holdDelay);
      } else {
        timer = setTimeout(tick, state.erasing ? eraseDelay : typeDelay);
      }
    }

    timer = setTimeout(tick, reduceMotion ? reducedMotionDelay : holdDelay);
    return () => clearTimeout(timer);
  }, [focused, value]);

  return (
    <span className="relative flex min-w-0 flex-1 items-center">
      <input
        type="search"
        name="q"
        maxLength={120}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={focused ? "Search tools" : ""}
        className="min-h-11 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted-foreground"
      />
      {!value && !focused && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 flex items-center truncate text-base text-muted-foreground"
        >
          Try “{text}
          <span className="ml-px inline-block h-5 w-px animate-pulse bg-muted-foreground/70" />”
        </span>
      )}
    </span>
  );
}

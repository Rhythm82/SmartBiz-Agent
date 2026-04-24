import { useEffect, useState } from "react";

export function useTypingText(texts, speed = 40, delay = 2000) {
  const [index, setIndex] = useState(0);
  const [display, setDisplay] = useState("");
  const [charIndex, setCharIndex] = useState(0);

  useEffect(() => {
    const current = texts[index];

    if (charIndex < current.length) {
      const timeout = setTimeout(() => {
        setDisplay((p) => p + current[charIndex]);
        setCharIndex((c) => c + 1);
      }, speed);
      return () => clearTimeout(timeout);
    } else {
      const timeout = setTimeout(() => {
        setDisplay("");
        setCharIndex(0);
        setIndex((i) => (i + 1) % texts.length);
      }, delay);
      return () => clearTimeout(timeout);
    }
  }, [charIndex, index]);

  return display;
}

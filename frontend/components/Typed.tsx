"use client";
import { useEffect, useState } from "react";

/** Types through the lines in turn, like the genie is speaking. */
export function Typed({
  lines,
  onTalking,
}: {
  lines: string[];
  onTalking?: (talking: boolean) => void;
}) {
  const [{ line, length }, set] = useState({ line: 0, length: 0 });
  const full = lines[line];

  useEffect(() => {
    const typing = length < full.length;
    onTalking?.(typing);
    const timer = setTimeout(
      () =>
        set(
          typing
            ? { line, length: length + 1 }
            : { line: (line + 1) % lines.length, length: 0 },
        ),
      typing ? 35 : 2200,
    );
    return () => clearTimeout(timer);
  }, [line, length, full, lines.length, onTalking]);

  return (
    <span aria-label={full}>
      {full.slice(0, length)}
      <span className="caret" />
    </span>
  );
}
"use client";
import { useRef, useState } from "react";

/** Browser speech-to-text (en-IN covers English and Hinglish). */
export function useVoiceInput(onText: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const ref = useRef<any>(null);

  function toggle() {
    if (listening) return ref.current?.stop();
    const w = window as any;
    const Recognition = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Recognition) return alert("Voice input is not supported in this browser. Try Chrome.");
    const rec = new Recognition();
    rec.lang = "en-IN";
    rec.interimResults = true;
    rec.onresult = (e: any) => onText(Array.from(e.results as any[], (r: any) => r[0].transcript).join(""));
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    ref.current = rec;
    rec.start();
    setListening(true);
  }
  return { listening, toggle };
}

export function speak(text: string) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-IN";
  speechSynthesis.speak(u);
}

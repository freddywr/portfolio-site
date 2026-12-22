"use client";

import { useEffect, useRef, useState } from "react";
import { about } from "@/content/about";
import { site } from "@/content/site";
import { CopyEmail } from "./CopyEmail";
import { Glass } from "./Glass";
import { onReveal } from "./onReveal";

const TYPING = 600; // ms the three dots show before each message
const PAUSE = 300; // ms between a message landing and the next three dots
const GAP = 6; // px between bubbles, as in the CSS

type Step = { sent: number; typing: boolean; up: number[] };

/**
 * The messages over Fred's headshot. They arrive like a real chat: three dots, then the message grows out of them
 * at the bottom and the earlier ones slide up to make room. It plays every time the headshot comes back into view
 * (Fred, 22 Dec). With reduced motion, or before this has started, they are simply all there.
 */
export function Chat() {
  const chat = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<Step | null>(null);

  useEffect(() => {
    const box = chat.current;
    if (!box || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const messages = [...box.querySelectorAll<HTMLElement>(".message")];
    const dots = box.querySelector<HTMLElement>(".dots")!;
    let timer = 0;

    /** Every message starts in the bottom place, then moves up by the height of whatever comes after it. */
    const show = (sent: number, typing: boolean) => {
      const room = (from: number) => messages.slice(from).reduce((sum, message) => sum + message.offsetHeight + GAP, 0);
      const up = messages.map((_, i) => (i < sent ? room(sent) - (typing ? dots.offsetHeight + GAP : 0) : room(i + 1)));
      setStep({ sent, typing, up });
    };
    const type = (sent: number) => {
      show(sent, true);
      timer = window.setTimeout(send, TYPING, sent + 1);
    };
    const send = (sent: number) => {
      show(sent, false);
      if (sent < messages.length) timer = window.setTimeout(type, PAUSE, sent);
    };
    const hide = () => {
      clearTimeout(timer);
      show(0, false);
    };
    // Reaching the email button by keyboard brings every message in at once, so focus never lands on something unseen.
    const byKeyboard = () => box.querySelector(":focus-visible");
    const finish = () => {
      if (!byKeyboard()) return;
      clearTimeout(timer);
      show(messages.length, false);
    };
    const stop = onReveal(box, () => (byKeyboard() ? finish() : type(0)), hide, "-25%");
    box.addEventListener("focusin", finish);
    return () => {
      stop();
      box.removeEventListener("focusin", finish);
      clearTimeout(timer);
    };
  }, []);

  const lines = [
    ...about.chat.map((line) => (
      <Glass key={line}>
        <span className="words">{line}</span>
      </Glass>
    )),
    <Glass className="bright" key="email">
      <CopyEmail className="words" email={site.email} label={about.chatButton} done="Email copied" />
    </Glass>,
  ];

  return (
    <div className="chat" ref={chat}>
      {lines.map((line, i) => (
        <div
          className={!step ? "message" : i < step.sent ? "message sent" : "message unsent"}
          key={line.key}
          style={step ? { transform: `translateY(${step.up[i]}px)` } : undefined}
        >
          {line}
        </div>
      ))}
      <Glass className={step?.typing ? "dots on" : "dots"}>
        <i />
        <i />
        <i />
      </Glass>
    </div>
  );
}

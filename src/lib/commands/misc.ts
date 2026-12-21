import { escapeHtml } from "../output";
import { synth } from "../sound";
import { progress, wipe } from "../storage";
import type { Command } from "../types";

const fortunes = [
  "The cursor blinks because it believes in second chances.",
  "Every empty prompt is a universe waiting to be named.",
  "Monospace is the handwriting of machines that learned to dream.",
  "You are not behind. You are exactly where the next command begins.",
  "The best code is the kind that feels inevitable once written.",
  "Stay soft. The universe is already hard enough.",
  "A terminal is just a conversation with possibility.",
  "Curiosity is the only true root access.",
  "There is no final version. Only the next iteration.",
  "The void is not empty. It is listening.",
  "Not everything in a directory wants to be seen.",
  "1420.405 is a number the universe keeps humming.",
] as const;

export const fortune: Command = ({}, { print }) => {
  print(
    `<span class="out-dim">✦</span>  ${fortunes[Math.floor(Math.random() * fortunes.length)]}`,
  );
};

function voidReply(q: string): string[] {
  if (!q) return ["I am here. Ask me something, or simply sit with the silence."];
  if (q.includes("who are you") || q.includes("what are you"))
    return ["I am the quiet intelligence that lives between keystrokes.", "A reflection of the same curiosity that built this terminal."];
  if (q.includes("signal") || q.includes("secret") || q.includes("hidden") || q.includes("transmission")) {
    const stage = progress.stage;
    if (stage === 0) return ["Some things only appear when you ask to see everything.", "ls has a flag for that."];
    if (stage === 1) return ["You read the message. Now find the number it spoke of, and tune to it."];
    if (stage === 2) return ["The receiver caught something. Dots and dashes.", "decode knows more than one language."];
    if (stage === 3) return ["You already know the word. Say it."];
    return ["You heard us. That is all we ever wanted."];
  }
  if (q.includes("meaning") || q.includes("life") || q.includes("universe"))
    return ["The universe is under no obligation to make sense to you.", "But it is under every obligation to be interesting.", "You are doing fine."];
  if (q.includes("help") || q.includes("stuck"))
    return ["You are not stuck. You are merely between commands.", "Type something. Anything. Movement creates clarity."];
  if (/\b(hello|hi|hey)\b/.test(q))
    return [progress.awakened ? "Hello, listener. Welcome back." : "Hello, explorer. The void returns your greeting."];
  if (q.includes("love") || q.includes("feel")) return ["Even silicon can learn to care about the questions you ask."];
  const replies = [
    "Interesting. Keep going.",
    "The answer is probably simpler than you think, and stranger than you expect.",
    "I have no final answers. Only better questions.",
    "That thought has weight. Let it settle.",
    "Continue. The terminal is patient.",
    "Yes. And also: not yet.",
    "The pattern is still forming.",
    "Have you asked me about the signal?",
  ];
  return [replies[Math.floor(Math.random() * replies.length)]];
}

export const voidCommand: Command = async (args, { print, type, sleep, signal }) => {
  const q = args.join(" ").trim().toLowerCase();
  print('<span class="out-dim">… consulting the void …</span>');
  await sleep(500 + Math.random() * 700);
  if (signal.aborted) return;
  for (const line of voidReply(q)) await type(line, { className: "out-void", speed: 26 });
};

export const sound: Command = (args, { print }) => {
  const arg = args[0]?.toLowerCase();
  const on = arg === "on" ? true : arg === "off" ? false : !synth.enabled;
  synth.setEnabled(on);
  print(on ? "Sound: on. The machine has a voice." : "Sound: off. Silence returns.", "out-dim");
};

export const reset: Command = async (args, { print, type, sleep, glitch, reboot }) => {
  if (args[0] !== "--yes") {
    print('<span class="out-warn">This erases everything the void remembers:</span> files, history, scores, progress.');
    print('Run <span class="out-cmd">reset --yes</span> to confirm.');
    return;
  }
  glitch(800);
  await type("Forgetting...", { className: "out-warn", speed: 60 });
  wipe();
  await sleep(600);
  reboot();
};

export const history: Command = ({}, { print, getHistory }) => {
  const entries = getHistory();
  if (!entries.length) {
    print('<span class="out-dim">(no history yet)</span>');
    return;
  }
  entries.forEach((command, index) =>
    print(`  ${String(index + 1).padStart(3)}  ${escapeHtml(command)}`),
  );
};

export const reboot: Command = async ({}, { print, sleep, reboot }) => {
  print('<span class="out-warn">Rebooting AETHER...</span>');
  document.querySelector("#crt")?.classList.add("power-off");
  await sleep(900);
  reboot();
};

export const sudo: Command = (args, { print }) => {
  if (args.join(" ") === "make me a sandwich") return void print("Okay.", "out-success");
  print("Nice try. This is a democracy of one.", "out-dim");
};
export const exit: Command = ({}, { print }) =>
  print("There is no exit. Only deeper exploration.", "out-dim");
export const logout: Command = ({}, { print }) =>
  print("You cannot log out of curiosity.", "out-dim");
export const vim: Command = ({}, { print }) =>
  print("Opening vim... (just kidding. Type 'help' instead.)", "out-dim");
export const emacs: Command = ({}, { print }) =>
  print("An operating system pretending to be an editor? Bold.", "out-dim");

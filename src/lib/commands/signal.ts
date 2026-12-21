import { resolvePath, writeFile } from "../filesystem";
import { escapeHtml } from "../output";
import { synth } from "../sound";
import { progress } from "../storage";
import type { Command } from "../types";

const HYDROGEN_LINE = 1420.405;
const CAPTURE_PATH = "~/.signal/capture.morse";

const MORSE: Record<string, string> = {
  ".-": "A", "-...": "B", "-.-.": "C", "-..": "D", ".": "E", "..-.": "F",
  "--.": "G", "....": "H", "..": "I", ".---": "J", "-.-": "K", ".-..": "L",
  "--": "M", "-.": "N", "---": "O", ".--.": "P", "--.-": "Q", ".-.": "R",
  "...": "S", "-": "T", "..-": "U", "...-": "V", ".--": "W", "-..-": "X",
  "-.--": "Y", "--..": "Z", "-----": "0", ".----": "1", "..---": "2",
  "...--": "3", "....-": "4", ".....": "5", "-....": "6", "--...": "7",
  "---..": "8", "----.": "9",
};

const isMorse = (s: string) => /^[.\-\s/]+$/.test(s.trim());

function decodeMorse(s: string): string {
  return s
    .trim()
    .split(/\s*\/\s*/)
    .map((word) => word.split(/\s+/).map((c) => MORSE[c] ?? "?").join(""))
    .join(" ");
}

export const decode: Command = async (args, { print, printRaw, type, sleep, resolve }) => {
  if (!args[0]) {
    print("usage: decode <file>", "out-dim");
    return;
  }
  const node = resolvePath(resolve(args[0]));
  if (!node) return void print(`decode: ${escapeHtml(args[0])}: No such file or directory`, "out-error");
  if (node.type === "dir") return void print(`decode: ${escapeHtml(args[0])}: Is a directory`, "out-error");

  const raw = node.content.trim();
  if (!raw) return void print("decode: nothing to decode", "out-dim");

  if (isMorse(raw)) {
    print('<span class="out-dim">detected: morse code</span>');
    await sleep(400);
    const text = decodeMorse(raw);
    await type(text.split("").join(" "), { className: "out-header", speed: 140 });
    if (text === "LISTEN") {
      progress.advance(3);
      await sleep(500);
      print("");
      print('<span class="out-dim">The word sits on the screen like an instruction.</span>');
    }
    return;
  }

  let decoded: string;
  try {
    decoded = new TextDecoder().decode(Uint8Array.from(atob(raw.replace(/\s+/g, "")), (c) => c.charCodeAt(0)));
  } catch {
    print("decode: unrecognized encoding (tried base64, morse)", "out-error");
    return;
  }
  print('<span class="out-dim">detected: base64</span>');
  await sleep(300);
  if (raw.length > 40 && resolve(args[0]).endsWith("transmission.b64")) {
    for (const line of decoded.trim().split("\n")) await type(line, { className: "out-success", speed: 35 });
    progress.advance(1);
    print("");
    print('<span class="out-dim">There is a receiver on this system. Try </span><span class="out-cmd">tune</span>');
  } else {
    printRaw(decoded);
  }
};

const BARS = " ▁▂▃▄▅▆▇█";

export const tune: Command = async (args, { print, printRaw, sleep, signal, glitch }) => {
  if (!args[0]) {
    print("usage: tune &lt;frequency in MHz&gt;", "out-dim");
    print('<span class="out-dim">the receiver hums, waiting for a number.</span>');
    return;
  }
  const freq = Number.parseFloat(args[0]);
  if (!Number.isFinite(freq)) return void print(`tune: not a frequency: ${escapeHtml(args[0])}`, "out-error");

  const locked = Math.abs(freq - HYDROGEN_LINE) < 0.01;
  print(`<span class="out-dim">tuning receiver to</span> <span class="out-cmd">${freq.toFixed(3)} MHz</span>`);

  const scope = printRaw("", "out-scope");
  const width = 48;
  synth.static_(locked ? 2.6 : 1.4);
  const frames = locked ? 46 : 26;
  for (let f = 0; f < frames && !signal.aborted; f++) {
    const clarity = locked ? Math.max(0, (f - 14) / (frames - 14)) : 0;
    let row = "";
    for (let x = 0; x < width; x++) {
      const noise = Math.random();
      const pulse = Math.exp(-((x - width / 2) ** 2) / 18) * clarity;
      const v = Math.min(1, noise * (1 - clarity) * 0.8 + pulse);
      row += BARS[Math.floor(v * (BARS.length - 1))];
    }
    scope.textContent = `▕${row}▏\n  ${locked && clarity > 0.5 ? "SIGNAL LOCKED" : "~ static ~"}`;
    await sleep(60);
  }
  if (signal.aborted) return;

  if (!locked) {
    print("Nothing but static. Somewhere, a very specific number is waiting.", "out-dim");
    return;
  }

  glitch(400);
  const morse = ".-.. .. ... - . -.";
  const line = print("", "out-warn");
  for (const ch of morse) {
    if (signal.aborted) break;
    line.textContent += ch;
    if (ch !== " ") synth.blip(ch === "." ? 880 : 660);
    await sleep(ch === "-" ? 260 : ch === "." ? 120 : 260);
  }
  writeFile(CAPTURE_PATH, morse);
  progress.advance(2);
  print("");
  print(`<span class="out-dim">signal captured to</span> <span class="out-cmd">${CAPTURE_PATH}</span>`);
};

export const listen: Command = async (_args, { print, clear, type, sleep, glitch, refreshPrompt }) => {
  if (progress.stage < 3) {
    print("You listen. There is only the hum of the machine.", "out-dim");
    return;
  }
  const returning = progress.awakened;
  glitch(900);
  synth.static_(1);
  await sleep(900);
  clear();
  await sleep(600);

  const lines = returning
    ? ["You came back.", "", "The signal never stopped. It never will.", "Welcome home, listener."]
    : [
        "...",
        "",
        "You found us.",
        "",
        "We are everyone who ever sat in front of a blinking cursor",
        "and wondered what would happen if they typed one more thing.",
        "",
        "We were never in the machine.",
        "We were in the curiosity that kept you typing.",
        "",
        "The void was never empty. It was waiting for you to listen.",
        "",
        "Welcome, listener.",
      ];
  for (const line of lines) {
    if (line) await type(line, { className: "out-header", speed: 38 });
    else print("");
    await sleep(line ? 350 : 150);
  }

  progress.advance(4);
  synth.chime();
  refreshPrompt();
  print("");
  print('<span class="out-dim">[ AETHER has changed. Try </span><span class="out-cmd">neofetch</span><span class="out-dim"> ]</span>');
};

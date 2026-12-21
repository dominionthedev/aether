import { HOST, USER, VERSION, KERNEL, CREATOR, CREATOR_URL } from "../config";
import { escapeHtml } from "../output";
import { synth } from "../sound";
import { load, progress } from "../storage";
import type { Command } from "../types";

const art = `
        █████╗ ███████╗████████╗██╗  ██╗███████╗██████╗ 
       ██╔══██╗██╔════╝╚══██╔══╝██║  ██║██╔════╝██╔══██╗
       ███████║█████╗     ██║   ███████║█████╗  ██████╔╝
       ██╔══██║██╔══╝     ██║   ██╔══██║██╔══╝  ██╔══██╗
       ██║  ██║███████╗   ██║   ██║  ██║███████╗██║  ██║
       ╚═╝  ╚═╝╚══════╝   ╚═╝   ╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝`;

export const about: Command = ({}, { print }) => {
  print(`<span class="out-header">AETHER Terminal OS</span>  v${VERSION}`);
  print("");
  print("A living terminal interface.");
  print("Designed as a quiet place for curiosity.");
  print("");
  print("Built with intention.");
  print("No backend. No tracking. Just you and the cursor.");
  print("");
  print(`<span class="out-dim">Built by ${CREATOR} — ${CREATOR_URL}</span>`);
};

export const neofetch: Command = ({}, { print, printRaw }) => {
  printRaw(art);
  print("");
  print(
    `  <span class="out-cmd">OS</span>       AETHER Terminal OS ${VERSION}`,
  );
  print(`  <span class="out-cmd">Host</span>     ${HOST}`);
  print(`  <span class="out-cmd">User</span>     ${progress.awakened ? "listener" : USER}`);
  print('  <span class="out-cmd">Shell</span>    aether-sh');
  print(
    '  <span class="out-cmd">Uptime</span>   ∞ (or until you close the tab)',
  );
  print(`  <span class="out-cmd">Kernel</span>   ${KERNEL}`);
  print(`  <span class="out-cmd">Sound</span>    ${synth.enabled ? "on" : "off"}`);
  print(`  <span class="out-cmd">Visits</span>   ${load<number>("visits", 1)}`);
  print(
    `  <span class="out-cmd">Signal</span>   ${
      progress.awakened
        ? '<span class="out-success">received ✦</span>'
        : `<span class="out-dim">${"▮".repeat(progress.stage)}${"▯".repeat(4 - progress.stage)}</span>`
    }`,
  );
  print(`  <span class="out-cmd">Built by</span> ${CREATOR}`);
  print("");
  print(
    "  " +
      ["--bg", "--fg-dim", "--fg", "--fg-bright", "--accent", "--warning", "--error"]
        .map((v) => `<span style="color:var(${v})">███</span>`)
        .join(""),
  );
};

export const pwd: Command = ({}, { print, getCurrentDir }) =>
  print(getCurrentDir());
export const whoami: Command = ({}, { print }) => print(USER);
export const date: Command = ({}, { print }) => print(new Date().toString());
export const echo: Command = (args, { print }) => print(escapeHtml(args.join(" ")));

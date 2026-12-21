import { BOOT_DELAY, BOOT_MESSAGES, LOGO } from "./config";
import { TerminalController } from "./controller";
import { load, progress, save } from "./storage";
import { getTerminalElements } from "./view";

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => window.setTimeout(resolve, ms));

function timeOfDay(): string {
  const h = new Date().getHours();
  if (h < 5) return "The night is deep";
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

function since(timestamp: number): string {
  const minutes = Math.round((Date.now() - timestamp) / 60_000);
  if (minutes < 2) return "moments";
  if (minutes < 60) return `${minutes} minutes`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours} hour${hours === 1 ? "" : "s"}`;
  return `${Math.round(hours / 24)} days`;
}

export async function boot(): Promise<void> {
  const elements = getTerminalElements();
  const controller = new TerminalController(elements);

  const visits = load<number>("visits", 0) + 1;
  const lastSeen = load<number | null>("lastSeen", null);
  save("visits", visits);
  save("lastSeen", Date.now());

  elements.crt.classList.toggle("awakened", progress.awakened);
  elements.bootLogo.textContent = LOGO;

  // Returning visitors get a faster boot: the void remembers them.
  const skip = new URLSearchParams(location.search).has("fast") || visits > 1;
  let skipping = false;
  const skipBoot = () => (skipping = true);
  window.addEventListener("keydown", skipBoot, { once: true });
  window.addEventListener("pointerdown", skipBoot, { once: true });

  await sleep(900); // let the CRT power on
  for (const message of BOOT_MESSAGES) {
    if (!skipping) await sleep((skip ? 90 : 280) + Math.random() * (skip ? 60 : 180) + BOOT_DELAY);
    const line = document.createElement("div");
    line.className = "boot-line";
    line.textContent = `  › ${message}`;
    elements.bootLog.appendChild(line);
  }
  window.removeEventListener("keydown", skipBoot);
  window.removeEventListener("pointerdown", skipBoot);

  await sleep(skipping ? 150 : 700);
  elements.boot.classList.add("hidden");
  elements.terminal.classList.remove("hidden");
  controller.start();
  elements.commandLine.focus();

  const output = controller.getOutput();
  if (visits === 1) {
    output.print('<span class="out-success">Welcome to AETHER</span>');
    output.print('Type <span class="out-cmd">help</span> to see available commands.');
    output.print('Type <span class="out-cmd">cat readme.txt</span> for a proper introduction.');
  } else {
    const who = progress.awakened ? "listener" : "explorer";
    output.print(`<span class="out-success">${timeOfDay()}, ${who}.</span>`);
    output.print(
      `<span class="out-dim">Visit #${visits}. ${
        lastSeen ? `You were last here ${since(lastSeen)} ago.` : ""
      } The void remembers.</span>`,
    );
    if (!progress.awakened && progress.stage > 0)
      output.print('<span class="out-dim">The signal is still out there. Ask the </span><span class="out-cmd">void</span><span class="out-dim"> if you are lost.</span>');
  }
  output.print("");
}

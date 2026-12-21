import { HOST, IDLE_TIMEOUT, USER } from "./config";
import { createCommands, type CommandMap } from "./commands";
import { Drift } from "./drift";
import { absolute, resolvePath, writeFile } from "./filesystem";
import { MatrixRain } from "./matrix";
import { TerminalOutput, escapeHtml } from "./output";
import { synth } from "./sound";
import { TerminalState } from "./state";
import { progress } from "./storage";
import { focusCommandLine } from "./view";
import type { CommandContext, TerminalElements } from "./types";

const sleep = (ms: number): Promise<void> => new Promise((r) => window.setTimeout(r, ms));

/** Split a command line into words, honouring single and double quotes. */
export function tokenize(line: string): string[] {
  const tokens: string[] = [];
  const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line))) tokens.push(m[1] ?? m[2] ?? m[3]);
  return tokens;
}

const stripTags = (html: string): string =>
  html
    .replace(/<[^>]*>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");

export class TerminalController {
  private readonly output: TerminalOutput;
  private readonly state = new TerminalState();
  private readonly matrix = new MatrixRain();
  private readonly drift = new Drift();
  private readonly commands: CommandMap;
  private historyIndex: number;
  private busy = false;
  private abort: AbortController | null = null;
  private keyHandler: ((event: KeyboardEvent) => void) | null = null;
  private idleTimer: number | null = null;

  constructor(private readonly elements: TerminalElements) {
    this.output = new TerminalOutput(elements);
    this.commands = createCommands({
      clear: () => this.output.clear(),
      matrix: ({}, { print }) => {
        const on = this.matrix.toggle();
        print(on ? "Matrix rain: on" : "Matrix rain: off", "out-dim");
      },
      drift: () => new Promise<void>((resolve) => this.drift.start(resolve)),
    });
    this.historyIndex = this.state.getHistory().length;
  }

  start(): void {
    this.updatePrompt();
    this.bindInput();
    this.resetIdle();
  }

  getOutput(): TerminalOutput {
    return this.output;
  }

  private getPrompt(): string {
    const dir = this.state.getCurrentDir();
    const user = progress.awakened ? "listener" : USER;
    return `${user}@${HOST}:${dir}$ `;
  }

  private updatePrompt(): void {
    this.elements.prompt.textContent = this.getPrompt();
    this.elements.crt.classList.toggle("awakened", progress.awakened);
  }

  glitch(ms = 260): void {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const screen = this.elements.screen;
    screen.classList.remove("glitch");
    void screen.offsetWidth;
    screen.classList.add("glitch");
    window.setTimeout(() => screen.classList.remove("glitch"), ms);
  }

  private context(signal: AbortSignal, capture: string[] | null): CommandContext {
    const print = (text = "", className = ""): HTMLElement => {
      if (capture) {
        capture.push(stripTags(text));
        return document.createElement("div");
      }
      return this.output.print(text, className);
    };
    return {
      print,
      printRaw: (text, className) => {
        if (capture) {
          capture.push(text);
          return document.createElement("pre");
        }
        return this.output.printRaw(text, className);
      },
      type: async (text, options = {}) => {
        if (capture) {
          capture.push(text);
          return;
        }
        await this.output.type(text, { ...options, signal });
      },
      clear: () => this.output.clear(),
      sleep: (ms) =>
        new Promise((resolve) => {
          if (signal.aborted) return resolve();
          const t = window.setTimeout(resolve, ms);
          signal.addEventListener("abort", () => (window.clearTimeout(t), resolve()), { once: true });
        }),
      getPrompt: () => this.getPrompt(),
      getCurrentDir: () => this.state.getCurrentDir(),
      setCurrentDir: (dir) => this.state.setCurrentDir(dir),
      getHistory: () => this.state.getHistory(),
      resolve: (path) => absolute(path, this.state.getCurrentDir()),
      matrix: () => this.matrix.toggle(),
      reboot: () => location.reload(),
      glitch: (ms) => this.glitch(ms),
      signal,
      onKey: (handler) => (this.keyHandler = handler),
      refreshPrompt: () => this.updatePrompt(),
    };
  }

  async run(raw: string, echo = true): Promise<void> {
    let line = raw.trim();
    if (echo) {
      this.output.print(
        `<span class="out-dim">${escapeHtml(this.getPrompt())}</span><span class="out-cmd">${escapeHtml(raw)}</span>`,
      );
    }
    if (!line) return;

    this.state.addHistory(line);
    this.historyIndex = this.state.getHistory().length;

    // Output redirection: `cmd > file` or `cmd >> file`
    let redirect: { path: string; append: boolean } | null = null;
    const redirectMatch = line.match(/^(.*?)\s*(>>?)\s*(\S+)\s*$/);
    if (redirectMatch && redirectMatch[1]) {
      redirect = {
        path: absolute(redirectMatch[3], this.state.getCurrentDir()),
        append: redirectMatch[2] === ">>",
      };
      line = redirectMatch[1];
    }

    const [commandName = "", ...args] = tokenize(line);
    const command = this.commands[commandName.toLowerCase()];

    if (!command) {
      synth.error();
      this.glitch();
      this.output.print(`aether-sh: command not found: ${escapeHtml(commandName)}`, "out-error");
      const suggestion = this.suggest(commandName.toLowerCase());
      this.output.print(
        suggestion
          ? `Did you mean <span class="out-cmd">${suggestion}</span>?`
          : 'Type <span class="out-cmd">help</span> for available commands.',
      );
      return;
    }

    const capture = redirect ? ([] as string[]) : null;
    this.abort = new AbortController();
    this.setBusy(true);
    try {
      await command(args, this.context(this.abort.signal, capture));
    } catch (error) {
      this.output.print(`aether-sh: ${escapeHtml(String(error))}`, "out-error");
    } finally {
      this.keyHandler = null;
      this.abort = null;
      this.setBusy(false);
    }

    if (redirect && capture) {
      const err = writeFile(redirect.path, capture.join("\n"), redirect.append);
      if (err) this.output.print(`aether-sh: ${escapeHtml(redirect.path)}: ${err}`, "out-error");
    }
    this.updatePrompt();
  }

  /** Commands the shell admits to, given how far into the signal you are. */
  private visibleCommands(): string[] {
    const stage = progress.stage;
    return Object.keys(this.commands).filter(
      (name) => !(name === "tune" && stage < 1) && !(name === "listen" && stage < 3),
    );
  }

  private suggest(name: string): string | null {
    let best: string | null = null;
    let bestScore = 3;
    for (const candidate of this.visibleCommands()) {
      const score = levenshtein(name, candidate);
      if (score < bestScore) {
        best = candidate;
        bestScore = score;
      }
    }
    return best;
  }

  private setBusy(busy: boolean): void {
    this.busy = busy;
    this.elements.inputLine.classList.toggle("busy", busy);
    if (!busy) focusCommandLine(this.elements.commandLine);
  }

  private complete(input: HTMLInputElement): void {
    const value = input.value;
    const tokens = value.split(/\s+/);
    const current = tokens.at(-1) ?? "";

    let candidates: string[];
    let prefix: string;
    if (tokens.length <= 1) {
      prefix = "";
      candidates = this.visibleCommands().filter((c) => c.startsWith(current));
    } else {
      const slash = current.lastIndexOf("/");
      prefix = slash >= 0 ? current.slice(0, slash + 1) : "";
      const partial = current.slice(slash + 1);
      const dirNode = resolvePath(absolute(prefix || ".", this.state.getCurrentDir()));
      if (dirNode?.type !== "dir") return;
      candidates = Object.entries(dirNode.children)
        .filter(([name]) => name.startsWith(partial) && (partial.startsWith(".") || !name.startsWith(".")))
        .map(([name, node]) => (node.type === "dir" ? `${name}/` : name));
    }

    if (candidates.length === 0) return;
    const head = tokens.slice(0, -1).join(" ");
    const join = (word: string) => (head ? `${head} ` : "") + prefix + word;

    if (candidates.length === 1) {
      const only = candidates[0];
      input.value = join(only) + (only.endsWith("/") ? "" : " ");
      return;
    }

    // Extend to the longest common prefix, otherwise list the options.
    const common = candidates.reduce((a, b) => {
      let i = 0;
      while (i < a.length && a[i] === b[i]) i++;
      return a.slice(0, i);
    });
    const typed = tokens.length <= 1 ? current : current.slice(prefix.length);
    if (common.length > typed.length) {
      input.value = join(common);
    } else {
      this.output.print(
        `<span class="out-dim">${escapeHtml(this.getPrompt())}</span>${escapeHtml(value)}`,
      );
      this.output.print(candidates.sort().map(escapeHtml).join("   "), "out-dim");
    }
  }

  private resetIdle(): void {
    if (this.idleTimer !== null) window.clearTimeout(this.idleTimer);
    this.idleTimer = window.setTimeout(() => {
      if (!this.busy && !this.drift.active && !document.hidden) this.drift.start(() => this.resetIdle());
      else this.resetIdle();
    }, IDLE_TIMEOUT);
  }

  /** Keep the block cursor glued to the end of the typed text. */
  private syncCursor(): void {
    const input = this.elements.commandLine;
    input.style.width = `${input.value.length + 0.5}ch`;
  }

  private bindInput(): void {
    const input = this.elements.commandLine;
    this.syncCursor();
    input.addEventListener("input", () => this.syncCursor());
    input.addEventListener("keydown", () => requestAnimationFrame(() => this.syncCursor()));

    window.addEventListener(
      "keydown",
      (event) => {
        this.resetIdle();
        if (!this.busy) return;
        if (event.key === "c" && event.ctrlKey) {
          event.preventDefault();
          this.abort?.abort();
          this.output.print("^C", "out-dim");
          return;
        }
        if (this.keyHandler) {
          event.preventDefault();
          this.keyHandler(event);
        } else if (event.target === input) {
          event.preventDefault();
        }
      },
      true,
    );

    input.addEventListener("keydown", (event) => {
      if (this.busy) return;

      if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) synth.key();

      if (event.key === "Enter") {
        event.preventDefault();
        synth.enter();
        const value = input.value;
        input.value = "";
        void this.run(value);
        return;
      }

      if (event.key === "Tab") {
        event.preventDefault();
        this.complete(input);
        return;
      }

      if (event.key === "ArrowUp") {
        event.preventDefault();
        const history = this.state.getHistory();
        if (this.historyIndex > 0) {
          this.historyIndex--;
          input.value = history[this.historyIndex] ?? "";
        }
        return;
      }

      if (event.key === "ArrowDown") {
        event.preventDefault();
        const history = this.state.getHistory();
        if (this.historyIndex < history.length - 1) {
          this.historyIndex++;
          input.value = history[this.historyIndex] ?? "";
        } else {
          this.historyIndex = history.length;
          input.value = "";
        }
        return;
      }

      if (event.key === "c" && event.ctrlKey) {
        event.preventDefault();
        this.output.print(
          `<span class="out-dim">${escapeHtml(this.getPrompt())}</span>${escapeHtml(input.value)}^C`,
        );
        input.value = "";
        return;
      }

      if (event.key === "l" && event.ctrlKey) {
        event.preventDefault();
        this.output.clear();
      }
    });

    document.addEventListener("click", () => focusCommandLine(input));
    document.addEventListener("keydown", (event) => {
      if (!this.busy && !event.ctrlKey && !event.metaKey) focusCommandLine(input);
    });
  }
}

function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

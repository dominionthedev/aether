import type { TerminalElements } from "./types";

export class TerminalOutput {
  constructor(private readonly elements: TerminalElements) {}

  print(text = "", className = ""): HTMLElement {
    const line = document.createElement("div");
    if (className) line.className = className;
    line.innerHTML = text;
    return this.append(line);
  }

  printRaw(text: string, className = "out-ascii"): HTMLElement {
    const pre = document.createElement("pre");
    pre.className = className;
    pre.textContent = text;
    return this.append(pre);
  }

  async type(
    text: string,
    { className = "", speed = 22, signal }: { className?: string; speed?: number; signal?: AbortSignal } = {},
  ): Promise<void> {
    const line = this.print("", className);
    for (let i = 0; i < text.length; i++) {
      if (signal?.aborted) {
        line.textContent = text;
        break;
      }
      line.textContent = text.slice(0, i + 1);
      this.scrollToBottom();
      const ch = text[i];
      const pause = ch === "." || ch === "," || ch === "—" ? speed * 6 : speed;
      await new Promise((r) => window.setTimeout(r, pause * (0.6 + Math.random() * 0.8)));
    }
    this.scrollToBottom();
  }

  clear(): void {
    this.elements.output.replaceChildren();
  }

  scrollToBottom(): void {
    this.elements.output.scrollTop = this.elements.output.scrollHeight;
  }

  private append<T extends HTMLElement>(el: T): T {
    this.elements.output.appendChild(el);
    this.scrollToBottom();
    return el;
  }
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

import { load, save } from "./storage";

const MAX_HISTORY = 200;

export class TerminalState {
  private history: string[] = load<string[]>("history", []);
  private currentDir = "~";

  getHistory(): readonly string[] {
    return this.history;
  }
  addHistory(command: string): void {
    if (this.history.at(-1) !== command) this.history.push(command);
    if (this.history.length > MAX_HISTORY) this.history.splice(0, this.history.length - MAX_HISTORY);
    save("history", this.history);
  }

  getCurrentDir(): string {
    return this.currentDir;
  }
  setCurrentDir(dir: string): void {
    this.currentDir = dir;
  }
}

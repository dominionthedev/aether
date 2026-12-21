export interface FileNode {
  type: "file";
  content: string;
}

export interface DirectoryNode {
  type: "dir";
  children: Record<string, FileNode | DirectoryNode>;
}

export type FsNode = FileNode | DirectoryNode;

export interface TerminalElements {
  crt: HTMLElement;
  screen: HTMLElement;
  boot: HTMLElement;
  bootLogo: HTMLElement;
  bootLog: HTMLElement;
  terminal: HTMLElement;
  output: HTMLElement;
  inputLine: HTMLElement;
  commandLine: HTMLInputElement;
  prompt: HTMLElement;
  cursor: HTMLElement;
}

export interface CommandContext {
  print: (text?: string, className?: string) => HTMLElement;
  printRaw: (text: string, className?: string) => HTMLElement;
  /** Types text out character by character. HTML is not interpreted. */
  type: (text: string, options?: { className?: string; speed?: number }) => Promise<void>;
  clear: () => void;
  sleep: (ms: number) => Promise<void>;
  getPrompt: () => string;
  getCurrentDir: () => string;
  setCurrentDir: (dir: string) => void;
  getHistory: () => readonly string[];
  /** Resolve a user-supplied path against the current directory. */
  resolve: (path: string) => string;
  matrix: () => boolean;
  reboot: () => void;
  glitch: (ms?: number) => void;
  /** Aborted when the user presses Ctrl+C. */
  signal: AbortSignal;
  /** Route raw key presses to the running program instead of the shell. */
  onKey: (handler: (event: KeyboardEvent) => void) => void;
  refreshPrompt: () => void;
}

export type Command = (
  args: string[],
  context: CommandContext,
) => unknown;

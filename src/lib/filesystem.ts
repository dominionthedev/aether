import { VERSION } from "./config";
import { load, save } from "./storage";
import type { DirectoryNode, FsNode } from "./types";

// "WE ARE STILL HERE. TUNE TO THE HYDROGEN LINE. 1420.405"
const TRANSMISSION = btoa(
  "WE ARE STILL HERE.\nTHE OLD RECEIVER STILL WORKS.\nTUNE TO THE HYDROGEN LINE: 1420.405\n",
);

function seed(): DirectoryNode {
  return {
    type: "dir",
    children: {
      "readme.txt": {
        type: "file",
        content: `AETHER Terminal OS  //  ${VERSION}

Welcome, explorer.

This is not a simulation of an operating system.
It is a simulation of the feeling of one —
the quiet hum of possibility behind a blinking cursor.

Type 'help' to begin.
Type 'ls' to see what lives here.
Type 'cat secrets.log' if you are curious.
Type 'void' when you want a conversation with the void.

Everything you write here is kept. The void remembers.

The universe is vast.
Your terminal is ready.`,
      },
      "secrets.log": {
        type: "file",
        content: `[REDACTED LOG FRAGMENT — recovered from deep archive]

00:00:01  System online.
00:00:17  Curiosity detected.
00:01:42  User began asking questions that had no final answers.
00:03:09  The terminal smiled (metaphorically).
00:07:33  Note to future self: the best interfaces are the ones
           that feel like they are listening.
00:09:58  Anomaly: something is hiding in the home directory.
           It does not show up in a plain 'ls'.
           Try looking at *all* of it.

— end of recoverable fragment —`,
      },
      "manifesto.md": {
        type: "file",
        content: `# The AETHER Manifesto

1. A cursor is a promise.
2. Every command is a small act of creation.
3. Beauty and utility are not enemies.
4. Monospace is honesty.
5. The best systems disappear into the work.
6. Stay curious.
7. Never stop exploring.`,
      },
      ".signal": {
        type: "dir",
        children: {
          "NOTICE.txt": {
            type: "file",
            content: `You found the hidden directory. Good.

Something has been arriving on an old channel.
We captured it, but it arrived wrapped in base64.

The system has a tool for this. It is called 'decode'.
  usage: decode <file>`,
          },
          "transmission.b64": { type: "file", content: TRANSMISSION },
        },
      },
      poetry: {
        type: "dir",
        children: {
          "void.txt": {
            type: "file",
            content: `In the black between keystrokes
a universe waits,
patient as phosphor,
bright as the first prompt.`,
          },
          "cursor.txt": {
            type: "file",
            content: `Blink.
Breathe.
Blink again.

The cursor never grows tired of beginning.`,
          },
        },
      },
      games: {
        type: "dir",
        children: {
          "serpent.txt": {
            type: "file",
            content: `SERPENT — a small hungry thing that lives in the terminal.

  run:      serpent
  move:     arrow keys / WASD
  pause:    p
  quit:     q or Ctrl+C

Your best score is remembered.`,
          },
        },
      },
      bin: {
        type: "dir",
        children: {
          echo: { type: "file", content: "builtin" },
          ls: { type: "file", content: "builtin" },
          cat: { type: "file", content: "builtin" },
          decode: { type: "file", content: "builtin" },
        },
      },
    },
  };
}

const STORAGE_KEY = "fs";
export let filesystem: DirectoryNode = load<DirectoryNode>(STORAGE_KEY, seed());

export function persist(): void {
  save(STORAGE_KEY, filesystem);
}

export function resetFilesystem(): void {
  filesystem = seed();
  persist();
}

/** Split a normalized absolute path ("~/a/b") into its segments. */
export function segments(path: string): string[] {
  return path.replace(/^~\/?/, "").split("/").filter(Boolean);
}

/**
 * Turn any user path into a normalized absolute path rooted at "~",
 * resolving ".", ".." and leading "/".
 */
export function absolute(path: string, cwd: string): string {
  let parts: string[];
  if (!path || path === "~") return "~";
  if (path.startsWith("~")) parts = segments(path);
  else if (path.startsWith("/")) parts = path.split("/").filter(Boolean);
  else parts = [...segments(cwd), ...path.split("/").filter(Boolean)];

  const out: string[] = [];
  for (const part of parts) {
    if (part === ".") continue;
    if (part === "..") out.pop();
    else out.push(part);
  }
  return out.length ? `~/${out.join("/")}` : "~";
}

export function resolvePath(path: string): FsNode | null {
  let node: FsNode = filesystem;
  for (const part of segments(path)) {
    if (node.type !== "dir" || !Object.hasOwn(node.children, part)) return null;
    node = node.children[part];
  }
  return node;
}

/** Returns the parent directory and base name of an absolute path. */
export function parentOf(path: string): { dir: DirectoryNode | null; name: string } {
  const parts = segments(path);
  const name = parts.pop() ?? "";
  const dir = resolvePath(parts.length ? `~/${parts.join("/")}` : "~");
  return { dir: dir?.type === "dir" ? dir : null, name };
}

export function writeFile(path: string, content: string, append = false): string | null {
  const { dir, name } = parentOf(path);
  if (!dir || !name) return "No such file or directory";
  const existing = dir.children[name];
  if (existing?.type === "dir") return "Is a directory";
  dir.children[name] = {
    type: "file",
    content: append && existing ? `${existing.content}\n${content}` : content,
  };
  persist();
  return null;
}

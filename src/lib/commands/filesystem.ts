import { parentOf, persist, resolvePath, writeFile } from "../filesystem";
import { escapeHtml } from "../output";
import type { Command, DirectoryNode } from "../types";

const display = (path: string) => escapeHtml(path);

export const ls: Command = (args, { print, getCurrentDir, resolve }) => {
  const showAll = args.some((a) => /^-\w*a/.test(a));
  const target = args.find((a) => !a.startsWith("-")) ?? getCurrentDir();
  const node = resolvePath(resolve(target));
  if (!node) {
    print(`ls: cannot access '${display(target)}': No such file or directory`, "out-error");
    return;
  }
  if (node.type === "file") {
    print(display(target.split("/").pop() ?? target));
    return;
  }
  const names = Object.keys(node.children)
    .filter((n) => showAll || !n.startsWith("."))
    .sort();
  if (showAll) names.unshift(".", "..");
  if (!names.length) {
    print('<span class="out-dim">(empty)</span>');
    return;
  }
  print(
    names
      .map((name) => {
        const child = node.children[name];
        const safe = escapeHtml(name);
        if (name === "." || name === ".." || child?.type === "dir")
          return `<span class="out-cmd">${safe}/</span>`;
        return name.startsWith(".") ? `<span class="out-warn">${safe}</span>` : safe;
      })
      .join("   "),
  );
};

export const cd: Command = (args, { print, resolve, setCurrentDir }) => {
  const target = args[0] || "~";
  const path = resolve(target);
  const node = resolvePath(path);
  if (!node || node.type !== "dir") {
    print(`cd: no such directory: ${display(target)}`, "out-error");
    return;
  }
  setCurrentDir(path);
};

export const cat: Command = (args, { print, printRaw, resolve }) => {
  if (!args[0]) {
    print("cat: missing file operand", "out-error");
    return;
  }
  for (const arg of args) {
    const node = resolvePath(resolve(arg));
    if (!node) print(`cat: ${display(arg)}: No such file or directory`, "out-error");
    else if (node.type === "dir") print(`cat: ${display(arg)}: Is a directory`, "out-error");
    else printRaw(node.content);
  }
};

export const touch: Command = (args, { print, resolve }) => {
  if (!args.length) return void print("touch: missing file operand", "out-error");
  for (const arg of args) {
    const path = resolve(arg);
    if (resolvePath(path)) continue;
    const err = writeFile(path, "");
    if (err) print(`touch: ${display(arg)}: ${err}`, "out-error");
  }
};

export const mkdir: Command = (args, { print, resolve }) => {
  if (!args.length) return void print("mkdir: missing operand", "out-error");
  for (const arg of args) {
    const { dir, name } = parentOf(resolve(arg));
    if (!dir || !name) print(`mkdir: ${display(arg)}: No such file or directory`, "out-error");
    else if (dir.children[name]) print(`mkdir: ${display(arg)}: File exists`, "out-error");
    else dir.children[name] = { type: "dir", children: {} };
  }
  persist();
};

export const rm: Command = (args, { print, resolve, glitch }) => {
  const recursive = args.some((a) => /^-\w*r/i.test(a));
  const targets = args.filter((a) => !a.startsWith("-"));
  if (!targets.length) return void print("rm: missing operand", "out-error");
  for (const arg of targets) {
    const path = resolve(arg);
    if (path === "~") {
      glitch(600);
      print("rm: the void refuses to erase itself.", "out-warn");
      continue;
    }
    const { dir, name } = parentOf(path);
    const node = dir?.children[name];
    if (!dir || !node) print(`rm: ${display(arg)}: No such file or directory`, "out-error");
    else if (node.type === "dir" && !recursive) print(`rm: ${display(arg)}: Is a directory (use -r)`, "out-error");
    else delete dir.children[name];
  }
  persist();
};

export const tree: Command = (args, { printRaw, print, getCurrentDir, resolve }) => {
  const target = args[0] ?? getCurrentDir();
  const node = resolvePath(resolve(target));
  if (!node || node.type !== "dir") return void print(`tree: ${display(target)}: not a directory`, "out-error");
  const lines = [target];
  let dirs = 0;
  let files = 0;
  const walk = (dir: DirectoryNode, indent: string): void => {
    const names = Object.keys(dir.children).filter((n) => !n.startsWith(".")).sort();
    names.forEach((name, i) => {
      const last = i === names.length - 1;
      const child = dir.children[name];
      lines.push(`${indent}${last ? "└── " : "├── "}${name}${child.type === "dir" ? "/" : ""}`);
      if (child.type === "dir") {
        dirs++;
        walk(child, indent + (last ? "    " : "│   "));
      } else files++;
    });
  };
  walk(node, "");
  lines.push("", `${dirs} directories, ${files} files`);
  printRaw(lines.join("\n"), "out-tree");
};

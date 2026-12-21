import type { Command } from "../types";

const sections: [string, [string, string][]][] = [
  [
    "SYSTEM",
    [
      ["help", "Show this list"],
      ["clear", "Clear the terminal (Ctrl+L)"],
      ["about", "About this system"],
      ["neofetch", "System information"],
      ["whoami / date / pwd", "The basics"],
      ["history", "Command history (kept between visits)"],
      ["sound [on|off]", "Give the machine a voice"],
      ["reboot", "Restart the system"],
      ["reset", "Make the void forget everything"],
    ],
  ],
  [
    "FILES",
    [
      ["ls [-a] [path]", "List directory contents"],
      ["cd [path]", "Change directory"],
      ["cat <file>", "Read a file"],
      ["tree [path]", "Draw the directory tree"],
      ["touch / mkdir <path>", "Create a file or directory"],
      ["rm [-r] <path>", "Remove something"],
      ["echo <text> > file", "Write to a file (>> appends)"],
    ],
  ],
  [
    "WONDER",
    [
      ["void [question]", "Speak with the void"],
      ["fortune", "A small piece of wisdom"],
      ["matrix", "Toggle digital rain"],
      ["drift", "Fall through the stars"],
      ["serpent", "A small hungry game"],
    ],
  ],
];

export const help: Command = ({}, { print }) => {
  print('<span class="out-header">AETHER COMMANDS</span>');
  for (const [title, rows] of sections) {
    print("");
    print(`<span class="out-dim">── ${title} ${"─".repeat(36 - title.length)}</span>`);
    for (const [cmd, desc] of rows) {
      const escaped = cmd.replace(/</g, "&lt;").replace(/>/g, "&gt;");
      print(`  <span class="out-cmd">${escaped}</span>${" ".repeat(Math.max(2, 24 - cmd.length))}${desc}`);
    }
  }
  print("");
  print('<span class="out-dim">Tab completes. Ctrl+C interrupts. Some commands are not listed.</span>');
};

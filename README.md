# AETHER

_A terminal OS from the void_

A browser terminal that feels alive: a CRT that powers on, a filesystem that
remembers you, a void that talks back, and a signal hidden somewhere inside.

## What's inside

- **A real-feeling shell**: tab completion, `Ctrl+C` to interrupt, `Ctrl+L` to
  clear, "did you mean…?" suggestions, quoted arguments, and `>` / `>>`
  redirection for any command (`fortune >> wisdom.txt`).
- **A filesystem that persists**: `touch`, `mkdir`, `rm`, `tree`, `ls -a`.
  Everything you write, plus your history, survives a reload (localStorage).
- **The void remembers**: returning visitors get a faster boot and a greeting
  that knows how long they were gone.
- **A hidden signal**: an optional puzzle you can finish in a few minutes. Start
  with `cat secrets.log`. If you get stuck, ask the `void` about the signal.
- **serpent**: a small game that runs inside the terminal.
- **drift**: a starfield screensaver. It also starts on its own after 90
  seconds idle.
- **sound**: an optional synth for key clicks, chimes and radio static (`sound on`).
- **CRT effects**: power-on/off, glass curvature, chromatic glow, and a glitch
  when things go wrong. All of them respect `prefers-reduced-motion`.

`reset --yes` wipes everything the void remembers. Add `?fast` to the URL to
skip the slow boot.

## Develop

```sh
npm install
npm run dev
```

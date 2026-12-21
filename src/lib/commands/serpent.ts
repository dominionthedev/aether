import { synth } from "../sound";
import { load, save } from "../storage";
import type { Command } from "../types";

type Point = { x: number; y: number };

const W = 30;
const H = 15;
const DIRS: Record<string, Point> = {
  ArrowUp: { x: 0, y: -1 }, w: { x: 0, y: -1 }, k: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 }, s: { x: 0, y: 1 }, j: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 }, a: { x: -1, y: 0 }, h: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 }, d: { x: 1, y: 0 }, l: { x: 1, y: 0 },
};

export const serpent: Command = ({}, { print, printRaw, onKey, signal }) =>
  new Promise<void>((resolve) => {
    let best = load<number>("serpent:best", 0);
    let snake: Point[] = [{ x: 8, y: 7 }, { x: 7, y: 7 }, { x: 6, y: 7 }];
    let dir: Point = { x: 1, y: 0 };
    const queue: Point[] = [];
    let food = place();
    let score = 0;
    let paused = false;
    let over = false;
    let timer = 0;

    const screen = printRaw("", "out-game");

    function place(): Point {
      for (;;) {
        const p = { x: Math.floor(Math.random() * W), y: Math.floor(Math.random() * H) };
        if (!snake.some((s) => s.x === p.x && s.y === p.y)) return p;
      }
    }

    function render(status = ""): void {
      const grid = Array.from({ length: H }, () => Array<string>(W).fill(" "));
      grid[food.y][food.x] = "◆";
      snake.forEach((s, i) => (grid[s.y][s.x] = i === 0 ? "@" : "o"));
      const top = `╔${"═".repeat(W)}╗`;
      const bottom = `╚${"═".repeat(W)}╝`;
      const rows = grid.map((r) => `║${r.join("")}║`);
      const hud = ` SERPENT   score ${String(score).padStart(3, "0")}   best ${String(best).padStart(3, "0")}`;
      screen.textContent = [hud, top, ...rows, bottom, status || " ←↑↓→ / wasd  ·  p pause  ·  q quit"].join("\n");
    }

    function finish(message: string): void {
      if (over) return;
      over = true;
      window.clearTimeout(timer);
      if (score > best) {
        best = score;
        save("serpent:best", best);
        message += "  NEW BEST!";
      }
      render(` ${message}`);
      print(`serpent: final score ${score}`, "out-dim");
      resolve();
    }

    function tick(): void {
      if (over) return;
      if (signal.aborted) return finish("interrupted.");
      if (!paused) {
        const next = queue.shift();
        if (next) dir = next;
        const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
        const hitWall = head.x < 0 || head.y < 0 || head.x >= W || head.y >= H;
        const hitSelf = snake.slice(0, -1).some((s) => s.x === head.x && s.y === head.y);
        if (hitWall || hitSelf) {
          synth.error();
          return finish("the serpent returns to the void.");
        }
        snake.unshift(head);
        if (head.x === food.x && head.y === food.y) {
          score++;
          synth.blip(500 + score * 20);
          food = place();
        } else snake.pop();
        render();
      }
      timer = window.setTimeout(tick, Math.max(55, 140 - score * 4));
    }

    onKey((event) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (key === "q" || key === "Escape") return finish("you let go.");
      if (key === "p" || key === " ") {
        paused = !paused;
        return render(paused ? " PAUSED — press p to continue" : "");
      }
      const next = DIRS[key];
      const last = queue.at(-1) ?? dir;
      if (next && queue.length < 3 && (next.x !== -last.x || next.y !== -last.y)) queue.push(next);
    });

    signal.addEventListener("abort", () => finish("interrupted."), { once: true });
    render();
    timer = window.setTimeout(tick, 400);
  });

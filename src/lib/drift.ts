/**
 * DRIFT — a starfield screensaver. Falls through the void until a key is
 * pressed or the pointer moves.
 */
export class Drift {
  private canvas: HTMLCanvasElement | null = null;
  private frame: number | null = null;
  private cleanup: (() => void) | null = null;

  get active(): boolean {
    return this.canvas !== null;
  }

  start(onEnd?: () => void): void {
    if (this.active) return;
    const crt = document.querySelector<HTMLElement>("#crt");
    if (!crt) return;

    const canvas = document.createElement("canvas");
    canvas.id = "drift-canvas";
    crt.appendChild(canvas);
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) return this.stop();

    const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#00ff9f";
    type Star = { x: number; y: number; z: number; pz: number };
    let stars: Star[] = [];
    let w = 0;
    let h = 0;

    const spawn = (): Star => {
      const z = Math.random() * w;
      return { x: (Math.random() - 0.5) * w * 2, y: (Math.random() - 0.5) * h * 2, z, pz: z };
    };
    const resize = (): void => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
      stars = Array.from({ length: Math.min(900, Math.floor((w * h) / 1800)) }, spawn);
    };
    resize();

    const started = performance.now();
    const words = ["you are drifting", "the void is listening", "press any key to return"];

    const draw = (now: number): void => {
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.fillRect(0, 0, w, h);
      const speed = Math.min(18, 2 + (now - started) / 600);
      ctx.strokeStyle = accent;
      ctx.fillStyle = accent;

      for (const s of stars) {
        s.pz = s.z;
        s.z -= speed;
        if (s.z < 1) {
          Object.assign(s, spawn());
          s.z = s.pz = w;
        }
        const sx = (s.x / s.z) * (w / 2) + w / 2;
        const sy = (s.y / s.z) * (h / 2) + h / 2;
        const px = (s.x / s.pz) * (w / 2) + w / 2;
        const py = (s.y / s.pz) * (h / 2) + h / 2;
        ctx.globalAlpha = Math.min(1, 1.2 - s.z / w);
        ctx.lineWidth = Math.max(0.5, 2.2 * (1 - s.z / w));
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(sx, sy);
        ctx.stroke();
      }

      const phase = ((now - started) / 4000) % words.length;
      const word = words[Math.floor(phase)];
      const t = phase % 1;
      ctx.globalAlpha = Math.sin(t * Math.PI) * 0.8;
      ctx.font = `600 ${Math.max(14, w / 60)}px "IBM Plex Mono", monospace`;
      ctx.textAlign = "center";
      ctx.shadowColor = accent;
      ctx.shadowBlur = 16;
      ctx.fillText(word, w / 2, h / 2);
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;

      this.frame = requestAnimationFrame(draw);
    };
    this.frame = requestAnimationFrame(draw);

    let armed = false;
    window.setTimeout(() => (armed = true), 400);
    const end = (event: Event): void => {
      if (!armed) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      this.stop();
      onEnd?.();
    };
    window.addEventListener("resize", resize);
    window.addEventListener("keydown", end, true);
    window.addEventListener("pointerdown", end, true);
    window.addEventListener("pointermove", end, true);
    this.cleanup = () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", end, true);
      window.removeEventListener("pointerdown", end, true);
      window.removeEventListener("pointermove", end, true);
    };
  }

  stop(): void {
    if (this.frame !== null) cancelAnimationFrame(this.frame);
    this.frame = null;
    this.cleanup?.();
    this.cleanup = null;
    const canvas = this.canvas;
    this.canvas = null;
    if (canvas) {
      canvas.classList.add("fade-out");
      window.setTimeout(() => canvas.remove(), 400);
    }
  }
}

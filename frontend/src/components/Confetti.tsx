import { useEffect, useRef } from 'react';

const COLORS = ['#f5c542', '#6fb3ff', '#ff6b6b', '#7fff7f', '#ffffff', '#d4891a'];
const PIECES = 200;
const DURATION_MS = 6000;

type Piece = { x: number; y: number; vx: number; vy: number; size: number; color: string; angle: number; spin: number };

// Confetti over the experts' win screen: falls for a few seconds, then the canvas clears itself
export function Confetti() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    // Falling from above the screen, spread out in height so they keep coming for several seconds
    const pieces: Piece[] = Array.from({ length: PIECES }, (_, i) => ({
      x: Math.random() * canvas.width,
      y: -Math.random() * canvas.height * 1.5,
      vx: (Math.random() - 0.5) * 2,
      vy: 2 + Math.random() * 3,
      size: 12 + Math.random() * 10,
      color: COLORS[i % COLORS.length],
      angle: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.2,
    }));

    const start = performance.now();
    let frame = requestAnimationFrame(function draw(now) {
      const elapsed = now - start;
      context.clearRect(0, 0, canvas.width, canvas.height);
      if (elapsed > DURATION_MS) {
        return;
      }
      // Fade out over the last second
      context.globalAlpha = Math.min(1, (DURATION_MS - elapsed) / 1000);
      for (const p of pieces) {
        // Drifting side to side like paper
        p.x += p.vx + Math.sin((elapsed / 400) + p.angle) * 1.2;
        p.y += p.vy;
        p.angle += p.spin;
        context.save();
        context.translate(p.x, p.y);
        context.rotate(p.angle);
        context.fillStyle = p.color;
        context.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        context.restore();
      }
      frame = requestAnimationFrame(draw);
    });

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="confetti" aria-hidden="true" />;
}

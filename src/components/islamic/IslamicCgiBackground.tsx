import React, { useEffect, useRef } from 'react';

export const IslamicCgiBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let animationFrameId = 0;
    let width = 0;
    let height = 0;
    let bgGradient: CanvasGradient | null = null;
    let orb1Grad: CanvasGradient | null = null;
    let orb2Grad: CanvasGradient | null = null;
    let isVisible = typeof document === 'undefined' ? true : !document.hidden;

    const rebuildSize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      bgGradient = ctx.createLinearGradient(0, 0, 0, height);
      bgGradient.addColorStop(0, '#041d17');
      bgGradient.addColorStop(0.5, '#072b22');
      bgGradient.addColorStop(1, '#051f18');

      orb1Grad = ctx.createRadialGradient(
        width * 0.22,
        height * 0.28,
        10,
        width * 0.22,
        height * 0.28,
        width * 0.45
      );
      orb1Grad.addColorStop(0, 'rgba(212, 175, 55, 0.09)');
      orb1Grad.addColorStop(0.55, 'rgba(16, 185, 129, 0.05)');
      orb1Grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      orb2Grad = ctx.createRadialGradient(
        width * 0.78,
        height * 0.72,
        10,
        width * 0.78,
        height * 0.72,
        width * 0.42
      );
      orb2Grad.addColorStop(0, 'rgba(16, 185, 129, 0.08)');
      orb2Grad.addColorStop(0.65, 'rgba(212, 175, 55, 0.04)');
      orb2Grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    };

    rebuildSize();
    window.addEventListener('resize', rebuildSize, { passive: true });

    const particleCount = width < 768 ? 22 : 38;
    const particles = Array.from({ length: particleCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 2 + 0.9,
      speedX: (Math.random() - 0.5) * 0.3,
      speedY: -Math.random() * 0.4 - 0.12,
      opacity: Math.random() * 0.55 + 0.2,
      pulseSpeed: Math.random() * 0.02 + 0.008,
      pulseVal: Math.random() * Math.PI,
      isStar: Math.random() > 0.78,
      isCrescent: Math.random() > 0.92,
    }));

    let time = 0;
    let lastFrame = 0;
    const frameInterval = 33; // ~30fps cap for smooth, cool GPU usage

    const render = (now: number) => {
      if (!isVisible) return;
      animationFrameId = requestAnimationFrame(render);
      if (now - lastFrame < frameInterval) return;
      lastFrame = now;

      time += 0.015;

      if (bgGradient) {
        ctx.fillStyle = bgGradient;
        ctx.fillRect(0, 0, width, height);
      }
      if (orb1Grad) {
        ctx.fillStyle = orb1Grad;
        ctx.fillRect(0, 0, width, height);
      }
      if (orb2Grad) {
        ctx.fillStyle = orb2Grad;
        ctx.fillRect(0, 0, width, height);
      }

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.speedX;
        p.y += p.speedY;
        p.pulseVal += p.pulseSpeed;

        if (p.y < -20) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -20) p.x = width + 10;
        if (p.x > width + 20) p.x = -10;

        const currentOpacity = p.opacity * (0.65 + 0.35 * Math.sin(p.pulseVal));

        if (p.isCrescent) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.fillStyle = `rgba(235, 205, 120, ${currentOpacity * 0.5})`;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 2.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#072b22';
          ctx.beginPath();
          ctx.arc(p.size * 1.2, -p.size * 0.6, p.size * 2.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (p.isStar) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(time * 0.3 + p.pulseVal);
          ctx.fillStyle = `rgba(240, 215, 140, ${currentOpacity * 0.8})`;
          const r = p.size * 2.2;
          ctx.beginPath();
          for (let j = 0; j < 8; j++) {
            const angle = (j * Math.PI) / 4;
            const dist = j % 2 === 0 ? r : r * 0.45;
            const sx = Math.cos(angle) * dist;
            const sy = Math.sin(angle) * dist;
            if (j === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else {
          // Soft double-circle glow without expensive shadowBlur
          ctx.fillStyle = `rgba(212, 175, 55, ${currentOpacity * 0.18})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 2.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(228, 202, 138, ${currentOpacity * 0.8})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const handleVisibilityChange = () => {
      isVisible = !document.hidden;
      if (isVisible) {
        lastFrame = performance.now();
        animationFrameId = requestAnimationFrame(render);
      } else if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = 0;
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    animationFrameId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', rebuildSize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-0 w-full h-full"
      aria-hidden="true"
    />
  );
};
 

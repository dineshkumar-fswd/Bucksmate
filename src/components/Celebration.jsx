import React, { useEffect, useRef } from 'react';
import { Store } from '../utils/store.js';

const MOTIVATIONAL_MESSAGES = [
  'Budget under control! Great job! Keep saving money!',
  'Smart spending discipline pays off — your savings are growing!',
  'Every unit saved brings you closer to financial freedom!',
  'Consistent budget wins build lasting wealth. Keep it up!'
];

function playChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const t = ctx.currentTime + idx * 0.09;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.08, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  } catch {
    // Audio playback blocked
  }
}

export function CelebrationOverlay({ info, data, onClose }) {
  const canvasRef = useRef(null);
  const balloonsRef = useRef(null);

  useEffect(() => {
    if (!info) return;
    const canvas = canvasRef.current;
    const stage = balloonsRef.current;
    if (!canvas || !stage) return;

    // Spawn Glowing Balloons
    stage.innerHTML = '';
    const balloonColors = [
      { bg: 'radial-gradient(circle at 30% 30%, #fff, #fbbf24)', glow: '0 0 28px rgba(251,191,36,0.9)' },
      { bg: 'radial-gradient(circle at 30% 30%, #fff, #34d399)', glow: '0 0 28px rgba(52,211,153,0.9)' },
      { bg: 'radial-gradient(circle at 30% 30%, #fff, #60a5fa)', glow: '0 0 28px rgba(96,165,250,0.9)' },
      { bg: 'radial-gradient(circle at 30% 30%, #fff, #f472b6)', glow: '0 0 28px rgba(244,114,182,0.9)' },
      { bg: 'radial-gradient(circle at 30% 30%, #fff, #a78bfa)', glow: '0 0 28px rgba(167,139,250,0.9)' }
    ];

    for (let i = 0; i < 18; i++) {
      const b = document.createElement('div');
      b.className = 'glow-balloon';
      const theme = balloonColors[i % balloonColors.length];
      b.style.left = `${4 + Math.random() * 92}%`;
      b.style.background = theme.bg;
      b.style.boxShadow = theme.glow;
      b.style.animationDuration = `${4.2 + Math.random() * 3.4}s`;
      b.style.animationDelay = `${Math.random() * 1.4}s`;
      stage.appendChild(b);
    }

    // Crackers, Confetti & Coins Canvas
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const particles = [];
    const colors = ['#fbbf24', '#34d399', '#60a5fa', '#f472b6', '#ffffff', '#a78bfa'];
    const curr = data?.settings?.currency || '₹';

    const spawnFirework = (x, y) => {
      for (let i = 0; i < 42; i++) {
        const angle = (Math.PI * 2 * i) / 42 + Math.random() * 0.15;
        const speed = 2.5 + Math.random() * 5.2;
        particles.push({
          kind: 'spark',
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1,
          decay: 0.014 + Math.random() * 0.012,
          size: 2.5 + Math.random() * 2.5,
          color: colors[Math.floor(Math.random() * colors.length)]
        });
      }
    };

    for (let i = 0; i < 55; i++) {
      const isCoin = i % 4 === 0;
      particles.push({
        kind: isCoin ? 'coin' : 'confetti',
        x: Math.random() * canvas.width,
        y: -20 - Math.random() * 200,
        vx: (Math.random() - 0.5) * 2.2,
        vy: 2.2 + Math.random() * 3.2,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.15,
        size: isCoin ? 11 : 7,
        life: 1,
        decay: 0.0025,
        color: colors[Math.floor(Math.random() * colors.length)]
      });
    }

    spawnFirework(canvas.width * 0.25, canvas.height * 0.3);
    spawnFirework(canvas.width * 0.75, canvas.height * 0.28);

    const timerId = setInterval(() => {
      spawnFirework(
        canvas.width * (0.18 + Math.random() * 0.64),
        canvas.height * (0.18 + Math.random() * 0.38)
      );
    }, 950);

    let animId;
    const loop = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= p.decay;

        if (p.kind === 'spark') {
          p.vy += 0.06;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.shadowBlur = 12;
          ctx.shadowColor = p.color;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (p.kind === 'coin') {
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.translate(p.x, p.y);
          ctx.fillStyle = '#fbbf24';
          ctx.shadowBlur = 10;
          ctx.shadowColor = 'rgba(251,191,36,0.7)';
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#78350f';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(curr, 0, 1);
          ctx.restore();
        } else {
          p.rot += p.vRot;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 1.4);
          ctx.restore();
        }

        if (p.life <= 0 || p.y > canvas.height + 40) particles.splice(i, 1);
      }
      animId = requestAnimationFrame(loop);
    };
    animId = requestAnimationFrame(loop);
    playChime();

    return () => {
      cancelAnimationFrame(animId);
      clearInterval(timerId);
    };
  }, [info, data]);

  if (!info) return null;

  return (
    <div className="celebration-overlay" role="dialog" aria-modal="true">
      <canvas ref={canvasRef} id="celebrationCanvas" />
      <div ref={balloonsRef} className="balloons-stage" />
      <div className="celebration-card">
        <div className="celebration-trophy">🎉</div>
        <div className="celebration-kicker">{info.periodLabel} Milestone!</div>
        <h2 className="celebration-title">Budget under control!</h2>
        <div className="celebration-amount">{Store.formatMoney(info.remaining, data)} Remaining</div>
        <p className="celebration-formula">
          Budget {Store.formatMoney(info.budget, data)} − Expenses {Store.formatMoney(info.spent, data)} = {Store.formatMoney(info.remaining, data)} saved
        </p>
        <p className="celebration-msg">{MOTIVATIONAL_MESSAGES[0]}</p>
        <button type="button" className="btn btn-primary" onClick={onClose}>Keep Saving →</button>
      </div>
    </div>
  );
}

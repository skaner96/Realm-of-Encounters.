import React, { useEffect, useRef } from 'react';
import { getSkillTemplate } from '../chibi/skills.ts';
import { parseVfxFromVietnameseDesc } from '../chibi/itemsCatalog.ts';
import { drawKeywordAreaVfx, drawKeywordProjectileVfx } from '../chibi/keywordVfxRenderer.ts';
import type { SkillId } from '../chibi/types.ts';

interface SkillPreviewCanvasProps {
  skillId: SkillId;
  replayToken?: number;
}

export const SkillPreviewCanvas: React.FC<SkillPreviewCanvasProps> = ({
  skillId,
  replayToken = 0,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 380;
    const H = 190;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const heroIdle = new Image();
    heroIdle.src = '/sprites/test_hero.png';
    const heroCast = new Image();
    heroCast.src = '/sprites/hero_cast.png';
    const dummyImg = new Image();
    dummyImg.src = '/sprites/enemy_raider.png';

    const tpl = getSkillTemplate(skillId);
    const isCore =
      skillId === 'shadow_clone' ||
      skillId === 'necromancy_summon' ||
      skillId === 'condensed_wind';
    const vfxProfile = isCore
      ? null
      : parseVfxFromVietnameseDesc(tpl.vfxDescription || tpl.shortDesc, tpl.name);

    let rafId = 0;
    const startTs = performance.now();
    const cycleSec = 1.95;

    const render = (now: number) => {
      const elapsed = (now - startTs) / 1000;
      const t = elapsed % cycleSec;
      const p = t / cycleSec; // 0..1 loop

      ctx.clearRect(0, 0, W, H);

      // Subtle arena backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#18202c');
      bg.addColorStop(1, '#263241');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Perspective stone platform rings
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.14)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(W / 2, 146, 148, 30, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `${tpl.color}55`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(W / 2, 146, 112, 22, 0, 0, Math.PI * 2);
      ctx.stroke();

      const heroBaseX = 112;
      const heroBaseY = 148;
      const dummyX = 268;
      const dummyY = 148;

      const hx = heroBaseX;
      let hy = heroBaseY;
      let heroImg = heroIdle;
      let heroSize = 104;
      let dummyFlash = 0;
      let dummyShake = 0;

      if (p > 0.16 && p < 0.62) {
        heroImg = heroCast;
        heroSize = 116;
        hy = heroBaseY - Math.sin(((p - 0.16) / 0.46) * Math.PI) * 20;
      }

      // Draw shadows
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(hx, heroBaseY + 2, 22, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(dummyX, dummyY + 2, 24, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Ground halo while casting
      if (p > 0.14 && p < 0.72) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.translate(hx, heroBaseY);
        ctx.scale(1, 0.36);
        ctx.strokeStyle = tpl.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 38 + Math.sin(elapsed * 8) * 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (skillId === 'necromancy_summon' && p > 0.3 && p < 0.52) {
        dummyFlash = 1;
        dummyShake = Math.sin(elapsed * 75) * 4;
      } else if (skillId === 'condensed_wind' && p > 0.25 && p < 0.88) {
        dummyFlash = Math.sin(elapsed * 14) > 0.8 ? 1 : 0;
        dummyShake = Math.sin(elapsed * 40) * 2;
      } else if (vfxProfile && vfxProfile.delivery !== 'heal_nova' && p > 0.42 && p < 0.76) {
        dummyFlash = Math.sin(elapsed * 24) > 0.1 ? 1 : 0;
        dummyShake = Math.sin(elapsed * 60) * 3.5;
      }

      ctx.save();
      ctx.translate(dummyX + dummyShake, dummyY);
      ctx.scale(-1, 1);
      if (dummyFlash > 0) ctx.filter = 'brightness(2.2)';
      else if (skillId === 'condensed_wind' && p > 0.26 && p < 0.9) {
        ctx.filter = 'hue-rotate(175deg) brightness(1.18) saturate(1.15)';
      }
      if (dummyImg.complete && dummyImg.naturalWidth > 0) {
        ctx.drawImage(dummyImg, -46, -86, 92, 92);
      }
      ctx.restore();

      if (skillId === 'condensed_wind' && p > 0.26 && p < 0.9) {
        ctx.save();
        ctx.translate(dummyX + dummyShake, dummyY - 38);
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 28, 38, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw hero
      ctx.save();
      ctx.translate(hx, hy);
      if (heroImg.complete && heroImg.naturalWidth > 0) {
        ctx.drawImage(heroImg, -heroSize / 2, -heroSize + 8, heroSize, heroSize);
      }
      ctx.restore();

      // Specific skill visual animations
      if (skillId === 'shadow_clone' && p > 0.2) {
        const cp = Math.min(1, (p - 0.2) / 0.2);
        const cloneX = heroBaseX + 76;
        ctx.save();
        ctx.globalAlpha = 0.78 * cp;
        ctx.strokeStyle = '#818cf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cloneX, heroBaseY + 2, 24, 8, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.translate(cloneX, heroBaseY - Math.sin(elapsed * 5) * 4);
        ctx.filter = 'hue-rotate(210deg) saturate(1.25)';
        if (heroIdle.complete && heroIdle.naturalWidth > 0) {
          ctx.drawImage(heroIdle, -48, -92, 96, 96);
        }
        ctx.restore();
      } else if (skillId === 'necromancy_summon' && p > 0.22 && p < 0.9) {
        const np = (p - 0.22) / 0.68;
        ctx.save();
        ctx.globalAlpha = Math.min(1, np * 1.5);
        ctx.strokeStyle = '#10b981';
        ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(dummyX, dummyY, 54, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (np > 0.35 && dummyImg.complete && dummyImg.naturalWidth > 0) {
          ctx.save();
          ctx.translate(dummyX - 52, dummyY);
          ctx.filter = 'hue-rotate(115deg) saturate(1.4)';
          ctx.drawImage(dummyImg, -36, -72, 76, 76);
          ctx.restore();
        }
        ctx.restore();
      } else if (skillId === 'condensed_wind' && p > 0.2 && p < 0.92) {
        const wp = (p - 0.2) / 0.72;
        ctx.save();
        ctx.globalAlpha = Math.sin(wp * Math.PI) * 0.9;
        const rx = heroBaseX + 26;
        const rw = 195;
        const rh = 68;
        const ry = heroBaseY - 56;
        ctx.fillStyle = 'rgba(34, 211, 238, 0.26)';
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(rx, ry, rw, rh, 10);
        ctx.fill();
        ctx.stroke();
        for (let si = 0; si < 4; si++) {
          const sx = rx + ((elapsed * 220 + si * 48) % (rw - 24));
          const sy = ry + 14 + si * 13;
          ctx.strokeStyle = '#cffafe';
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + 26, sy);
          ctx.stroke();
        }
        ctx.restore();
      } else if (vfxProfile && p > 0.2 && p < 0.92) {
        const ap = (p - 0.2) / 0.72;
        if (vfxProfile.delivery === 'projectile') {
          const px = heroBaseX + 30 + ap * (dummyX - heroBaseX - 10);
          const py = heroBaseY - 40;
          ctx.save();
          ctx.translate(px, py);
          drawKeywordProjectileVfx(ctx, vfxProfile, 0, 26, elapsed);
          ctx.restore();
        } else if (vfxProfile.delivery === 'heal_nova') {
          drawKeywordAreaVfx(ctx, vfxProfile, heroBaseX, heroBaseY - 22, 62, ap, elapsed, 2);
        } else {
          drawKeywordAreaVfx(ctx, vfxProfile, dummyX, dummyY - 26, 68, ap, elapsed, 3);
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [skillId, replayToken]);

  return (
    <canvas
      ref={canvasRef}
      className="block w-full aspect-[2/1] rounded-xl border border-white/12 bg-[#18202c]"
    />
  );
};

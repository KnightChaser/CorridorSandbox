import * as THREE from 'three';

export function makeCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') {
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return null;
  }
  draw(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export function createClockFaceTexture(): THREE.CanvasTexture | null {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = '#f3f5f8';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, 114, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#111827';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 1; i <= 12; i += 1) {
      const angle = (i / 12) * Math.PI * 2 - Math.PI / 2;
      const r = 90;
      ctx.fillText(String(i), cx + Math.cos(angle) * r, cy + Math.sin(angle) * r);
    }
  });
}

export function createTvScreenTexture(): THREE.CanvasTexture | null {
  return makeCanvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#0c1c2c';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, w, 46);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('CORRIDOR FACILITY — SECTOR B', 20, 31);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '18px monospace';
    ctx.fillText('STATUS: NORMAL OPERATION', 24, 96);
    ctx.fillText('TEMP: 21.4 C   AIRFLOW: OK', 24, 132);
    ctx.fillText('EXIT -> FAR END DOORWAY', 24, 168);

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 62, w - 28, h - 78);
  });
}

export function createFrameArtTexture(variant: number): THREE.CanvasTexture | null {
  return makeCanvasTexture(256, 320, (ctx, w, h) => {
    const palettes = [
      ['#e2e8f0', '#3b82f6', '#1e293b'],
      ['#f1f5f9', '#10b981', '#0f172a'],
      ['#f8fafc', '#f59e0b', '#334155'],
    ];
    const [bg, accent, dark] = palettes[variant % palettes.length];
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = accent;
    ctx.fillRect(36, 48, w - 72, 120);

    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(w / 2, 215, 42, 0, Math.PI * 2);
    ctx.fill();
  });
}

export function createVendingMarqueeTexture(): THREE.CanvasTexture | null {
  return makeCanvasTexture(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#0f3d6e';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('COLD DRINKS', w / 2, h / 2);
  });
}

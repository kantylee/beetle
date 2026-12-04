// 雙層發光發光線稿繪圖工具（專為 aviary 打造）
// 外層柔和流光光暈 + 內層高亮度核心線，支援自訂核心色、光暈色、線寬與發光半徑

export function glowStroke(ctx, core, glow, lineWidth = 1.8, blur = 10, drawPath) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const baseAlpha = ctx.globalAlpha;

  // 外層暗色光暈
  ctx.globalAlpha = baseAlpha * 0.62;
  ctx.strokeStyle = glow || core;
  ctx.lineWidth = lineWidth * 2.5;
  ctx.shadowColor = glow || core;
  ctx.shadowBlur = blur;
  ctx.beginPath();
  drawPath(ctx);
  ctx.stroke();

  // 內層高亮度核心線
  ctx.globalAlpha = baseAlpha;
  ctx.strokeStyle = core;
  ctx.lineWidth = lineWidth;
  ctx.shadowColor = core;
  ctx.shadowBlur = blur * 0.45;
  ctx.beginPath();
  drawPath(ctx);
  ctx.stroke();

  ctx.restore();
}

export function glowLine(ctx, x1, y1, x2, y2, core, glow, lineWidth = 1.6, blur = 8) {
  glowStroke(ctx, core, glow, lineWidth, blur, (c) => {
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
  });
}

export function glowCircle(ctx, x, y, r, core, glow, lineWidth = 1.6, blur = 8) {
  glowStroke(ctx, core, glow, lineWidth, blur, (c) => {
    c.arc(x, y, Math.max(0.5, r), 0, Math.PI * 2);
  });
}

export function glowDot(ctx, x, y, r = 2.2, core = '#ffffff', glow = '#ffe073', blur = 8) {
  ctx.save();
  const baseAlpha = ctx.globalAlpha;

  ctx.globalAlpha = baseAlpha * 0.55;
  ctx.fillStyle = glow || core;
  ctx.shadowColor = glow || core;
  ctx.shadowBlur = blur;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.5, r * 1.6), 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = baseAlpha;
  ctx.fillStyle = core;
  ctx.shadowColor = core;
  ctx.shadowBlur = blur * 0.45;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.4, r), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

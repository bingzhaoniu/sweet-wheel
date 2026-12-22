// 生成高颜值小红书风「甜蜜惩罚判决书」分享海报 PNG（纯 Canvas 零依赖，兼容手机长按保存与PC下载）
window.PosterGenerator = {
  generate(record) {
    const dpr = 2;
    const W = 720;
    const H = 980;
    const canvas = document.createElement('canvas');
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    // 1. 复古红喜庆潮玩背景
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#991B1B');
    bgGrad.addColorStop(0.5, '#7F1D1D');
    bgGrad.addColorStop(1, '#450A0A');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 装饰暗纹圆点
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    for (let x = 24; x < W; x += 36) {
      for (let y = 24; y < H; y += 36) {
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 顶部光晕装饰
    const radial = ctx.createRadialGradient(W / 2, 130, 20, W / 2, 130, 340);
    radial.addColorStop(0, 'rgba(251, 191, 36, 0.25)');
    radial.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, W, 480);

    // 2. 羊皮纸判决书主体卡片
    const cardX = 44;
    const cardY = 54;
    const cardW = W - 88;
    const cardH = H - 108;

    // 卡片硬阴影
    this.roundRect(ctx, cardX + 8, cardY + 10, cardW, cardH, 28);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fill();

    // 卡片米白底
    this.roundRect(ctx, cardX, cardY, cardW, cardH, 28);
    ctx.fillStyle = '#FFFDF7';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#F59E0B';
    ctx.stroke();

    // 内层虚线古典边框
    this.roundRect(ctx, cardX + 18, cardY + 18, cardW - 36, cardH - 36, 18);
    ctx.save();
    ctx.setLineDash([10, 8]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(185, 28, 28, 0.35)';
    ctx.stroke();
    ctx.restore();

    // 3. 顶部标题区
    ctx.textAlign = 'center';
    ctx.fillStyle = '#991B1B';
    ctx.font = 'bold 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('👑 小 满 大 人 专 属 · 官 方 裁 决 书 👑', W / 2, cardY + 72);

    ctx.fillStyle = '#3B0712';
    ctx.font = '900 44px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('认 罚 执 行 令', W / 2, cardY + 132);

    // 编号与时间
    const dateStr = record.timeStr || new Date().toLocaleString('zh-CN', { hour12: false });
    const serialNo = 'NO.' + String(Date.now()).slice(-6);
    ctx.fillStyle = '#78716C';
    ctx.font = '500 18px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`判决编号：${serialNo}   |   裁决时间：${dateStr}`, W / 2, cardY + 174);

    // 分隔线
    ctx.beginPath();
    ctx.moveTo(cardX + 46, cardY + 200);
    ctx.lineTo(cardX + cardW - 46, cardY + 200);
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 3;
    ctx.stroke();

    // 4. 刑种胶囊标签
    const badgeText = `${record.categoryEmoji} ${record.categoryName} · ${record.categorySubtitle || '立刻执行'}`;
    ctx.font = 'bold 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    const bw = Math.min(cardW - 100, ctx.measureText(badgeText).width + 54);
    const bx = (W - bw) / 2;
    const by = cardY + 230;
    this.roundRect(ctx, bx, by, bw, 48, 24);
    ctx.fillStyle = record.badgeColor || '#E11D48';
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(badgeText, W / 2, by + 32);

    // 暴击星级
    const stars = '🔥'.repeat(record.stars || 4);
    ctx.fillStyle = '#B45309';
    ctx.font = 'bold 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`危险指数：${stars}`, W / 2, by + 92);

    // 5. 核心惩罚内容展示框
    const boxX = cardX + 44;
    const boxY = cardY + 356;
    const boxW = cardW - 88;
    const boxH = 260;

    this.roundRect(ctx, boxX, boxY, boxW, boxH, 22);
    ctx.fillStyle = '#FFF1F2';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#FECDD3';
    ctx.stroke();

    // 自动换行绘制惩罚正文
    ctx.fillStyle = '#881337';
    ctx.font = 'bold 34px "PingFang SC", "Microsoft YaHei", sans-serif';
    const lines = this.wrapText(ctx, `“${record.text}”`, boxW - 64);
    const lineHeight = 52;
    const startY = boxY + (boxH - lines.length * lineHeight) / 2 + 36;
    lines.forEach((line, idx) => {
      ctx.fillText(line, W / 2, startY + idx * lineHeight);
    });

    // 6. 底部签署区
    const signY = cardY + 680;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#44403C';
    ctx.font = 'bold 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('最高督办：小满大人专属钦定', cardX + 56, signY);
    ctx.fillText('受刑状态：已画押认罚 · 绝不抵赖', cardX + 56, signY + 42);

    ctx.fillStyle = '#A8A29E';
    ctx.font = '18px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('🎡 来自「小满大人专属 · 甜蜜审判大转盘」随机抽取，愿赌服输！', cardX + 56, cardY + cardH - 52);

    // 7. 红色旋转印章
    ctx.save();
    ctx.translate(W - 185, signY + 12);
    ctx.rotate(-0.22);
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.88)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 68, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 58, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(220, 38, 38, 0.9)';
    ctx.textAlign = 'center';
    ctx.font = '900 24px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('甘愿受罚', 0, -6);
    ctx.font = 'bold 18px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('★ 绝不反悔 ★', 0, 22);
    ctx.restore();

    return canvas.toDataURL('image/png');
  },

  roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  },

  wrapText(ctx, text, maxWidth) {
    const chars = Array.from(text);
    const lines = [];
    let current = '';
    for (const ch of chars) {
      const test = current + ch;
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current);
        current = ch;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines;
  }
};

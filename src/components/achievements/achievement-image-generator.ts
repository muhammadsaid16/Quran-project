/**
 * Generates a high-resolution, beautifully branded 1200x675 PNG share card
 * for an achievement using the HTML5 Canvas 2D API.
 */

export interface GenerateShareCardOptions {
  title: string;
  description: string;
  tier: 'bronze' | 'silver' | 'gold' | 'diamond';
  tierLabel: string;
  unlockedAt?: string | Date;
  appName?: string;
  categoryLabel?: string;
}

const TIER_COLORS = {
  bronze: {
    primary: '#D97706',
  },
  silver: {
    primary: '#94A3B8',
  },
  gold: {
    primary: '#F59E0B',
  },
  diamond: {
    primary: '#06B6D4',
  },
};

export async function generateAchievementCardPNG(
  options: GenerateShareCardOptions
): Promise<Blob> {
  const {
    title,
    description,
    tier,
    tierLabel,
    unlockedAt,
    appName = 'باب الإتقان',
    categoryLabel = 'إنجاز موثّق',
  } = options;

  const canvas = document.createElement('canvas');
  const width = 1200;
  const height = 675;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get 2d canvas context');

  const theme = TIER_COLORS[tier] || TIER_COLORS.gold;

  // A calm, solid emerald canvas keeps the Arabic typography clear at preview size.
  ctx.fillStyle = '#10251F';
  ctx.fillRect(0, 0, width, height);

  // A single framed surface and small corner ornaments give the card structure
  // without competing with the achievement itself.
  ctx.save();
  roundedRect(ctx, 20, 20, width - 40, height - 40, 28);
  ctx.fillStyle = '#17372D';
  ctx.fill();
  ctx.strokeStyle = 'rgba(229, 185, 93, 0.78)';
  ctx.lineWidth = 2;
  ctx.stroke();
  roundedRect(ctx, 34, 34, width - 68, height - 68, 21);
  ctx.strokeStyle = 'rgba(229, 185, 93, 0.2)';
  ctx.lineWidth = 1;
  ctx.stroke();

  const corners = [
    [54, 54],
    [width - 54, 54],
    [54, height - 54],
    [width - 54, height - 54],
  ];
  ctx.fillStyle = theme.primary;
  corners.forEach(([cx, cy]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();

  // Brand heading
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#F7F3E8';
  ctx.font = 'bold 30px "IBM Plex Sans Arabic", "Cairo", sans-serif';
  ctx.fillText(appName, width / 2, 82);
  ctx.fillStyle = '#B8C9BE';
  ctx.font = '18px "IBM Plex Sans Arabic", "Inter", sans-serif';
  ctx.fillText('رحلةٌ مباركة في حفظ كتاب الله', width / 2, 111);
  ctx.restore();

  // Tier and category label
  ctx.save();
  ctx.textAlign = 'center';
  ctx.direction = 'rtl';
  const pillWidth = 250;
  roundedRect(ctx, (width - pillWidth) / 2, 132, pillWidth, 40, 20);
  ctx.fillStyle = '#24483B';
  ctx.fill();
  ctx.strokeStyle = 'rgba(229, 185, 93, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#F0D48D';
  ctx.font = 'bold 19px "IBM Plex Sans Arabic", "Cairo", sans-serif';
  ctx.fillText(`${categoryLabel} · ${tierLabel}`, width / 2, 158);
  ctx.restore();

  // Large, dimensional medal. All fills are solid; tier color is carried by
  // the rim and ribbon so every tier stays visually related.
  ctx.save();
  const medalCenterY = 240;
  const medalRadius = 70;
  ctx.fillStyle = theme.primary;
  drawRibbon(ctx, width / 2 - 21, medalCenterY + 49, 18, 34);
  drawRibbon(ctx, width / 2 + 3, medalCenterY + 49, 18, 34);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#D8B765';
  ctx.beginPath();
  ctx.arc(width / 2, medalCenterY, medalRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#F7E8B8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(width / 2, medalCenterY, medalRadius - 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#204839';
  ctx.beginPath();
  ctx.arc(width / 2, medalCenterY, medalRadius - 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F8E7B4';
  ctx.font = '64px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🏆', width / 2, medalCenterY);
  ctx.restore();

  // Achievement title is the visual focus and stays readable in the small preview.
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 64px "IBM Plex Sans Arabic", "Cairo", sans-serif';
  ctx.fillText(title, width / 2, 390);
  ctx.fillStyle = '#D9E3DC';
  ctx.font = '27px "IBM Plex Sans Arabic", "Cairo", sans-serif';
  wrapText(ctx, description, width / 2, 438, 900, 40);
  ctx.restore();

  // Verification footer
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(229, 185, 93, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(150, 542);
  ctx.lineTo(width - 150, 542);
  ctx.stroke();

  const formattedDate = unlockedAt
    ? new Date(unlockedAt).toLocaleDateString('ar-EG', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : new Date().toLocaleDateString('ar-EG', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

  ctx.fillStyle = '#9BD5B7';
  ctx.font = 'bold 21px "IBM Plex Sans Arabic", "Cairo", sans-serif';
  ctx.fillText(`✓ أُنجزت بعون الله · ${formattedDate}`, width / 2, 584);
  ctx.fillStyle = '#B8C9BE';
  ctx.font = '16px "IBM Plex Sans Arabic", "Inter", sans-serif';
  ctx.fillText('باب الإتقان · حفظٌ أرسخ واسترجاعٌ أذكى', width / 2, 616);
  ctx.restore();

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Canvas toBlob failed'));
    }, 'image/png');
  });
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

function drawRibbon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number
) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + width, y);
  ctx.lineTo(x + width, y + height);
  ctx.lineTo(x + width / 2, y + height - 10);
  ctx.lineTo(x, y + height);
  ctx.closePath();
  ctx.fill();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(' ');
  let line = '';
  let curY = y;

  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && n > 0) {
      ctx.fillText(line.trim(), x, curY);
      line = words[n] + ' ';
      curY += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line.trim(), x, curY);
}

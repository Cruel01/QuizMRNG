import { getAvatarPreset } from './avatars';
import type { GameplayMode } from './types';

export interface ResultCertificateParams {
  playerName: string;
  teamName?: string;
  avatarId?: string;
  rank: number | null;
  totalParticipants: number;
  score: number;
  correct: number;
  totalQuestions: number;
  accuracyPct: number;
  bestStreak: number;
  avgTimeSec: number;
  roomCode?: string;
  gameplayMode?: GameplayMode;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function downloadResultCertificatePng(params: ResultCertificateParams): boolean {
  if (typeof document === 'undefined') return false;
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 675;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  const preset = getAvatarPreset(params.avatarId);
  const isVoyage = params.gameplayMode === 'voyage';

  // Deep slate navy background
  const grad = ctx.createLinearGradient(0, 0, 1200, 675);
  grad.addColorStop(0, '#0B1120');
  grad.addColorStop(0.55, '#131C31');
  grad.addColorStop(1, '#0D1B2A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1200, 675);

  // Subtle decorative ocean arcs / geometric lines
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(1050, 110, 140 + i * 55, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Outer certificate frame
  drawRoundedRect(ctx, 34, 34, 1132, 607, 26);
  ctx.fillStyle = 'rgba(19, 28, 49, 0.72)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = preset.sailColor;
  ctx.stroke();

  // Inner subtle frame
  drawRoundedRect(ctx, 48, 48, 1104, 579, 20);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
  ctx.stroke();

  // Header kicker
  ctx.fillStyle = preset.sailColor;
  ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    isVoyage
      ? 'SERTIFIKAT EKSPEDISI BERLAYAR HARTA KARUN'
      : 'KARTU PRESTASI KUIS TRIVIA NUSANTARA',
    86,
    108
  );

  // Room & Date metadata
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
  const roomLabel = params.roomCode ? `Kelas #${params.roomCode}` : 'Kelas Umum';
  const dateLabel = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  ctx.fillText(`${roomLabel}  ·  ${dateLabel}`, 86, 140);

  // Emblem circle + Sailboat / Crown silhouette
  ctx.save();
  ctx.beginPath();
  ctx.arc(150, 268, 62, 0, Math.PI * 2);
  ctx.fillStyle = '#0B1120';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = preset.sailColor;
  ctx.stroke();

  // Sailboat vector icon inside emblem
  ctx.fillStyle = preset.sailColor;
  ctx.beginPath();
  ctx.moveTo(150, 224);
  ctx.lineTo(182, 272);
  ctx.lineTo(150, 272);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = preset.trimColor;
  ctx.beginPath();
  ctx.moveTo(146, 234);
  ctx.lineTo(122, 272);
  ctx.lineTo(146, 272);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#D97706';
  ctx.beginPath();
  ctx.moveTo(116, 278);
  ctx.lineTo(184, 278);
  ctx.lineTo(172, 294);
  ctx.lineTo(128, 294);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Player Name & Team / Title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 50px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(params.playerName.slice(0, 24), 240, 254, 870);

  const rankTitle =
    params.rank === 1
      ? isVoyage
        ? 'Juara #1 · Nakhoda Terbaik'
        : 'Juara #1 · Peringkat Pertama'
      : params.rank && params.rank <= 3
        ? `Peringkat #${params.rank} dari ${params.totalParticipants} Peserta`
        : params.rank
          ? `Peringkat #${params.rank} dari ${params.totalParticipants} Peserta`
          : 'Peserta Ekspedisi Kuis';

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 23px "Plus Jakarta Sans", system-ui, sans-serif';
  const subtitle = params.teamName
    ? `${rankTitle}  ·  Tim ${params.teamName}`
    : `${rankTitle}  ·  ${isVoyage ? preset.voyageLabel : preset.label}`;
  ctx.fillText(subtitle, 240, 298, 870);

  // 4 Stat Cards Row
  const stats = [
    { label: 'TOTAL SKOR', value: String(params.score), accent: '#FBBF24' },
    {
      label: 'AKURASI JAWABAN',
      value: `${params.accuracyPct}% (${params.correct}/${params.totalQuestions})`,
      accent: '#34D399',
    },
    {
      label: 'STREAK TERBAIK',
      value: `${params.bestStreak}x Beruntun`,
      accent: '#38BDF8',
    },
    {
      label: 'RATA-RATA KECEPATAN',
      value: `${params.avgTimeSec} dtk / soal`,
      accent: '#F472B6',
    },
  ];

  const cardW = 242;
  const cardH = 148;
  const startX = 86;
  const cardY = 368;
  const gap = 20;

  stats.forEach((st, idx) => {
    const x = startX + idx * (cardW + gap);
    drawRoundedRect(ctx, x, cardY, cardW, cardH, 16);
    ctx.fillStyle = '#0B1120';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#23304C';
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.font = '700 14px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(st.label, x + 22, cardY + 42, cardW - 44);

    ctx.fillStyle = st.accent;
    let valFontSize = 26;
    ctx.font = `800 ${valFontSize}px "JetBrains Mono", "Plus Jakarta Sans", monospace`;
    while (valFontSize > 18 && ctx.measureText(st.value).width > cardW - 44) {
      valFontSize -= 2;
      ctx.font = `800 ${valFontSize}px "JetBrains Mono", "Plus Jakarta Sans", monospace`;
    }
    ctx.fillText(st.value, x + 22, cardY + 96, cardW - 44);
  });

  // Footer note
  ctx.fillStyle = '#64748B';
  ctx.font = '600 16px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    'Dihasilkan otomatis oleh Arena Kuis Trivia Nusantara · Terima kasih telah berpartisipasi!',
    86,
    578
  );

  const safeSlug =
    params.playerName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'peserta';
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `kartu-hasil-${safeSlug}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}

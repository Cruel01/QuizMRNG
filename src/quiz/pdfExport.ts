import {
  aggregateTeamLeaderboard,
  computePlayerPerformanceStats,
  getGameplayModeLabel,
  mergeLiveAndFinishedLeaderboard,
} from './engine';
import { BADGE_CATALOG } from './questions';
import type {
  ActivePlayer,
  BadgeId,
  BossRaidState,
  GameplayMode,
  PlayerRecord,
} from './types';

export interface LeaderboardPdfParams {
  deviceId: string;
  totalQuestions: number;
  leaderboard: PlayerRecord[];
  activePlayers?: ActivePlayer[];
  playerResult: PlayerRecord | null;
  roomCode?: string;
  gameplayMode?: GameplayMode;
  bossState?: BossRaidState | null;
  isLocalPractice?: boolean;
  localPracticeRoomLabel?: string;
  exportedAt?: number;
}

export interface PdfPlayerSummary {
  name: string;
  teamName?: string;
  rank: number | null;
  totalParticipants: number;
  score: number;
  correct: number;
  totalQuestions: number;
  accuracyPct: number;
  avgTimeSec: number;
  fastestTimeSec: number | null;
  bestStreak: number;
  unlockedBadgeNames: string[];
}

export interface PdfLeaderboardRow {
  rank: number;
  name: string;
  isMe: boolean;
  teamName?: string;
  statusLabel: string;
  correct: number;
  totalQuestions: number;
  accuracyPct: number;
  score: number;
}

export interface PdfTeamRow {
  rank: number;
  teamName: string;
  membersText: string;
  memberCount: number;
  totalScore: number;
}

export interface PdfReviewItem {
  number: number;
  category: string;
  isCorrect: boolean;
  question: string;
  userAnswer: string;
  correctAnswer: string;
  explanation: string;
}

export interface LeaderboardPdfReportData {
  filename: string;
  title: string;
  subtitle: string;
  roomLabel: string;
  modeLabel: string;
  exportedAtText: string;
  isLocalPractice: boolean;
  kpis: {
    totalParticipants: number;
    finishedCount: number;
    averageScore: number;
    highestScore: number;
    averageAccuracyPct: number;
  };
  bossSummary: {
    bossName: string;
    defeated: boolean;
    currentHp: number;
    maxHp: number;
    totalHits: number;
  } | null;
  playerSummary: PdfPlayerSummary | null;
  individualRows: PdfLeaderboardRow[];
  teamRows: PdfTeamRow[];
  answerReview: PdfReviewItem[];
}

export function sanitizePdfText(value: unknown): string {
  const raw = String(value ?? '');
  return raw
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, '-')
    .replace(/[\u{1F000}-\u{1FFFF}]/gu, '')
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildLeaderboardPdfReportData(
  params: LeaderboardPdfParams
): LeaderboardPdfReportData {
  const {
    deviceId,
    totalQuestions,
    leaderboard,
    activePlayers = [],
    playerResult,
    roomCode,
    gameplayMode = 'classic',
    bossState = null,
    isLocalPractice = false,
    localPracticeRoomLabel = '#UMUM',
    exportedAt = Date.now(),
  } = params;

  const cleanRoom = roomCode ? roomCode.trim().toUpperCase() : '';
  const roomLabel = isLocalPractice
    ? sanitizePdfText(localPracticeRoomLabel || '#UMUM')
    : cleanRoom
      ? `#${cleanRoom}`
      : '#UMUM (Ruang Publik)';

  const modeLabel = getGameplayModeLabel(gameplayMode);
  const exportedDate = new Date(exportedAt);
  const datePart = `${exportedDate.getFullYear()}${String(
    exportedDate.getMonth() + 1
  ).padStart(2, '0')}${String(exportedDate.getDate()).padStart(2, '0')}`;
  const slugSource = (cleanRoom || 'umum')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const filename = isLocalPractice
    ? `ringkasan-latihan-${slugSource || 'umum'}-${datePart}.pdf`
    : `laporan-leaderboard-${slugSource || 'umum'}-${datePart}.pdf`;

  const exportedAtText = exportedDate.toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const mergedRows = isLocalPractice
    ? []
    : mergeLiveAndFinishedLeaderboard(leaderboard, activePlayers, totalQuestions);
  const hasAnyTeams = mergedRows.some((r) => Boolean(r.teamName && r.teamName.trim()));
  const teamStandings = hasAnyTeams ? aggregateTeamLeaderboard(mergedRows) : [];

  const individualRows: PdfLeaderboardRow[] = mergedRows.map((row, idx) => {
    const qTotal = Math.max(1, row.totalQuestions || totalQuestions || 1);
    const acc = Math.round(((row.correct || 0) / qTotal) * 100);
    const statusLabel = row.eliminated
      ? 'Tereliminasi'
      : row.status === 'finished'
        ? 'Selesai'
        : `Soal ${row.currentQuestion}/${qTotal}`;
    return {
      rank: idx + 1,
      name: sanitizePdfText(row.name || 'Peserta'),
      isMe: row.deviceId === deviceId,
      teamName: row.teamName ? sanitizePdfText(row.teamName) : undefined,
      statusLabel,
      correct: row.correct || 0,
      totalQuestions: qTotal,
      accuracyPct: acc,
      score: row.score || 0,
    };
  });

  const teamRows: PdfTeamRow[] = teamStandings.map((t, idx) => ({
    rank: idx + 1,
    teamName: sanitizePdfText(t.teamName),
    membersText: sanitizePdfText(t.members.join(', ')),
    memberCount: t.memberCount,
    totalScore: t.totalScore,
  }));

  const participantPool =
    individualRows.length > 0
      ? individualRows
      : playerResult
        ? [
            {
              rank: 1,
              name: sanitizePdfText(playerResult.name),
              isMe: true,
              statusLabel: 'Selesai',
              correct: playerResult.correct,
              totalQuestions: playerResult.totalQuestions || totalQuestions || 1,
              accuracyPct: Math.round(
                (playerResult.correct /
                  Math.max(1, playerResult.totalQuestions || totalQuestions || 1)) *
                  100
              ),
              score: playerResult.score,
            },
          ]
        : [];

  const totalParticipants = participantPool.length;
  const finishedCount = participantPool.filter(
    (r) => r.statusLabel === 'Selesai' || r.statusLabel === 'Tereliminasi'
  ).length;
  const averageScore =
    totalParticipants > 0
      ? Math.round(
          participantPool.reduce((sum, r) => sum + r.score, 0) / totalParticipants
        )
      : 0;
  const highestScore =
    totalParticipants > 0
      ? participantPool.reduce((max, r) => Math.max(max, r.score), 0)
      : 0;
  const averageAccuracyPct =
    totalParticipants > 0
      ? Math.round(
          participantPool.reduce((sum, r) => sum + r.accuracyPct, 0) /
            totalParticipants
        )
      : 0;

  let playerSummary: PdfPlayerSummary | null = null;
  if (playerResult) {
    const qTotal = Math.max(1, playerResult.totalQuestions || totalQuestions || 1);
    const perfStats = computePlayerPerformanceStats(playerResult.history, qTotal);
    const rankIdx = mergedRows.findIndex((p) => p.deviceId === deviceId);
    const unlockedBadgeNames = (playerResult.badgesUnlocked || [])
      .map((id) => BADGE_CATALOG[id as BadgeId]?.name || id)
      .map((name) => sanitizePdfText(name))
      .filter(Boolean);

    playerSummary = {
      name: sanitizePdfText(playerResult.name || 'Peserta'),
      teamName: playerResult.teamName
        ? sanitizePdfText(playerResult.teamName)
        : undefined,
      rank: isLocalPractice ? null : rankIdx >= 0 ? rankIdx + 1 : null,
      totalParticipants: mergedRows.length,
      score: playerResult.score,
      correct: playerResult.correct,
      totalQuestions: qTotal,
      accuracyPct: perfStats.accuracyPct,
      avgTimeSec: perfStats.avgTimeSec,
      fastestTimeSec: perfStats.fastestTimeSec,
      bestStreak: perfStats.bestStreak,
      unlockedBadgeNames,
    };
  }

  const answerReview: PdfReviewItem[] = Array.isArray(playerResult?.history)
    ? playerResult.history.map((item, idx) => ({
        number: idx + 1,
        category: sanitizePdfText(item.category || 'Umum'),
        isCorrect: Boolean(item.isCorrect),
        question: sanitizePdfText(item.question),
        userAnswer: sanitizePdfText(item.userAnswer || '-'),
        correctAnswer: sanitizePdfText(item.correctAnswer || '-'),
        explanation: sanitizePdfText(item.explanation || ''),
      }))
    : [];

  return {
    filename,
    title: isLocalPractice
      ? 'Laporan Hasil Latihan Mandiri'
      : 'Laporan Ringkasan Kuis & Leaderboard',
    subtitle: isLocalPractice
      ? `Arena Kuis Nusantara · Sesi Latihan Lokal (${roomLabel})`
      : `Arena Kuis Nusantara · ${roomLabel} · ${modeLabel}`,
    roomLabel,
    modeLabel,
    exportedAtText: sanitizePdfText(exportedAtText),
    isLocalPractice,
    kpis: {
      totalParticipants,
      finishedCount,
      averageScore,
      highestScore,
      averageAccuracyPct,
    },
    bossSummary:
      gameplayMode === 'boss_raid' && bossState
        ? {
            bossName: sanitizePdfText(bossState.bossName),
            defeated: bossState.currentHp <= 0,
            currentHp: Math.max(0, bossState.currentHp),
            maxHp: Math.max(1, bossState.maxHp),
            totalHits: bossState.totalHits || 0,
          }
        : null,
    playerSummary,
    individualRows,
    teamRows,
    answerReview,
  };
}

export async function downloadLeaderboardSummaryPdf(params: LeaderboardPdfParams): Promise<{
  success: boolean;
  filename: string;
  pageCount: number;
}> {
  const report = buildLeaderboardPdfReportData(params);
  if (typeof document === 'undefined') {
    return { success: false, filename: report.filename, pageCount: 0 };
  }

  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = 14;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 16) {
      doc.addPage();
      y = 16;
    }
  };

  // Top dark editorial header band
  doc.setFillColor(15, 23, 42);
  doc.roundedRect(margin, y, contentWidth, 28, 3, 3, 'F');
  doc.setFillColor(16, 185, 129);
  doc.rect(margin, y, contentWidth, 2.2, 'F');

  doc.setTextColor(16, 185, 129);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('KUIS TRIVIA NUSANTARA', margin + 5, y + 8);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(report.title, margin + 5, y + 15.5);

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    `${report.roomLabel}  |  ${report.modeLabel}  |  Diekspor ${report.exportedAtText}`,
    margin + 5,
    y + 22.5
  );

  y += 34;

  // Summary KPIs
  const kpiCards = [
    {
      label: 'TOTAL PESERTA',
      value: String(report.kpis.totalParticipants),
      sub: `${report.kpis.finishedCount} selesai`,
    },
    {
      label: 'SKOR TERTINGGI',
      value: String(report.kpis.highestScore),
      sub: 'poin puncak',
    },
    {
      label: 'RATA-RATA SKOR',
      value: String(report.kpis.averageScore),
      sub: 'poin kelas',
    },
    {
      label: 'RATA-RATA AKURASI',
      value: `${report.kpis.averageAccuracyPct}%`,
      sub: 'ketepatan',
    },
  ];
  const cardGap = 3.5;
  const cardW = (contentWidth - cardGap * 3) / 4;

  kpiCards.forEach((card, idx) => {
    const cx = margin + idx * (cardW + cardGap);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(cx, y, cardW, 19, 2, 2, 'FD');

    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.text(card.label, cx + 3.5, y + 5.5);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(card.value, cx + 3.5, y + 12.5);

    doc.setTextColor(71, 85, 105);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.text(card.sub, cx + 3.5, y + 16.8);
  });

  y += 24;

  // Boss Raid summary banner if present
  if (report.bossSummary) {
    ensureSpace(16);
    doc.setFillColor(
      report.bossSummary.defeated ? 236 : 255,
      report.bossSummary.defeated ? 253 : 241,
      report.bossSummary.defeated ? 245 : 242
    );
    doc.setDrawColor(
      report.bossSummary.defeated ? 16 : 244,
      report.bossSummary.defeated ? 185 : 63,
      report.bossSummary.defeated ? 129 : 94
    );
    doc.roundedRect(margin, y, contentWidth, 12, 2, 2, 'FD');
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    const bossStatus = report.bossSummary.defeated
      ? `Boss Raid Selesai: ${report.bossSummary.bossName} Berhasil Dikalahkan (${report.bossSummary.totalHits} serangan)`
      : `Boss Raid: ${report.bossSummary.bossName} - Sisa HP ${report.bossSummary.currentHp}/${report.bossSummary.maxHp} (${report.bossSummary.totalHits} serangan)`;
    doc.text(bossStatus, margin + 4, y + 7.5);
    y += 16;
  }

  // Personal Score Summary if available
  if (report.playerSummary) {
    const ps = report.playerSummary;
    const hasNewBadges = ps.unlockedBadgeNames.length > 0;
    ensureSpace(hasNewBadges ? 32 : 24);
    doc.setFillColor(240, 253, 250);
    doc.setDrawColor(153, 246, 228);
    doc.roundedRect(margin, y, contentWidth, hasNewBadges ? 27 : 20, 2.5, 2.5, 'FD');

    doc.setTextColor(6, 95, 70);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    const rankStr = ps.rank
      ? `Peringkat #${ps.rank} dari ${ps.totalParticipants} peserta`
      : 'Ringkasan Hasil Pribadi';
    doc.text(`RINGKASAN PESERTA  |  ${rankStr}`, margin + 4, y + 5.8);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    const identity = ps.teamName ? `${ps.name} (Tim ${ps.teamName})` : ps.name;
    doc.text(identity, margin + 4, y + 11.8);

    doc.setTextColor(51, 65, 85);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    const speedPart =
      ps.fastestTimeSec !== null ? `  |  Tercepat ${ps.fastestTimeSec} dtk` : '';
    doc.text(
      `Skor ${ps.score}  |  Benar ${ps.correct}/${ps.totalQuestions} (${ps.accuracyPct}%)  |  Rata-rata ${ps.avgTimeSec} dtk/soal${speedPart}  |  Streak ${ps.bestStreak}x`,
      margin + 4,
      y + 17.2
    );

    if (hasNewBadges) {
      doc.setTextColor(180, 83, 9);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.3);
      doc.text(
        `Lencana Baru Terbuka: ${ps.unlockedBadgeNames.join(', ')}`,
        margin + 4,
        y + 23.2
      );
    }

    y += hasNewBadges ? 32 : 25;
  }

  // Individual Leaderboard Table
  if (!report.isLocalPractice) {
    ensureSpace(22);
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.text(
      `Klasemen Leaderboard Individu (${report.individualRows.length})`,
      margin,
      y + 3
    );
    y += 6.5;

    const drawIndividualTableHeader = () => {
      doc.setFillColor(241, 245, 249);
      doc.rect(margin, y, contentWidth, 7.5, 'F');
      doc.setTextColor(71, 85, 105);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.text('Rank', margin + 3, y + 5);
      doc.text('Nama Pemain', margin + 18, y + 5);
      doc.text('Tim', margin + 88, y + 5);
      doc.text('Status', margin + 120, y + 5);
      doc.text('Benar', margin + 148, y + 5);
      doc.text('Skor', margin + contentWidth - 4, y + 5, { align: 'right' });
      y += 8;
    };

    if (report.individualRows.length === 0) {
      doc.setTextColor(100, 116, 139);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.text('Belum ada peserta yang tercatat pada klasemen ruangan ini.', margin, y + 4);
      y += 10;
    } else {
      drawIndividualTableHeader();
      for (const row of report.individualRows) {
        if (y + 7.5 > pageHeight - 16) {
          doc.addPage();
          y = 16;
          drawIndividualTableHeader();
        }

        if (row.isMe) {
          doc.setFillColor(254, 243, 199);
          doc.rect(margin, y, contentWidth, 7, 'F');
        } else if (row.rank % 2 === 0) {
          doc.setFillColor(248, 250, 252);
          doc.rect(margin, y, contentWidth, 7, 'F');
        }

        doc.setTextColor(15, 23, 42);
        doc.setFont('helvetica', row.isMe || row.rank <= 3 ? 'bold' : 'normal');
        doc.setFontSize(8.5);
        doc.text(`#${row.rank}`, margin + 3, y + 4.8);
        const nameDisplay = (row.isMe ? `${row.name} (Kamu)` : row.name).slice(0, 34);
        doc.text(nameDisplay, margin + 18, y + 4.8);
        doc.setTextColor(71, 85, 105);
        doc.setFont('helvetica', 'normal');
        doc.text((row.teamName || '-').slice(0, 16), margin + 88, y + 4.8);
        doc.text(row.statusLabel.slice(0, 14), margin + 120, y + 4.8);
        doc.text(`${row.correct}/${row.totalQuestions} (${row.accuracyPct}%)`, margin + 148, y + 4.8);

        doc.setTextColor(180, 83, 9);
        doc.setFont('helvetica', 'bold');
        doc.text(String(row.score), margin + contentWidth - 4, y + 4.8, {
          align: 'right',
        });

        doc.setDrawColor(226, 232, 240);
        doc.line(margin, y + 7, margin + contentWidth, y + 7);
        y += 7;
      }
      y += 6;
    }
  }

  // Team Leaderboard Table (if teams present)
  if (report.teamRows.length > 0) {
    ensureSpace(22);
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.text(`Klasemen Tim / Kru (${report.teamRows.length})`, margin, y + 3);
    y += 6.5;

    const drawTeamHeader = () => {
      doc.setFillColor(241, 245, 249);
      doc.rect(margin, y, contentWidth, 7.5, 'F');
      doc.setTextColor(71, 85, 105);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.text('Rank', margin + 3, y + 5);
      doc.text('Tim / Kru', margin + 18, y + 5);
      doc.text('Anggota', margin + 74, y + 5);
      doc.text('Total Skor', margin + contentWidth - 4, y + 5, { align: 'right' });
      y += 8;
    };

    drawTeamHeader();
    for (const t of report.teamRows) {
      if (y + 7.5 > pageHeight - 16) {
        doc.addPage();
        y = 16;
        drawTeamHeader();
      }
      if (t.rank % 2 === 0) {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, y, contentWidth, 7, 'F');
      }
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.text(`#${t.rank}`, margin + 3, y + 4.8);
      doc.text(t.teamName.slice(0, 26), margin + 18, y + 4.8);

      doc.setTextColor(71, 85, 105);
      doc.setFont('helvetica', 'normal');
      doc.text(`${t.memberCount} org: ${t.membersText}`.slice(0, 42), margin + 74, y + 4.8);

      doc.setTextColor(180, 83, 9);
      doc.setFont('helvetica', 'bold');
      doc.text(String(t.totalScore), margin + contentWidth - 4, y + 4.8, {
        align: 'right',
      });
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y + 7, margin + contentWidth, y + 7);
      y += 7;
    }
    y += 6;
  }

  // Answer Key & Discussion Summary (when playerResult has history)
  if (report.answerReview.length > 0) {
    ensureSpace(24);
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.text(
      `Ringkasan Jawaban & Pembahasan (${report.answerReview.length} Soal)`,
      margin,
      y + 3
    );
    y += 7;

    for (const item of report.answerReview) {
      const qLines = doc.splitTextToSize(
        `${item.number}. ${item.question}`,
        contentWidth - 6
      ) as string[];
      const answerLine = item.isCorrect
        ? `Jawabanmu: ${item.userAnswer}`
        : `Jawabanmu: ${item.userAnswer}  |  Kunci: ${item.correctAnswer}`;
      const ansLines = doc.splitTextToSize(answerLine, contentWidth - 6) as string[];
      const expLines = item.explanation
        ? (doc.splitTextToSize(item.explanation, contentWidth - 6) as string[])
        : [];

      const blockHeight =
        6 + qLines.length * 4.2 + ansLines.length * 4 + expLines.length * 3.8 + 4;
      ensureSpace(blockHeight);

      doc.setFillColor(item.isCorrect ? 240 : 254, item.isCorrect ? 253 : 242, item.isCorrect ? 244 : 242);
      doc.setDrawColor(item.isCorrect ? 187 : 254, item.isCorrect ? 247 : 202, item.isCorrect ? 208 : 202);
      doc.roundedRect(margin, y, contentWidth, blockHeight - 2, 1.8, 1.8, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(item.isCorrect ? 4 : 185, item.isCorrect ? 120 : 28, item.isCorrect ? 87 : 28);
      doc.text(
        `SOAL #${item.number} - ${item.isCorrect ? 'BENAR' : 'SALAH'}  |  ${item.category}`,
        margin + 3,
        y + 4.5
      );

      let innerY = y + 9;
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.text(qLines, margin + 3, innerY);
      innerY += qLines.length * 4.2;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(item.isCorrect ? 6 : 153, item.isCorrect ? 95 : 27, item.isCorrect ? 70 : 27);
      doc.text(ansLines, margin + 3, innerY);
      innerY += ansLines.length * 4;

      if (expLines.length > 0) {
        doc.setTextColor(71, 85, 105);
        doc.setFontSize(7.5);
        doc.text(expLines, margin + 3, innerY);
      }

      y += blockHeight;
    }
  }

  // Stamp page footers on all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(
      `Kuis Interaktif Nusantara - ${report.roomLabel}`,
      margin,
      pageHeight - 7.5
    );
    doc.text(
      `Halaman ${p} / ${totalPages}`,
      pageWidth - margin,
      pageHeight - 7.5,
      { align: 'right' }
    );
  }

  doc.save(report.filename);
  return { success: true, filename: report.filename, pageCount: totalPages };
}

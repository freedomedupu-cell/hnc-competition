import { jsPDF } from 'jspdf';
import { Competition, QuestionItem } from '../types';
import { APP_LOGO } from '../assets/logo';

export interface CompetitionPdfExportOptions {
  includeAnswerKey: boolean;
  uiLanguage?: 'ta' | 'si' | 'en';
  isSuperAdmin: boolean;
}

// A4 at ~192 DPI (matches 210mm x 297mm aspect ratio)
const PAGE_W = 1588;
const PAGE_H = 2246;
const MARGIN_X = 92;
const MARGIN_TOP = 76;
const FOOTER_H = 84;
const CONTENT_BOTTOM = PAGE_H - FOOTER_H;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

const FONT_STACK =
  '"Noto Sans Tamil", "Noto Sans Sinhala", "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';

function loadImageSafe(src?: string, timeoutMs = 4000): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, timeoutMs);

    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve(img);
      }
    };
    img.onerror = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve(null);
      }
    };
    img.src = src;
  });
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  font: string
): string[] {
  const clean = String(text || '').replace(/\r\n/g, '\n');
  if (!clean.trim()) return [];
  ctx.font = font;

  const paragraphs = clean.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }

    const words = para.split(/\s+/);
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        currentLine = candidate;
      } else {
        if (currentLine) {
          lines.push(currentLine);
          currentLine = '';
        }
        // If single long token exceeds maxWidth, split by characters
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = '';
          for (const ch of Array.from(word)) {
            const testChunk = chunk + ch;
            if (ctx.measureText(testChunk).width <= maxWidth) {
              chunk = testChunk;
            } else {
              if (chunk) lines.push(chunk);
              chunk = ch;
            }
          }
          currentLine = chunk;
        } else {
          currentLine = word;
        }
      }
    }

    if (currentLine) {
      lines.push(currentLine);
    }
  }

  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill?: string,
  stroke?: string,
  lineWidth = 2
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();

  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function isOptionCorrect(opt: string, optIndex: number, correctAnswer?: string): boolean {
  const ans = String(correctAnswer || '').trim();
  if (!ans) return false;
  const optTrim = String(opt || '').trim();
  if (optTrim.toLowerCase() === ans.toLowerCase()) return true;

  const letter = String.fromCharCode(65 + optIndex); // A, B, C...
  const ansUpper = ans.toUpperCase();
  if (ansUpper === letter || ansUpper === `${letter}.` || ansUpper === `(${letter})`) {
    return true;
  }
  if (optTrim.startsWith(`${letter}.`) && optTrim.slice(2).trim().toLowerCase() === ans.toLowerCase()) {
    return true;
  }
  return false;
}

function sanitizeFileName(raw: string): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 80);
  return cleaned || 'HNC-Competition-Paper';
}

interface PreparedQuestionBlock {
  index: number;
  q: QuestionItem;
  qTypeLabel: string;
  questionLines: string[];
  img: HTMLImageElement | null;
  imgDrawW: number;
  imgDrawH: number;
  optionRows: {
    letter: string;
    lines: string[];
    isCorrect: boolean;
    boxHeight: number;
  }[];
  answerKeyLines: { label: string; lines: string[]; color: string }[];
  totalHeight: number;
}

function createFreshPageCanvas(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);
  return { canvas, ctx };
}

export async function exportCompetitionToPdf(
  competition: Partial<Competition>,
  options: CompetitionPdfExportOptions
): Promise<string> {
  if (!options.isSuperAdmin) {
    throw new Error('Unauthorized: Only Super Admin can download competition PDFs.');
  }

  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
  } catch {
    // Proceed even if font readiness check throws
  }

  const questions: QuestionItem[] = Array.isArray(competition.questions) ? competition.questions : [];
  const totalMarks =
    competition.totalMarks ??
    questions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0);
  const compType = competition.competitionType || 'Competition';
  const title = (competition.title || `HNC ${compType}`).trim();
  const description = (competition.description || '').trim();
  const medium = competition.language || 'English';
  const category = competition.category || 'General';
  const grade = competition.grade || 'Open';
  const isUntimed = competition.hasTimeLimit === false || competition.duration === 0;
  const durationText = isUntimed ? 'Untimed (No Limit)' : `${competition.duration || 60} Minutes`;
  const scopeText = competition.district ? `${competition.district} District` : 'All Island';
  const paperCode =
    competition.code ||
    competition.id ||
    (competition as any).competitionId ||
    `HNC-${Date.now().toString().slice(-6)}`;

  // Preload official logo & all question images safely in parallel
  const logoImgPromise = loadImageSafe(APP_LOGO, 3000);
  const qImgPromises = questions.map((q) => loadImageSafe(q.imageUrl, 3500));
  const [logoImg, ...qImages] = await Promise.all([logoImgPromise, ...qImgPromises]);

  // Helper canvas for text measurement
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d')!;

  const FONT_Q_HEADER = `700 22px ${FONT_STACK}`;
  const FONT_Q_TEXT = `600 26px ${FONT_STACK}`;
  const FONT_OPT_TEXT = `500 23px ${FONT_STACK}`;
  const FONT_KEY_TEXT = `500 21px ${FONT_STACK}`;

  // Prepare every question layout block ahead of drawing
  const preparedQuestions: PreparedQuestionBlock[] = questions.map((q, idx) => {
    const rawType: string = q.type || 'multiple_choice';
    const qTypeLabel =
      rawType === 'multiple_choice'
        ? 'MCQ'
        : rawType === 'true_false'
        ? 'True / False'
        : rawType === 'short_answer'
        ? 'Short Answer'
        : rawType === 'picture_question'
        ? 'Picture MCQ'
        : rawType.toUpperCase();

    const innerW = CONTENT_W - 56;
    const questionLines = wrapTextLines(
      mCtx,
      q.questionText || '(Question text not specified)',
      innerW,
      FONT_Q_TEXT
    );

    const img = qImages[idx] || null;
    let imgDrawW = 0;
    let imgDrawH = 0;
    if (img && img.width > 0 && img.height > 0) {
      const maxImgW = Math.min(540, innerW - 20);
      const maxImgH = 260;
      const ratio = Math.min(maxImgW / img.width, maxImgH / img.height, 1);
      imgDrawW = Math.round(img.width * ratio);
      imgDrawH = Math.round(img.height * ratio);
    }

    let rawOptions: string[] = [];
    if (rawType === 'true_false') {
      rawOptions = q.options && q.options.length >= 2 ? q.options : ['True', 'False'];
    } else if (rawType !== 'short_answer') {
      rawOptions = Array.isArray(q.options) ? q.options.filter((o) => String(o || '').trim() !== '') : [];
    }

    const optInnerW = innerW - 96;
    const optionRows = rawOptions.map((optText, oIdx) => {
      const letter = String.fromCharCode(65 + oIdx);
      const lines = wrapTextLines(mCtx, optText, optInnerW, FONT_OPT_TEXT);
      const boxHeight = Math.max(46, lines.length * 32 + 16);
      const correct = options.includeAnswerKey && isOptionCorrect(optText, oIdx, q.correctAnswer);
      return {
        letter,
        lines,
        isCorrect: correct,
        boxHeight,
      };
    });

    const answerKeyLines: { label: string; lines: string[]; color: string }[] = [];
    if (options.includeAnswerKey) {
      if (rawType === 'short_answer' || (q.correctAnswer && optionRows.every((o) => !o.isCorrect))) {
        const ansText = q.correctAnswer || 'N/A';
        answerKeyLines.push({
          label: 'Expected Answer:',
          lines: wrapTextLines(mCtx, ansText, innerW - 44, FONT_KEY_TEXT),
          color: '#065f46',
        });
      }
      if (q.learningOutcome) {
        answerKeyLines.push({
          label: 'Competency / Outcome:',
          lines: wrapTextLines(mCtx, q.learningOutcome, innerW - 44, FONT_KEY_TEXT),
          color: '#3730a3',
        });
      }
      if (q.explanation) {
        answerKeyLines.push({
          label: 'Marking Explanation:',
          lines: wrapTextLines(mCtx, q.explanation, innerW - 44, FONT_KEY_TEXT),
          color: '#334155',
        });
      }
    }

    // Calculate total block height
    let h = 24; // top padding
    h += 38; // Q badge + marks row
    h += 14; // gap
    h += Math.max(1, questionLines.length) * 36; // question lines
    if (img && imgDrawH > 0) {
      h += 16 + imgDrawH;
    }
    if (rawType === 'short_answer' && !options.includeAnswerKey) {
      h += 18 + 92; // two student writing lines
    }
    if (optionRows.length > 0) {
      h += 18;
      for (const row of optionRows) {
        h += row.boxHeight + 10;
      }
    }
    if (answerKeyLines.length > 0) {
      h += 14;
      let keyBoxH = 24;
      for (const item of answerKeyLines) {
        keyBoxH += 28 + item.lines.length * 28 + 8;
      }
      h += keyBoxH;
    }
    h += 20; // bottom padding

    return {
      index: idx,
      q,
      qTypeLabel,
      questionLines,
      img,
      imgDrawW,
      imgDrawH,
      optionRows,
      answerKeyLines,
      totalHeight: h,
    };
  });

  // Start rendering pages
  const pages: HTMLCanvasElement[] = [];
  let { canvas: currentCanvas, ctx } = createFreshPageCanvas();
  pages.push(currentCanvas);

  // --- DRAW PAGE 1 OFFICIAL HEADER ---
  let y = MARGIN_TOP;

  // Top Header Card (Navy Blue Institutional Banner)
  const bannerH = 164;
  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, bannerH, 16, '#0f172a');
  // Gold top accent stripe
  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, 8, 4, '#f59e0b');

  // Logo container
  const logoBoxSize = 108;
  drawRoundedRect(ctx, MARGIN_X + 28, y + 30, logoBoxSize, logoBoxSize, 14, '#ffffff');
  if (logoImg && logoImg.width > 0) {
    const pad = 10;
    const avail = logoBoxSize - pad * 2;
    const lr = Math.min(avail / logoImg.width, avail / logoImg.height);
    const lw = logoImg.width * lr;
    const lh = logoImg.height * lr;
    ctx.drawImage(
      logoImg,
      MARGIN_X + 28 + (logoBoxSize - lw) / 2,
      y + 30 + (logoBoxSize - lh) / 2,
      lw,
      lh
    );
  } else {
    ctx.fillStyle = '#1e3a8a';
    ctx.font = `800 32px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText('HNC', MARGIN_X + 28 + logoBoxSize / 2, y + 94);
    ctx.textAlign = 'left';
  }

  // Institutional Title & Copy Mode Pill
  const textStartX = MARGIN_X + 158;
  ctx.fillStyle = '#93c5fd';
  ctx.font = `700 18px ${FONT_STACK}`;
  ctx.fillText('HNC COMPETITION • SRI LANKA NATIONAL ASSESSMENT PORTAL', textStartX, y + 54);

  ctx.fillStyle = '#ffffff';
  ctx.font = `800 30px ${FONT_STACK}`;
  ctx.fillText(
    `${compType.toUpperCase()} — ${options.includeAnswerKey ? 'MASTER ANSWER KEY' : 'OFFICIAL QUESTION PAPER'}`,
    textStartX,
    y + 96
  );

  // Badge on bottom-left of banner text
  const badgeColor = options.includeAnswerKey ? '#059669' : '#2563eb';
  const badgeText = options.includeAnswerKey
    ? 'CONFIDENTIAL • SUPER ADMIN MARKING SCHEME'
    : 'CANDIDATE EXAMINATION PAPER';
  ctx.font = `700 17px ${FONT_STACK}`;
  const badgeW = ctx.measureText(badgeText).width + 32;
  drawRoundedRect(ctx, textStartX, y + 112, badgeW, 34, 8, badgeColor);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(badgeText, textStartX + 16, y + 135);

  y += bannerH + 24;

  // Competition Title & Description Card
  const titleLines = wrapTextLines(ctx, title, CONTENT_W - 48, `800 32px ${FONT_STACK}`);
  const descLines = description
    ? wrapTextLines(ctx, description, CONTENT_W - 48, `400 21px ${FONT_STACK}`).slice(0, 4)
    : [];

  const titleCardH = 28 + titleLines.length * 40 + (descLines.length > 0 ? 12 + descLines.length * 29 : 0) + 22;
  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, titleCardH, 12, '#f8fafc', '#cbd5e1', 2);

  let ty = y + 48;
  ctx.fillStyle = '#0f172a';
  ctx.font = `800 32px ${FONT_STACK}`;
  for (const line of titleLines) {
    ctx.fillText(line, MARGIN_X + 24, ty);
    ty += 40;
  }

  if (descLines.length > 0) {
    ty += 6;
    ctx.fillStyle = '#475569';
    ctx.font = `400 21px ${FONT_STACK}`;
    for (const line of descLines) {
      ctx.fillText(line, MARGIN_X + 24, ty);
      ty += 29;
    }
  }

  y += titleCardH + 18;

  // Metadata Grid (4 columns x 2 rows)
  const metaItems: { label: string; value: string }[] = [
    { label: 'TYPE / CODE', value: `${compType} (${paperCode})` },
    { label: 'SUBJECT', value: category },
    { label: 'GRADE / LEVEL', value: grade },
    { label: 'MEDIUM', value: medium },
    { label: 'DURATION', value: durationText },
    { label: 'QUESTIONS', value: `${questions.length} Questions` },
    { label: 'TOTAL MARKS', value: `${totalMarks} Marks` },
    { label: 'SCOPE / REGION', value: scopeText },
  ];

  const cols = 4;
  const cellGap = 12;
  const cellW = (CONTENT_W - cellGap * (cols - 1)) / cols;
  const cellH = 74;

  for (let i = 0; i < metaItems.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cx = MARGIN_X + col * (cellW + cellGap);
    const cy = y + row * (cellH + 12);
    drawRoundedRect(ctx, cx, cy, cellW, cellH, 10, '#ffffff', '#e2e8f0', 2);

    ctx.fillStyle = '#64748b';
    ctx.font = `700 15px ${FONT_STACK}`;
    ctx.fillText(metaItems[i].label, cx + 14, cy + 26);

    ctx.fillStyle = '#0f172a';
    ctx.font = `700 20px ${FONT_STACK}`;
    const clippedVal = wrapTextLines(ctx, metaItems[i].value, cellW - 28, `700 20px ${FONT_STACK}`)[0] || '';
    ctx.fillText(clippedVal, cx + 14, cy + 55);
  }

  y += 2 * (cellH + 12) + 8;

  // Curriculum / Gazette Metadata strip if available
  const extraSpecs: string[] = [];
  if (competition.curriculumVersion) extraSpecs.push(`Curriculum: ${competition.curriculumVersion}`);
  if (competition.term) extraSpecs.push(`Term: ${competition.term}`);
  if (competition.gazetteNumber) extraSpecs.push(`Gazette: ${competition.gazetteNumber}`);
  if (competition.unitTopic) extraSpecs.push(`Unit: ${competition.unitTopic}`);

  if (extraSpecs.length > 0) {
    const specText = extraSpecs.join('   •   ');
    const specLines = wrapTextLines(ctx, specText, CONTENT_W - 36, `600 19px ${FONT_STACK}`);
    const specH = specLines.length * 27 + 22;
    drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, specH, 10, '#eef2ff', '#c7d2fe', 2);
    ctx.fillStyle = '#312e81';
    ctx.font = `600 19px ${FONT_STACK}`;
    let sy = y + 30;
    for (const sl of specLines) {
      ctx.fillText(sl, MARGIN_X + 18, sy);
      sy += 27;
    }
    y += specH + 14;
  }

  // Candidate Details Strip (only for Student / Candidate Copy)
  if (!options.includeAnswerKey) {
    const candH = 92;
    drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, candH, 10, '#ffffff', '#94a3b8', 2);
    ctx.fillStyle = '#1e293b';
    ctx.font = `700 19px ${FONT_STACK}`;
    ctx.fillText('Candidate Name: _______________________________________', MARGIN_X + 20, y + 36);
    ctx.fillText('Student ID / Index: ______________________', MARGIN_X + 860, y + 36);
    ctx.fillText('School / Institution: ___________________________________', MARGIN_X + 20, y + 72);
    ctx.fillText('Score Obtained: __________ / ' + totalMarks, MARGIN_X + 860, y + 72);
    y += candH + 22;
  } else {
    y += 10;
  }

  // Section Divider
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, y);
  ctx.lineTo(MARGIN_X + CONTENT_W, y);
  ctx.stroke();
  y += 28;

  const startContinuationPage = () => {
    const next = createFreshPageCanvas();
    currentCanvas = next.canvas;
    ctx = next.ctx;
    pages.push(currentCanvas);

    // Compact Continuation Header
    let ny = MARGIN_TOP;
    drawRoundedRect(ctx, MARGIN_X, ny, CONTENT_W, 56, 10, '#f1f5f9', '#cbd5e1', 1.5);
    ctx.fillStyle = '#0f172a';
    ctx.font = `700 20px ${FONT_STACK}`;
    const shortTitle = title.length > 65 ? title.slice(0, 62) + '...' : title;
    ctx.fillText(`HNC Competition  •  ${shortTitle}`, MARGIN_X + 20, ny + 35);

    ctx.textAlign = 'right';
    ctx.fillStyle = options.includeAnswerKey ? '#059669' : '#1d4ed8';
    ctx.font = `700 18px ${FONT_STACK}`;
    ctx.fillText(
      options.includeAnswerKey ? 'MASTER ANSWER KEY' : 'QUESTION PAPER',
      MARGIN_X + CONTENT_W - 20,
      ny + 35
    );
    ctx.textAlign = 'left';

    return ny + 80;
  };

  if (preparedQuestions.length === 0) {
    drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, 130, 12, '#f8fafc', '#cbd5e1', 2);
    ctx.fillStyle = '#475569';
    ctx.font = `600 24px ${FONT_STACK}`;
    ctx.fillText('No questions have been added to this assessment paper yet.', MARGIN_X + 28, y + 74);
  } else {
    for (const block of preparedQuestions) {
      // Check page break before drawing question block
      if (y + block.totalHeight > CONTENT_BOTTOM && y > MARGIN_TOP + 120) {
        y = startContinuationPage();
      }

      // Draw outer question card
      drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, block.totalHeight, 12, '#ffffff', '#e2e8f0', 2);

      const innerX = MARGIN_X + 28;
      const innerW = CONTENT_W - 56;
      let qy = y + 24;

      // Top Q-number pill + type pill + marks pill
      const qNumText = `Q${block.index + 1}`;
      ctx.font = `800 21px ${FONT_STACK}`;
      const qNumW = ctx.measureText(qNumText).width + 26;
      drawRoundedRect(ctx, innerX, qy, qNumW, 36, 8, '#1e3a8a');
      ctx.fillStyle = '#ffffff';
      ctx.fillText(qNumText, innerX + 13, qy + 25);

      ctx.font = `700 17px ${FONT_STACK}`;
      const typeW = ctx.measureText(block.qTypeLabel).width + 22;
      drawRoundedRect(ctx, innerX + qNumW + 12, qy + 2, typeW, 32, 8, '#f1f5f9', '#cbd5e1', 1.5);
      ctx.fillStyle = '#475569';
      ctx.fillText(block.qTypeLabel, innerX + qNumW + 23, qy + 24);

      const marksText = `[ ${block.q.marks || 1} ${Number(block.q.marks) === 1 ? 'Mark' : 'Marks'} ]`;
      ctx.font = FONT_Q_HEADER;
      ctx.textAlign = 'right';
      ctx.fillStyle = '#1e40af';
      ctx.fillText(marksText, innerX + innerW, qy + 25);
      ctx.textAlign = 'left';

      qy += 52;

      // Question text
      ctx.fillStyle = '#0f172a';
      ctx.font = FONT_Q_TEXT;
      for (const line of block.questionLines) {
        ctx.fillText(line, innerX, qy + 24);
        qy += 36;
      }

      // Question Image
      if (block.img && block.imgDrawH > 0) {
        qy += 14;
        drawRoundedRect(
          ctx,
          innerX,
          qy,
          block.imgDrawW + 16,
          block.imgDrawH + 16,
          10,
          '#f8fafc',
          '#cbd5e1',
          1.5
        );
        ctx.drawImage(block.img, innerX + 8, qy + 8, block.imgDrawW, block.imgDrawH);
        qy += block.imgDrawH + 18;
      }

      // Short answer writing lines for Candidate Copy
      if ((block.q.type || 'multiple_choice') === 'short_answer' && !options.includeAnswerKey) {
        qy += 24;
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 6]);
        for (let lineIdx = 0; lineIdx < 2; lineIdx++) {
          const ly = qy + lineIdx * 42 + 24;
          ctx.beginPath();
          ctx.moveTo(innerX, ly);
          ctx.lineTo(innerX + innerW, ly);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        qy += 92;
      }

      // Options list
      if (block.optionRows.length > 0) {
        qy += 14;
        for (const opt of block.optionRows) {
          const bg = opt.isCorrect ? '#ecfdf5' : '#f8fafc';
          const border = opt.isCorrect ? '#10b981' : '#e2e8f0';
          drawRoundedRect(ctx, innerX, qy, innerW, opt.boxHeight, 9, bg, border, opt.isCorrect ? 2.5 : 1.5);

          // Option Letter circle/badge
          drawRoundedRect(
            ctx,
            innerX + 12,
            qy + 8,
            34,
            30,
            7,
            opt.isCorrect ? '#059669' : '#e2e8f0'
          );
          ctx.fillStyle = opt.isCorrect ? '#ffffff' : '#334155';
          ctx.font = `800 18px ${FONT_STACK}`;
          ctx.textAlign = 'center';
          ctx.fillText(opt.letter, innerX + 29, qy + 29);
          ctx.textAlign = 'left';

          // Option lines
          ctx.fillStyle = opt.isCorrect ? '#064e3b' : '#1e293b';
          ctx.font = FONT_OPT_TEXT;
          let oy = qy + 30;
          for (const oLine of opt.lines) {
            ctx.fillText(oLine, innerX + 60, oy);
            oy += 32;
          }

          if (opt.isCorrect) {
            ctx.fillStyle = '#059669';
            ctx.font = `800 20px ${FONT_STACK}`;
            ctx.textAlign = 'right';
            ctx.fillText('✓ CORRECT', innerX + innerW - 16, qy + 30);
            ctx.textAlign = 'left';
          }

          qy += opt.boxHeight + 10;
        }
      }

      // Answer Key & Explanations block
      if (block.answerKeyLines.length > 0) {
        qy += 10;
        let keyBoxH = 22;
        for (const item of block.answerKeyLines) {
          keyBoxH += 28 + item.lines.length * 28 + 8;
        }
        drawRoundedRect(ctx, innerX, qy, innerW, keyBoxH, 10, '#f0fdf4', '#86efac', 1.5);

        let ky = qy + 26;
        for (const item of block.answerKeyLines) {
          ctx.fillStyle = item.color;
          ctx.font = `700 19px ${FONT_STACK}`;
          ctx.fillText(item.label, innerX + 16, ky);
          ky += 28;

          ctx.font = FONT_KEY_TEXT;
          ctx.fillStyle = '#1e293b';
          for (const kl of item.lines) {
            ctx.fillText(kl, innerX + 24, ky);
            ky += 28;
          }
          ky += 6;
        }
      }

      y += block.totalHeight + 22;
    }
  }

  // --- DRAW FOOTERS ON ALL PAGES & COMPILE PDF ---
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const totalPages = pages.length;
  const generatedTimestamp = new Date().toLocaleDateString();

  pages.forEach((pageCanvas, pageIndex) => {
    const pCtx = pageCanvas.getContext('2d')!;
    const fy = PAGE_H - FOOTER_H + 14;

    pCtx.strokeStyle = '#cbd5e1';
    pCtx.lineWidth = 2;
    pCtx.beginPath();
    pCtx.moveTo(MARGIN_X, fy);
    pCtx.lineTo(MARGIN_X + CONTENT_W, fy);
    pCtx.stroke();

    pCtx.fillStyle = '#64748b';
    pCtx.font = `600 18px ${FONT_STACK}`;
    pCtx.textAlign = 'left';
    pCtx.fillText(
      `HNC Competition • https://hnc-competition.vercel.app • Super Admin Official Export (${generatedTimestamp})`,
      MARGIN_X,
      fy + 36
    );

    pCtx.textAlign = 'right';
    pCtx.fillStyle = '#0f172a';
    pCtx.font = `700 19px ${FONT_STACK}`;
    pCtx.fillText(`Page ${pageIndex + 1} of ${totalPages}`, MARGIN_X + CONTENT_W, fy + 36);
    pCtx.textAlign = 'left';

    if (pageIndex > 0) {
      pdf.addPage('a4', 'portrait');
    }
    const imgData = pageCanvas.toDataURL('image/jpeg', 0.92);
    pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
  });

  const suffix = options.includeAnswerKey ? 'Answer-Key' : 'Question-Paper';
  const fileName = `${sanitizeFileName(title)}-${suffix}.pdf`;
  pdf.save(fileName);
  return fileName;
}

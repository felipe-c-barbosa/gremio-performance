/**
 * Exportação nativa de gráficos para PNG em alta resolução (2× Retina) via Canvas 2D.
 * Zero dependências externas — evita bugs de `html2canvas` com cores `oklch()` do Tailwind v4.
 */

import type { SeasonData } from "./types";
import {
  COMPARISON_YEARS,
  CURRENT_SEASON_YEAR,
  resultColor,
  YEAR_LINE_COLORS,
  type ComparisonYear,
  type RoundRange,
} from "./data";

export type PngLegendItem = {
  label: string;
  color: string;
  dashed?: boolean;
};

export type ChartPngOptions = {
  filename: string;
  title: string;
  subtitle: string;
  legend: PngLegendItem[];
  footerDomain: string;
};

const CARD_W = 1200;
const CARD_H = 675;
const SCALE = 2; // 2400×1350 Retina PNG

function setupCanvas(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas");
  canvas.width = CARD_W * SCALE;
  canvas.height = CARD_H * SCALE;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context unavailable");
  }
  ctx.scale(SCALE, SCALE);
  return { canvas, ctx };
}

function drawTricolorFrame(
  ctx: CanvasRenderingContext2D,
  options: ChartPngOptions
): { chartTop: number; chartBottom: number; chartLeft: number; chartRight: number } {
  // Fundo escuro tricolor
  ctx.fillStyle = "#09090b";
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Brilho celeste sutil no canto superior direito
  const glow = ctx.createRadialGradient(1020, 80, 10, 1020, 80, 420);
  glow.addColorStop(0, "rgba(28, 169, 230, 0.16)");
  glow.addColorStop(1, "rgba(9, 9, 11, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Faixa tricolor superior
  ctx.fillStyle = "#1ca9e6";
  ctx.fillRect(0, 0, 520, 6);
  ctx.fillStyle = "#09090b";
  ctx.fillRect(520, 0, 140, 6);
  ctx.fillStyle = "#fafafa";
  ctx.fillRect(660, 0, 540, 6);

  // Eyebrow
  ctx.fillStyle = "#7ec8f5";
  ctx.font = "700 13px system-ui, -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText("GRÊMIO NO BRASILEIRÃO · SÉRIE A", 48, 44);

  // Título
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 30px system-ui, -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText(options.title, 48, 82);

  // Subtítulo / recorte
  ctx.fillStyle = "#a1a1aa";
  ctx.font = "400 16px system-ui, -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText(options.subtitle, 48, 108);

  // Legenda horizontal
  let lx = 48;
  const ly = 136;
  ctx.font = "600 14px system-ui, -apple-system, 'Segoe UI', sans-serif";
  for (const item of options.legend) {
    if (item.dashed) {
      ctx.strokeStyle = item.color;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(lx, ly - 5);
      ctx.lineTo(lx + 16, ly - 5);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.fillStyle = item.color;
      ctx.beginPath();
      ctx.roundRect(lx, ly - 10, 12, 12, 3);
      ctx.fill();
    }
    lx += item.dashed ? 22 : 18;
    ctx.fillStyle = "#e4e4e7";
    ctx.fillText(item.label, lx, ly);
    lx += ctx.measureText(item.label).width + 20;
  }

  // Área do gráfico (painel sutil)
  const chartLeft = 40;
  const chartTop = 158;
  const chartRight = CARD_W - 40;
  const chartBottom = CARD_H - 64;

  ctx.fillStyle = "rgba(24, 24, 27, 0.55)";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(
    chartLeft,
    chartTop,
    chartRight - chartLeft,
    chartBottom - chartTop,
    14
  );
  ctx.fill();
  ctx.stroke();

  // Rodapé com assinatura
  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  ctx.beginPath();
  ctx.moveTo(48, CARD_H - 46);
  ctx.lineTo(CARD_W - 48, CARD_H - 46);
  ctx.stroke();

  ctx.fillStyle = "#d4d4d8";
  ctx.font = "600 14px system-ui, -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText(options.footerDomain, 48, CARD_H - 22);

  ctx.fillStyle = "#71717a";
  ctx.font = "400 13px system-ui, -apple-system, 'Segoe UI', sans-serif";
  const rightText = "Dados: OpenFootball & Globo Esporte";
  const rightW = ctx.measureText(rightText).width;
  ctx.fillText(rightText, CARD_W - 48 - rightW, CARD_H - 22);

  return { chartTop, chartBottom, chartLeft, chartRight };
}

function triggerCanvasDownload(
  canvas: HTMLCanvasElement,
  filename: string
): Promise<void> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Falha ao gerar imagem PNG."));
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename.endsWith(".png") ? filename : `${filename}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      resolve();
    }, "image/png");
  });
}

function loadSvgImage(svgElement: SVGSVGElement): Promise<HTMLImageElement> {
  const rect = svgElement.getBoundingClientRect();
  const width = Math.max(Math.round(rect.width), 600);
  const height = Math.max(Math.round(rect.height), 320);

  const clone = svgElement.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));
  if (!clone.getAttribute("viewBox")) {
    clone.setAttribute("viewBox", `0 0 ${width} ${height}`);
  }

  // Garante fonte legível nos <text> dentro do SVG serializado
  clone.querySelectorAll("text").forEach((t) => {
    if (!t.getAttribute("font-family")) {
      t.setAttribute(
        "font-family",
        "system-ui, -apple-system, 'Segoe UI', sans-serif"
      );
    }
  });

  const xml = new XMLSerializer().serializeToString(clone);
  const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Falha ao renderizar o SVG do gráfico."));
    };
    img.src = url;
  });
}

/**
 * Exporta um gráfico Recharts (`<svg class="recharts-surface">`) para PNG 2× emoldurado.
 */
export async function exportRechartsContainerToPng(
  containerEl: HTMLElement,
  options: ChartPngOptions
): Promise<void> {
  const svg = containerEl.querySelector<SVGSVGElement>("svg.recharts-surface");
  if (!svg) {
    throw new Error("Gráfico SVG não encontrado para exportação.");
  }

  const img = await loadSvgImage(svg);
  const { canvas, ctx } = setupCanvas();
  const box = drawTricolorFrame(ctx, options);

  const pad = 18;
  const availW = box.chartRight - box.chartLeft - pad * 2;
  const availH = box.chartBottom - box.chartTop - pad * 2;
  const imgRatio = img.width / img.height;
  const boxRatio = availW / availH;

  let drawW = availW;
  let drawH = availH;
  if (imgRatio > boxRatio) {
    drawH = availW / imgRatio;
  } else {
    drawW = availH * imgRatio;
  }
  const dx = box.chartLeft + pad + (availW - drawW) / 2;
  const dy = box.chartTop + pad + (availH - drawH) / 2;

  ctx.drawImage(img, dx, dy, drawW, drawH);
  await triggerCanvasDownload(canvas, options.filename);
}

/**
 * Exporta o gráfico de resultados V/E/D (`RoundResultsChart`) desenhando os blocos
 * diretamente no Canvas 2D com a mesma moldura tricolor 2×.
 */
export async function exportRoundResultsToPng(
  byYear: Map<number, SeasonData>,
  chartRange: RoundRange,
  hiddenYears: Set<number>,
  options: ChartPngOptions
): Promise<void> {
  const { canvas, ctx } = setupCanvas();
  const box = drawTricolorFrame(ctx, options);

  const visibleYears = COMPARISON_YEARS.filter((y) => !hiddenYears.has(y));
  const roundsCount = chartRange.end - chartRange.start + 1;

  const padX = 28;
  const padY = 24;
  const innerW = box.chartRight - box.chartLeft - padX * 2;
  const innerH = box.chartBottom - box.chartTop - padY * 2;
  const rowCount = Math.max(visibleYears.length, 1);
  const rowStep = innerH / rowCount;
  const barH = Math.min(28, Math.max(16, rowStep - 24));
  const gap = 3;
  const cellW = (innerW - gap * (roundsCount - 1)) / roundsCount;

  visibleYears.forEach((y, rowIdx) => {
    const season = byYear.get(y);
    const byRound = new Map((season?.rounds ?? []).map((r) => [r.round, r]));
    const baseY = box.chartTop + padY + rowIdx * rowStep;

    // Rótulo do ano
    ctx.fillStyle = y === CURRENT_SEASON_YEAR ? "#7ec8f5" : "#e4e4e7";
    ctx.font = "700 14px system-ui, -apple-system, 'Segoe UI', sans-serif";
    ctx.fillText(
      y === CURRENT_SEASON_YEAR && (season?.rounds.length ?? 0) === 0
        ? `${y} (pré-temporada)`
        : String(y),
      box.chartLeft + padX,
      baseY + 13
    );

    ctx.fillStyle = "#71717a";
    ctx.font = "400 12px monospace";
    const rangeLabel = `${chartRange.start} → ${chartRange.end}`;
    const rw = ctx.measureText(rangeLabel).width;
    ctx.fillText(rangeLabel, box.chartRight - padX - rw, baseY + 13);

    const barY = baseY + 20;
    for (let i = 0; i < roundsCount; i++) {
      const roundNum = chartRange.start + i;
      const entry = byRound.get(roundNum);
      const x = box.chartLeft + padX + i * (cellW + gap);

      ctx.fillStyle = entry ? resultColor(entry.result) : "rgba(39, 39, 42, 0.45)";
      ctx.beginPath();
      ctx.roundRect(x, barY, Math.max(cellW, 4), barH, 3);
      ctx.fill();

      // Ponto escuro na base indica jogo em Casa
      if (entry?.homeAway === "H") {
        ctx.fillStyle = "rgba(9, 9, 11, 0.72)";
        ctx.beginPath();
        ctx.arc(x + cellW / 2, barY + barH - 5, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  await triggerCanvasDownload(canvas, options.filename);
}

export function legendForYears(hiddenYears: Set<number>): PngLegendItem[] {
  return COMPARISON_YEARS.filter((y) => !hiddenYears.has(y)).map(
    (y: ComparisonYear) => ({
      label: String(y),
      color: YEAR_LINE_COLORS[y],
      dashed: y === 2021,
    })
  );
}

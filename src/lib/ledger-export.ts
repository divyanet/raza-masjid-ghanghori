import type { LedgerEntry } from "./data";
import { inr } from "./types";

// Ledger export: draws the register onto a canvas (exact on-screen look,
// any language, green Jama / red Kharcha), then downloads it as PNG,
// or embeds JPEG slices of it into a minimal hand-built PDF (A4 pages).

export interface LedgerLabels {
  ledger: string;
  jama: string;
  kharcha: string;
  openingBalance: string;
  closingBalance: string;
  total: string;
  srNo: string;
  date: string;
  entryType: string;
  donor: string;
  method: string;
  runningBalance: string;
}

export interface LedgerExportData {
  entries: LedgerEntry[]; // chronological, already filtered
  openingBalance: number;
  totalJama: number;
  totalKharcha: number;
  closingBalance: number;
  masjidName: string;
  village: string;
  period: string;
  labels: LedgerLabels;
}

const SCALE = 2;
const W = 1120;
const PAD = 44;
const GREEN = "#0b6b4a";
const GREEN_DARK = "#084d36";
const RED = "#b3261e";
const MUTED = "#5c6f66";
const INK = "#1a2b24";
const GOLD = "#c9a227";

function truncate(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let s = text;
  while (s.length > 1 && ctx.measureText(s + "…").width > maxWidth) s = s.slice(0, -1);
  return s + "…";
}

export function drawLedgerCanvas(d: LedgerExportData): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  const rowH = 36;
  const headerH = 36;
  const topH = 200; // title + subtitle + rule + stat boxes
  const height = topH + headerH + (d.entries.length + 2) * rowH + 8 + PAD;
  canvas.width = W * SCALE;
  canvas.height = height * SCALE;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(SCALE, SCALE);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, height);
  ctx.textBaseline = "middle";

  // Columns: [x, width]
  const cols = {
    no: [PAD, 40],
    date: [PAD + 40, 96],
    type: [PAD + 136, 76],
    particulars: [PAD + 212, 300],
    method: [PAD + 512, 110],
    jama: [PAD + 622, 130],
    kharcha: [PAD + 752, 130],
    balance: [PAD + 882, 150],
  } as const;

  // Title block
  ctx.fillStyle = GREEN_DARK;
  ctx.font = "700 22px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText(truncate(ctx, d.masjidName, W - PAD * 2), PAD, 40);
  ctx.fillStyle = MUTED;
  ctx.font = "14px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText(truncate(ctx, `${d.labels.ledger} — ${d.village} · ${d.period}`, W - PAD * 2), PAD, 68);
  ctx.fillStyle = GOLD;
  ctx.fillRect(PAD, 82, 64, 4);

  // Stat boxes
  const boxW = (W - PAD * 2 - 24) / 3;
  const boxY = 100;
  const boxH = 52;
  const stats: { label: string; value: string; bg: string; fg: string }[] = [
    { label: d.labels.jama, value: inr(d.totalJama), bg: "#e6f2ec", fg: GREEN_DARK },
    { label: d.labels.kharcha, value: inr(d.totalKharcha), bg: "#ffffff", fg: INK },
    { label: d.labels.closingBalance, value: inr(d.closingBalance), bg: "#fbf6e3", fg: INK },
  ];
  stats.forEach((s, i) => {
    const x = PAD + i * (boxW + 12);
    ctx.fillStyle = s.bg;
    ctx.strokeStyle = "#e3e8e5";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, boxY, boxW, boxH, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = MUTED;
    ctx.font = "11px system-ui, sans-serif";
    ctx.fillText(s.label.toUpperCase(), x + 14, boxY + 16);
    ctx.fillStyle = s.fg;
    ctx.font = "700 18px system-ui, sans-serif";
    ctx.fillText(s.value, x + 14, boxY + 36);
  });

  // Table header
  let y = topH;
  ctx.fillStyle = GREEN_DARK;
  ctx.fillRect(PAD, y, W - PAD * 2, headerH);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 13px system-ui, sans-serif";
  const head = (key: keyof typeof cols, text: string, alignRight = false) => {
    const [x, w] = cols[key];
    if (alignRight) {
      const tw = ctx.measureText(text).width;
      ctx.fillText(text, x + w - 8 - tw, y + headerH / 2);
    } else {
      ctx.fillText(text, x + 8, y + headerH / 2);
    }
  };
  head("no", d.labels.srNo);
  head("date", d.labels.date);
  head("type", d.labels.entryType);
  head("particulars", d.labels.donor);
  head("method", d.labels.method);
  head("jama", d.labels.jama, true);
  head("kharcha", d.labels.kharcha, true);
  head("balance", d.labels.runningBalance, true);
  y += headerH;

  const drawRow = (
    rowY: number,
    cells: { no: string; date: string; type: string; label: string; detail: string; jama: string; kharcha: string; balance: string },
    opts: { tint?: string; bold?: boolean; topBorder?: boolean } = {},
  ) => {
    if (opts.tint) {
      ctx.fillStyle = opts.tint;
      ctx.fillRect(PAD, rowY, W - PAD * 2, rowH);
    }
    if (opts.topBorder) {
      ctx.fillStyle = INK;
      ctx.fillRect(PAD, rowY, W - PAD * 2, 2);
    }
    ctx.font = `${opts.bold ? "700 " : ""}14px system-ui, sans-serif`;
    ctx.fillStyle = INK;
    const put = (key: keyof typeof cols, text: string, color?: string, alignRight = false) => {
      const [x, w] = cols[key];
      ctx.fillStyle = color || INK;
      const t = truncate(ctx, text, w - 16);
      if (alignRight) {
        ctx.fillText(t, x + w - 8 - ctx.measureText(t).width, rowY + rowH / 2);
      } else {
        ctx.fillText(t, x + 8, rowY + rowH / 2);
      }
    };
    put("no", cells.no);
    put("date", cells.date);
    put("type", cells.type, cells.type === d.labels.jama ? GREEN : cells.type === d.labels.kharcha ? RED : INK);
    put("particulars", cells.label);
    put("method", cells.detail);
    put("jama", cells.jama, cells.jama.startsWith("+") ? GREEN : INK, true);
    put("kharcha", cells.kharcha, cells.kharcha.startsWith("−") ? RED : INK, true);
    put("balance", cells.balance, undefined, true);
  };

  // Opening balance row
  drawRow(y, {
    no: "—", date: "—", type: "—", label: d.labels.openingBalance, detail: "",
    jama: "—", kharcha: "—", balance: inr(d.openingBalance),
  }, { bold: true });
  y += rowH;

  // Entries (chronological)
  d.entries.forEach((e, i) => {
    const isJama = e.kind === "donation";
    drawRow(y, {
      no: String(i + 1),
      date: e.date,
      type: isJama ? d.labels.jama : d.labels.kharcha,
      label: e.note ? `${e.label} — ${e.note}` : e.label,
      detail: e.detail,
      jama: isJama ? `+ ${inr(e.amount)}` : "—",
      kharcha: !isJama ? `− ${inr(e.amount)}` : "—",
      balance: inr(e.balanceAfter),
    }, { tint: isJama ? "#f2f8f4" : "#fdf3f2" });
    y += rowH;
  });

  // Totals row
  drawRow(y, {
    no: "", date: "", type: "", label: `${d.labels.total} — ${d.labels.closingBalance}`, detail: "",
    jama: `+ ${inr(d.totalJama)}`, kharcha: `− ${inr(d.totalKharcha)}`, balance: inr(d.closingBalance),
  }, { bold: true, topBorder: true, tint: "#f6f8f7" });

  return canvas;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportLedgerImage(d: LedgerExportData): Promise<void> {
  const canvas = drawLedgerCanvas(d);
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/png"));
  if (!blob) throw new Error("Image export failed");
  downloadBlob(blob, "masjid-ledger.png");
}

// ---- Minimal PDF writer (pure — no DOM, unit-testable) ----
// Embeds JPEG pages (DCTDecode). A4 portrait, 36pt margins.

export interface PdfPageImage {
  bytes: Uint8Array;
  width: number; // pixels
  height: number; // pixels
}

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 36;

export function buildPdfFromJpegs(pages: PdfPageImage[]): Blob {
  const imgW = PAGE_W - MARGIN * 2;
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let len = 0;
  const enc = new TextEncoder();
  const pushStr = (s: string) => {
    const b = enc.encode(s);
    chunks.push(b);
    len += b.length;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    len += b.length;
  };
  const objStart = (n: number) => {
    offsets[n] = len;
    pushStr(`${n} 0 obj\n`);
  };

  pushStr("%PDF-1.4\n");
  const count = pages.length;
  const kids = pages.map((_, i) => `${3 + i * 3} 0 R`).join(" ");
  objStart(1);
  pushStr("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  objStart(2);
  pushStr(`<< /Type /Pages /Kids [${kids}] /Count ${count} >>\nendobj\n`);
  pages.forEach((pg, i) => {
    const pageObj = 3 + i * 3;
    const imgObj = 4 + i * 3;
    const contentObj = 5 + i * 3;
    const imgH = (imgW * pg.height) / pg.width;
    const y = PAGE_H - MARGIN - imgH;
    const content = `q ${imgW} 0 0 ${imgH.toFixed(2)} ${MARGIN} ${y.toFixed(2)} cm /Im${i} Do Q`;
    objStart(pageObj);
    pushStr(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /XObject << /Im${i} ${imgObj} 0 R >> >> /Contents ${contentObj} 0 R >>\nendobj\n`);
    objStart(imgObj);
    pushStr(`<< /Type /XObject /Subtype /Image /Width ${pg.width} /Height ${pg.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${pg.bytes.length} >>\nstream\n`);
    pushBytes(pg.bytes);
    pushStr("\nendstream\nendobj\n");
    objStart(contentObj);
    pushStr(`<< /Length ${content.length} >>\nstream\n${content}\nendstream\nendobj\n`);
  });
  const xrefOffset = len;
  const total = 2 + count * 3;
  pushStr(`xref\n0 ${total + 1}\n0000000000 65535 f \n`);
  for (let n = 1; n <= total; n++) {
    pushStr(`${String(offsets[n]).padStart(10, "0")} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${total + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);
  return new Blob(chunks as BlobPart[], { type: "application/pdf" });
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export async function exportLedgerPdf(d: LedgerExportData): Promise<void> {
  const canvas = drawLedgerCanvas(d);
  const imgW = PAGE_W - MARGIN * 2;
  const sliceHpx = Math.floor((PAGE_H - MARGIN * 2) * (canvas.width / imgW));
  const pages: PdfPageImage[] = [];
  for (let y = 0; y < canvas.height; y += sliceHpx) {
    const h = Math.min(sliceHpx, canvas.height - y);
    const slice = document.createElement("canvas");
    slice.width = canvas.width;
    slice.height = h;
    const sctx = slice.getContext("2d")!;
    sctx.fillStyle = "#ffffff";
    sctx.fillRect(0, 0, slice.width, slice.height);
    sctx.drawImage(canvas, 0, y, canvas.width, h, 0, 0, canvas.width, h);
    const dataUrl = slice.toDataURL("image/jpeg", 0.92);
    pages.push({ bytes: base64ToBytes(dataUrl.split(",")[1]), width: slice.width, height: h });
  }
  downloadBlob(buildPdfFromJpegs(pages), "masjid-ledger.pdf");
}

import { toDataURL } from 'qrcode';
import { jsPDF } from 'jspdf';
import type { InventoryCentralQrPrint, InventoryLotPrint } from '@/types/api';
import { displayManufacturerLot } from '@/features/inventory/inventory-lot-display';

function showDate(value: string | null | undefined): string {
  if (!value) return '—';
  const [year, month, day] = value.slice(0, 10).split('-');
  if (!year || !month || !day) return value;
  return `${day}/${month}/${year}`;
}

function fileSlug(value: string): string {
  const slug = value.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-|-$/g, '');
  return slug.slice(0, 60) || 'qr';
}

async function qrImage(scanUrl: string): Promise<string> {
  return toDataURL(scanUrl, { margin: 0, width: 320, errorCorrectionLevel: 'M' });
}

/** Landscape page whose width stays the first number. */
function labelDoc(width: number, height: number): jsPDF {
  return new jsPDF({ unit: 'mm', format: [width, height], orientation: 'landscape' });
}

type MeasuredRow = { label: string; lines: string[]; height: number };

function measureRows(doc: jsPDF, rows: [string, string][], valueWidth: number): MeasuredRow[] {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  return rows.map(([label, value]) => {
    const lines = doc.splitTextToSize(value || '—', valueWidth);
    return { label, lines, height: Math.max(3.8, lines.length * 3.3) };
  });
}

/**
 * One card: QR on the left, the same row layout as the lot label on the right.
 * Page height is the content, so the sheet does not continue as blank paper.
 */
async function renderLabel(title: string, rows: [string, string][], scanUrl: string): Promise<jsPDF> {
  const width = 86;
  const pad = 3;
  const qrMax = 28;
  const textX = pad + qrMax + 3;
  const valueWidth = width - textX - pad - 16;
  const probe = labelDoc(width, width);
  probe.setFont('helvetica', 'bold');
  probe.setFontSize(11);
  const titleLines: string[] = probe.splitTextToSize(title, width - textX - pad);
  const titleHeight = titleLines.length * 4.4;
  const measured = measureRows(probe, rows, valueWidth);
  const textHeight = titleHeight + 1.6 + measured.reduce((sum, row) => sum + row.height, 0);
  const block = Math.max(qrMax, textHeight);
  const height = Math.round((pad + block + pad) * 10) / 10;

  const doc = labelDoc(width, height);
  const image = await qrImage(scanUrl);
  const qrY = pad + (block - qrMax) / 2;
  doc.addImage(image, 'PNG', pad, qrY, qrMax, qrMax);

  let cursor = pad + (block - textHeight) / 2 + 3.6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(titleLines, textX, cursor);
  cursor += titleHeight + 1.2;

  for (const row of measured) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(row.label, textX, cursor);
    doc.setFont('helvetica', 'normal');
    doc.text(row.lines, textX + 16, cursor);
    cursor += row.height;
  }

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const inset = 0.7;
  doc.setDrawColor(17);
  doc.setLineWidth(0.4);
  doc.rect(inset, inset, pageWidth - inset * 2, pageHeight - inset * 2);
  return doc;
}

async function lotDoc(payload: InventoryLotPrint): Promise<jsPDF> {
  const { lot } = payload;
  return renderLabel(
    lot.catalogItemName,
    [
      ['Lab ID', lot.labId || lot.lotCode],
      ['Lot', displayManufacturerLot(lot.manufacturerLot)],
      ['Internal code', lot.internalCode?.trim() || '—'],
      ['Vial', lot.lotSeq ? String(lot.lotSeq) : '—'],
      ['Cat. no.', lot.catalogNumber || '—'],
      ['Expiry', showDate(lot.expiryDate)],
      ['Opened', showDate(lot.openedOn)],
      [lot.origin === 'prep' ? 'Prepared' : 'Mfg', showDate(lot.purchaseDate)],
      ['Store', lot.locationName],
    ],
    payload.scanUrl,
  );
}

function openForPrint(doc: jsPDF): void {
  doc.autoPrint();
  const url = doc.output('bloburl');
  const win = window.open(url, '_blank');
  if (!win) doc.save('qr-label.pdf');
}

const DISTILLED_WATER_STEPS = [
  'Open your phone camera or scanner and scan this QR.',
  'Select your name, then enter the lab code written on the bottle.',
  'Enter the amount, choose mL or L, and enter the pH and TDS values.',
  'Check the preparation date and time, then tap Submit.',
  'Wait for the success message. Stock is added only after a successful submit.',
];

async function imageDataUrl(src: string): Promise<string> {
  const response = await fetch(src);
  if (!response.ok) throw new Error('Unable to load the label logo.');
  const blob = await response.blob();
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Unable to read the label logo.'));
    reader.readAsDataURL(blob);
  });
}

/** A4 card matching the posted usage-area QR: logo, QR, details, and procedure. */
async function distilledWaterPoster(payload: InventoryCentralQrPrint): Promise<jsPDF> {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const logo = await imageDataUrl('/30mg logo.jpeg');
  doc.addImage(logo, 'JPEG', 128, 12, 68, 22);

  const qr = await qrImage(payload.scanUrl);
  doc.addImage(qr, 'PNG', 16, 48, 62, 62);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text(payload.central.name, 86, 58);

  const rows: [string, string][] = [
    ['Kind', 'Distilled water'],
    ['Use', 'Record autoclaved water after pH and TDS'],
    ['Notes', payload.central.notes || '—'],
  ];
  let cursor = 70;
  for (const [label, value] of rows) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(label, 86, cursor);
    doc.setFont('helvetica', 'normal');
    const lines = doc.splitTextToSize(value, 100);
    doc.text(lines, 108, cursor);
    cursor += Math.max(8, lines.length * 5);
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Procedure:', 16, 128);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  let stepY = 138;
  DISTILLED_WATER_STEPS.forEach((step, index) => {
    const lines = doc.splitTextToSize(`${index + 1}. ${step}`, 178);
    doc.text(lines, 16, stepY);
    stepY += lines.length * 6 + 3;
  });
  return doc;
}

async function centralDoc(payload: InventoryCentralQrPrint): Promise<jsPDF> {
  if (payload.central.kind === 'distilled_water') {
    return distilledWaterPoster(payload);
  }
  const kindLabel =
    payload.central.kind === 'stock_room'
      ? 'Stock room'
      : payload.central.kind === 'stationery'
        ? 'Stationery'
        : payload.central.kind === 'storage_guide'
          ? 'Where to store'
          : 'Inside lab';
  const useLine =
    payload.central.kind === 'storage_guide'
      ? 'Lookup — search catalog, see shelf locations'
      : 'Usage area — pick items on scan';
  return renderLabel(
    payload.central.name,
    [
      ['Kind', kindLabel],
      ['Use', useLine],
      ['Notes', payload.central.notes || '—'],
    ],
    payload.scanUrl,
  );
}

export async function printInventoryCentralQrLabel(payload: InventoryCentralQrPrint): Promise<void> {
  openForPrint(await centralDoc(payload));
}

export async function downloadInventoryCentralQrLabel(payload: InventoryCentralQrPrint): Promise<void> {
  const doc = await centralDoc(payload);
  doc.save(`qr-${fileSlug(payload.central.name)}.pdf`);
}

export async function printInventoryLotLabel(payload: InventoryLotPrint): Promise<void> {
  openForPrint(await lotDoc(payload));
}

export async function downloadInventoryLotLabel(payload: InventoryLotPrint): Promise<void> {
  const doc = await lotDoc(payload);
  doc.save(`qr-${fileSlug(payload.lot.lotCode)}.pdf`);
}

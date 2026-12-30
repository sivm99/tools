import type { PdfOptions } from "$/lib/tools/pdf";

type Size = { width: number; height: number };
type Arrangement = Size & { columns: number; rows: number };
export type Place = Size & { left: number; top: number };

const A4 = [595.28, 841.89] as const;
const LETTER = [612, 792] as const;

/** Pages per sheet: the same arrangement the engine picks, upright or sideways, whichever shows pages larger. */
export function arrangeSheet(
  { perSheet, page, gap }: PdfOptions<"n-up">,
  pages: Size[],
) {
  const [short, long] = page === "letter" ? LETTER : A4;
  const cell = (length: number, count: number) =>
    (length - gap * (count + 1)) / count;
  const options: Arrangement[] = [
    { width: short, height: long, columns: 1, rows: perSheet },
  ];
  for (let columns = 1; columns <= perSheet; columns++) {
    if (perSheet % columns) continue;
    const rows = perSheet / columns;
    options.push(
      { width: short, height: long, columns, rows },
      { width: long, height: short, columns, rows },
    );
  }
  const scaleOn = (sheet: Arrangement, { width, height }: Size) =>
    Math.min(
      cell(sheet.width, sheet.columns) / width,
      cell(sheet.height, sheet.rows) / height,
    );
  const score = (sheet: Arrangement) =>
    pages.reduce((sum, size) => sum + scaleOn(sheet, size), 0);
  let best = options[0]!;
  for (const sheet of options)
    if (score(sheet) > score(best) + 1e-6) best = sheet;

  const place = (slot: number, size: Size): Place => {
    const scale = scaleOn(best, size);
    const [cellW, cellH] = [
      cell(best.width, best.columns),
      cell(best.height, best.rows),
    ];
    const [w, h] = [size.width * scale, size.height * scale];
    const column = slot % best.columns;
    const row = Math.floor(slot / best.columns);
    return {
      left: gap + column * (cellW + gap) + (cellW - w) / 2,
      top: gap + row * (cellH + gap) + (cellH - h) / 2,
      width: w,
      height: h,
    };
  };
  return { sheet: best, place };
}

/** One picture on its page, in points: the page, the area inside the margins and the picture. */
export function placePicture(
  { page, orientation, margin, fit }: PdfOptions<"images-to-pdf">,
  picture: Size,
) {
  let sheet: Size;
  if (page === "fit") {
    const scale = Math.min(
      0.75,
      (14_400 - margin * 2) / Math.max(picture.width, picture.height),
    );
    sheet = {
      width: picture.width * scale + margin * 2,
      height: picture.height * scale + margin * 2,
    };
  } else {
    const [short, long] = page === "letter" ? LETTER : A4;
    const isWide =
      orientation === "auto"
        ? picture.width > picture.height
        : orientation === "landscape";
    sheet = isWide
      ? { width: long, height: short }
      : { width: short, height: long };
  }
  const area = {
    width: sheet.width - margin * 2,
    height: sheet.height - margin * 2,
  };
  const pick = fit === "cover" ? Math.max : Math.min;
  const scale = pick(area.width / picture.width, area.height / picture.height);
  const [width, height] = [picture.width * scale, picture.height * scale];
  return {
    sheet,
    area: { ...area, left: margin, top: margin },
    picture: {
      width,
      height,
      left: (area.width - width) / 2,
      top: (area.height - height) / 2,
    },
  };
}

/** A place on a sheet as CSS percentages. */
export const inside = (at: Place, sheet: Size) => ({
  left: `${(at.left / sheet.width) * 100}%`,
  top: `${(at.top / sheet.height) * 100}%`,
  width: `${(at.width / sheet.width) * 100}%`,
  height: `${(at.height / sheet.height) * 100}%`,
});

/** Pixels of a page as a picture. Very large pages are made smaller, like in the engine. */
export function pixelsAt({ width, height }: Size, dpi: number) {
  const scale = Math.min(
    dpi / 72,
    Math.sqrt(40_000_000 / (width * height)),
    30_000 / Math.max(width, height),
  );
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

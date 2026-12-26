export type Box = { x: number; y: number; width: number; height: number };

/** Places each image in the shortest column. Order in the list is preserved for keyboard users. */
export function layoutMasonry(
  images: { width: number; height: number }[], containerWidth: number, { target = 250, gap = 8, minColumns = 2 } = {},
): { boxes: Box[]; height: number } {
  if (containerWidth <= 0) return { boxes: [], height: 0 };
  const count = Math.max(minColumns, Math.round((containerWidth + gap) / (target + gap)));
  const width = (containerWidth - gap * (count - 1)) / count;
  const columns = new Array<number>(count).fill(0);
  const boxes = images.map((image) => {
    const column = columns.indexOf(Math.min(...columns));
    // Extremely tall images are cropped in the grid only; the lightbox shows them whole.
    const height = Math.min(width * (image.height / image.width), width * 2.5);
    const box = { x: column * (width + gap), y: columns[column], width, height };
    columns[column] += height + gap;
    return box;
  });
  return { boxes, height: Math.max(0, Math.max(...columns) - gap) };
}

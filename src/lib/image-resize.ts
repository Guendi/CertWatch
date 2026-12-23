/**
 * Crops an image to a centered square and scales it down to the edge length. Runs in the browser so
 * that only a few kilobytes are uploaded and metadata such as the location (EXIF) is not sent.
 * Throws if the file is not a readable image.
 */
export async function squareImageBlob(file: Blob, edge: number): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const side = Math.min(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = edge;
    canvas.height = edge;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas not available");
    context.drawImage(
      bitmap,
      (bitmap.width - side) / 2,
      (bitmap.height - side) / 2,
      side,
      side,
      0,
      0,
      edge,
      edge,
    );
    return await new Promise<Blob>((resolve, reject) => {
      // Without WebP support the browser returns a PNG; that is allowed as well.
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("Image could not be encoded"))),
        "image/webp",
        0.85,
      );
    });
  } finally {
    bitmap.close();
  }
}

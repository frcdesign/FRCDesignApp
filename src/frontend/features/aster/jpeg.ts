/** The longest side kept, which is plenty to see a mechanism in. */
const MAX_PIXELS = 1600;
const QUALITY = 0.85;

/** A picture as a JPEG in base 64. Drawn again, so what a phone writes in it, such as where it was taken, is gone. */
export async function toJpeg(file: File): Promise<string> {
    const image = await createImageBitmap(file);
    const scale = Math.min(1, MAX_PIXELS / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No canvas to draw the picture on");
    // JPEG has no transparency, which would come out black
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    return canvas.toDataURL("image/jpeg", QUALITY).split(",")[1];
}

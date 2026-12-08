// One-off: crop the carousel art to the right side so the subject fills the
// carousel media pane, then export optimized WebP.
// `zoom` = fraction of the source width kept (smaller = tighter crop).
const { default: sharp } = await import("sharp");

const MAP = [
  ["cp.jpeg", "competitive-programming.webp", 0.6],
  ["ctf.jpeg", "capture-the-flag.webp", 0.6],
  ["hackathon.jpeg", "hackathon.webp", 0.68],
  ["datascience.jpeg", "data-science.webp", 0.68],
];

for (const [src, dst, zoom] of MAP) {
  const meta = await sharp(`carousel_images/${src}`).metadata();
  const w = meta.width ?? 0;
  const h = meta.height ?? 0;
  const cropW = Math.round(w * zoom);
  const cropH = Math.min(h, Math.round(cropW / 1.66));
  const left = w - cropW;
  const top = Math.round((h - cropH) / 2);

  await sharp(`carousel_images/${src}`)
    .extract({ left, top, width: cropW, height: cropH })
    .resize({ width: 1400 })
    .webp({ quality: 84, effort: 6 })
    .toFile(`public/cabang/${dst}`);
  console.log(`ok ${dst} from ${w}x${h} crop ${cropW}x${cropH}`);
}

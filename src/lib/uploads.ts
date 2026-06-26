import { mkdir, writeFile } from "fs/promises";
import path from "path";

export async function saveUpload(file: File, prefix = "file") {
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadsDir, { recursive: true });
  const safeName = file.name.replace(/[^\w.-]/g, "_");
  const filename = `${prefix}-${Date.now()}-${safeName}`;
  await writeFile(path.join(uploadsDir, filename), buffer);
  return `/uploads/${filename}`;
}

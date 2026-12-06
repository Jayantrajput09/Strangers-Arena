import { api } from "../lib/api";

async function resizeToBlob(file, maxSize = 400, quality = 0.85) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/"))
      return reject(new Error("File must be an image."));
    if (file.size > 5 * 1024 * 1024)
      return reject(new Error("Image must be under 5 MB."));

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image."));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);

        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;

        const ctx = canvas.getContext("2d");
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, w, h);

        canvas.toBlob(
          (blob) =>
            blob ? resolve(blob) : reject(new Error("Could not process image.")),
          "image/jpeg",
          quality,
        );
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Upload avatar to backend. Returns the public URL.
 * Backend expects field name "avatar".
 */
export async function uploadAvatar(file) {
  const blob = await resizeToBlob(file, 400, 0.85);
  const form = new FormData();
  form.append("avatar", blob, "avatar.jpg");
  const { user } = await api.upload("/api/users/me/avatar", form);
  return user.avatar;
}

/* Keep legacy helper for any remaining imports */
export async function fileToResizedDataUrl(
  file,
  maxSize = 400,
  quality = 0.85,
) {
  const blob = await resizeToBlob(file, maxSize, quality);
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(blob);
  });
}
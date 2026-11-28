// Shrinks a photo in the browser before upload: longest side max 1600px (banners 2000px), JPEG ~82%.
// A 5 MB phone photo becomes roughly 200-400 KB, so the shop stays fast. If anything fails, the original is uploaded.
export async function shrink(file: File, max = 1600): Promise<{ blob: Blob; name: string }> {
  const base = file.name.replace(/\.[^.]+$/, '').replace(/[^\w]/g, '_') || 'photo'
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height))
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k)
    const ctx = c.getContext('2d')!; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(bmp, 0, 0, c.width, c.height)
    const blob: Blob | null = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.82))
    if (blob && blob.size < file.size) return { blob, name: base + '.jpg' }
  } catch { /* fall through: upload the original */ }
  return { blob: file, name: file.name.replace(/[^\w.]/g, '_') }
}

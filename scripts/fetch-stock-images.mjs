// Downloads free-licence fashion photos (Pexels) into public/stock/. Run on YOUR computer: PEXELS_API_KEY=xxxx npm run stock
// Free key: https://www.pexels.com/api/ . Pexels licence allows free commercial use; credit to Pexels is appreciated.
import { mkdir, writeFile } from 'node:fs/promises'
const key = process.env.PEXELS_API_KEY
if (!key) { console.error('Set PEXELS_API_KEY first (free at pexels.com/api).'); process.exit(1) }
const queries = ['indian woman lehenga fashion', 'indian woman saree fashion', 'indian woman salwar suit kurta', 'woman elegant dress fashion portrait', 'indian bridal fashion model']
await mkdir('public/stock', { recursive: true }); const files = []
for (const [qi, q] of queries.entries()) {
  const r = await fetch(`https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&orientation=portrait&per_page=6`, { headers: { Authorization: key } })
  if (!r.ok) { console.error('Pexels error', r.status); process.exit(1) }
  for (const [i, p] of (await r.json()).photos.entries()) {
    const img = await fetch(p.src.large); const name = `stock-${qi}-${i}.jpg`
    await writeFile('public/stock/' + name, Buffer.from(await img.arrayBuffer())); files.push('/stock/' + name); console.log('saved', name, '© ' + p.photographer)
  }
}
await writeFile('public/stock/index.json', JSON.stringify(files)); console.log(`Done: ${files.length} images. Rebuild/redeploy the site.`)

// Original block-print sample artwork (no photos), from the approved preview.
// Real product photos come from Supabase (admin uploads) or public/stock (npm run stock).
const COL: [string, string][] = [['#26385E', '#F6EEDD'], ['#B5502F', '#F6EEDD'], ['#D6A236', '#2A211C'], ['#4A5D3A', '#F6EEDD'], ['#7A2E3F', '#F6EEDD']]
const pat = (k: number, a: string, b: string) =>
  k === 0 ? `<pattern id='p' width='40' height='40' patternUnits='userSpaceOnUse'><rect width='40' height='40' fill='${a}'/><circle cx='20' cy='20' r='6' fill='${b}' opacity='.8'/><circle cx='0' cy='0' r='4' fill='${b}' opacity='.6'/><circle cx='40' cy='40' r='4' fill='${b}' opacity='.6'/></pattern>`
    : k === 1 ? `<pattern id='p' width='44' height='44' patternUnits='userSpaceOnUse'><rect width='44' height='44' fill='${a}'/><path d='M22 4L40 22L22 40L4 22Z' fill='none' stroke='${b}' stroke-width='2' opacity='.8'/><circle cx='22' cy='22' r='3' fill='${b}'/></pattern>`
      : `<pattern id='p' width='50' height='50' patternUnits='userSpaceOnUse'><rect width='50' height='50' fill='${a}'/><path d='M25 10Q35 20 25 30Q15 20 25 10ZM25 30V46M25 38Q33 34 36 38' fill='${b}' stroke='${b}' opacity='.8'/></pattern>`
const SH = [
  ['M345 330L455 330L470 470L330 470Z', 'M330 470L470 470Q640 760 700 930L100 930Q160 760 330 470Z'],
  ['M350 330L450 330L465 500L335 500Z', 'M335 500L465 500Q520 760 560 930L240 930Q280 760 335 500Z'],
  ['M345 330L455 330L490 700L310 700Z', 'M320 700L480 700L470 930L410 930L400 760L390 930L330 930Z'],
]
const svg = (s: string) => 'data:image/svg+xml;utf8,' + encodeURIComponent(s)
const art = (i: number) => {
  const [a, b] = COL[i % 5], [tp, bd] = SH[i % 3], bg = ['#F3EBDD', '#EBDDC6', '#E9E1D2'][i % 3]
  return svg(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 1000'><defs>${pat(i % 3, a, b)}</defs><rect width='800' height='1000' fill='${bg}'/><path d='M170 1000V420Q170 130 400 130Q630 130 630 420V1000Z' fill='${a}' opacity='.12'/><circle cx='400' cy='255' r='42' fill='#C9A98A'/><path d='M356 250Q360 200 400 205Q440 200 444 250Q430 225 400 225Q370 225 356 250Z' fill='#2A211C'/><rect x='388' y='292' width='24' height='40' fill='#C9A98A'/><path d='${bd}' fill='url(#p)'/><path d='${tp}' fill='url(#p)' stroke='${b}' stroke-width='3'/><path d='M110 905H690' stroke='${b}' stroke-width='5'/></svg>`)
}
export let stockList: string[] = []
export const setStock = (l: string[]) => { stockList = l }
/** Portrait product art. `label` kept for call-site readability, never drawn. */
export const ph = (_label: string, i = 0) => (stockList.length ? stockList[i % stockList.length] : art(i))
/** Wide block-print banner (collections, fallbacks). */
export const phWide = (i = 0) => {
  const [a, b] = COL[i % 5]
  return svg(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 800' preserveAspectRatio='xMidYMid slice'><defs>${pat(i % 3, a, b)}</defs><rect width='1600' height='800' fill='url(#p)'/><rect width='1600' height='800' fill='${a}' opacity='.35'/></svg>`)
}

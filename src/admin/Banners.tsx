import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, ImagePlus, Trash2 } from 'lucide-react'
import { adb, isDemo } from './db'
import { store, Banner } from '../config/store'
import { applySettings } from '../lib/hydrate'
import { ph } from '../lib/img'
import { Rich } from '../pages/Home'

const empty = (): Banner => ({ kicker: 'New collection', title: 'Your *headline* here', subtitle: '', ctaText: 'Shop now', ctaLink: '/shop', image: '', active: true })

export default function Banners() {
  const [list, setList] = useState<Banner[] | null>(null); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false); const [up, setUp] = useState<number | null>(null)
  useEffect(() => { adb.from('store_settings').select('key,value').eq('key', 'home_banners').then(({ data }: any) => setList(Array.isArray(data?.[0]?.value) ? data[0].value : [])) }, [])
  if (!list) return <p>Loading…</p>
  const set = (i: number, patch: Partial<Banner>) => setList(list.map((b, k) => (k === i ? { ...b, ...patch } : b)))
  const move = (i: number, d: number) => { const n = [...list]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x); setList(n) }
  const upload = async (i: number, file?: File) => {
    if (!file) return; setUp(i); setMsg('')
    const path = `banners/${Date.now()}-${file.name.replace(/[^\w.]/g, '_')}`; const r = await adb.storage.from('product-images').upload(path, file)
    if (r.error) setMsg(r.error.message); else set(i, { image: adb.storage.from('product-images').getPublicUrl(path).data.publicUrl }); setUp(null)
  }
  const save = async () => {
    setBusy(true); setMsg('')
    const clean = list.map(b => ({ ...b, title: b.title.trim(), ctaLink: b.ctaLink.trim() || '/shop' })).filter(b => b.title)
    const { error } = await adb.from('store_settings').upsert({ key: 'home_banners', value: clean, is_public: true }, { onConflict: 'key' })
    if (error) setMsg(error.message); else { applySettings([{ key: 'home_banners', value: clean }]); setList(clean); setMsg('Saved. The homepage now shows these slides.') }
    setBusy(false)
  }
  return <>
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1>Homepage banners</h1><p className="text-sm opacity-70">The big slides at the top of the homepage. With more than one active slide they rotate every 6 seconds. With none, the default headline from Settings shows.</p></div>
      <button className="btn btn-o" onClick={() => setList([...list, empty()])}>+ Add slide</button></div>
    {!list.length && <div className="apanel text-sm">No slides yet. The homepage shows: “<Rich text={store.heroTitle} />”. <button className="underline" onClick={() => setList([empty()])}>Add your first slide</button></div>}
    {list.map((b, i) => <div key={i} className="apanel grid gap-4 lg:grid-cols-[1fr_300px]">
      <div className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><b className="font-medium">Slide {i + 1}</b>
          <div className="flex items-center gap-1"><label className="mr-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={b.active} onChange={e => set(i, { active: e.target.checked })} style={{ accentColor: '#B5502F' }} />Show</label>
            <button className="chip !px-2.5" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={15} /></button><button className="chip !px-2.5" aria-label="Move down" disabled={i === list.length - 1} onClick={() => move(i, 1)}><ArrowDown size={15} /></button>
            <button className="chip !px-2.5" aria-label="Delete slide" onClick={() => confirm('Delete this slide?') && setList(list.filter((_, k) => k !== i))}><Trash2 size={15} /></button></div></div>
        <div className="grid gap-3 sm:grid-cols-2"><label className="lbl">Small line above<input className="field" value={b.kicker ?? ''} onChange={e => set(i, { kicker: e.target.value })} placeholder="Handcrafted in Jaipur" /></label>
          <label className="lbl">Headline<input className="field" value={b.title} onChange={e => set(i, { title: e.target.value })} /><small className="opacity-60">Put *stars* around a word to colour it</small></label></div>
        <label className="lbl">Text<textarea className="field" rows={2} value={b.subtitle} onChange={e => set(i, { subtitle: e.target.value })} /></label>
        <div className="grid gap-3 sm:grid-cols-2"><label className="lbl">Button text<input className="field" value={b.ctaText} onChange={e => set(i, { ctaText: e.target.value })} /></label>
          <label className="lbl">Button link<input className="field" value={b.ctaLink} onChange={e => set(i, { ctaLink: e.target.value })} placeholder="/shop/lehengas" /></label></div>
        <div className="flex flex-wrap items-center gap-2"><label className="btn btn-o cursor-pointer"><ImagePlus size={16} />{up === i ? 'Uploading…' : b.image ? 'Change photo' : 'Upload photo'}<input type="file" accept="image/*" className="sr-only" onChange={e => upload(i, e.target.files?.[0])} /></label>
          <input className="field min-w-[200px] flex-1" placeholder="…or paste an image link" aria-label="Image link" value={b.image} onChange={e => set(i, { image: e.target.value })} /></div>
      </div>
      <div className={`hero overflow-hidden rounded-xl ${b.active ? '' : 'opacity-50'}`} aria-label="Preview"><div className="grid grid-cols-[1.2fr_1fr] items-center gap-2 p-4">
        <div><p className="text-[9px] uppercase tracking-[.2em] text-[#B5502F]">{b.kicker}</p><p className="font-serif text-[22px] leading-none [&_em]:text-[#B5502F]"><Rich text={b.title || 'Headline'} /></p><p className="mt-1 line-clamp-2 text-[10px]">{b.subtitle}</p><span className="mt-2 inline-block rounded-sm bg-[#B5502F] px-2 py-1 text-[9px] uppercase tracking-wider text-white">{b.ctaText || 'Shop'}</span></div>
        <img src={b.image || ph('banner', i)} alt="" className="aspect-[4/5] w-full rounded-t-[60px] rounded-b object-cover" /></div></div>
    </div>)}
    <div className="mt-4 flex flex-wrap items-center gap-3"><button disabled={busy} className="btn btn-t" onClick={save}>{busy ? 'Saving…' : 'Save banners'}</button>{msg && <p role="status" className="text-sm">{msg}</p>}{isDemo && <p className="text-xs opacity-60">Demo: changes last until you close this tab.</p>}</div>
  </>
}

import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, ImagePlus } from 'lucide-react'
import { shrink } from '../lib/resize'
import { adb, isDemo } from './db'
import { applySettings } from '../lib/hydrate'
import { Banner } from '../config/store'
import { Rich } from '../pages/Home'

const blank = (): Banner => ({ kicker: '', title: '', subtitle: '', ctaText: 'Shop now', ctaLink: '/shop', image: '', active: true })

/** Admin → Homepage banners. Saved as the `home_banners` setting; the homepage hero shows the active ones in this order. */
export default function Banners() {
  const [list, setList] = useState<Banner[] | null>(null); const [open, setOpen] = useState<number | null>(null)
  const [msg, setMsg] = useState<{ t: string; bad?: boolean } | null>(null); const [busy, setBusy] = useState(false); const [dirty, setDirty] = useState(false)
  useEffect(() => {
    adb.from('store_settings').select('key,value').eq('key', 'home_banners').then(({ data, error }: any) => {
      if (error) { setList([]); return setMsg({ t: error.message, bad: true }) }
      const v = data?.[0]?.value; setList(Array.isArray(v) ? v : typeof v === 'string' ? safe(v) : [])
    })
  }, [])
  const safe = (s: string): Banner[] => { try { const a = JSON.parse(s); return Array.isArray(a) ? a : [] } catch { return [] } }
  const flash = (t: string, bad = false) => { setMsg({ t, bad }); setTimeout(() => setMsg(null), 3500) }
  if (!list) return <p>Loading…</p>
  const set = (i: number, patch: Partial<Banner>) => { setList(list.map((b, k) => (k === i ? { ...b, ...patch } : b))); setDirty(true) }
  const move = (i: number, d: number) => { const j = i + d; if (j < 0 || j >= list.length) return; const n = [...list]; [n[i], n[j]] = [n[j], n[i]]; setList(n); setOpen(open === i ? j : open === j ? i : open); setDirty(true) }
  const remove = (i: number) => { if (!confirm('Remove this banner?')) return; setList(list.filter((_, k) => k !== i)); setOpen(null); setDirty(true) }
  const add = () => { setList([...list, blank()]); setOpen(list.length); setDirty(true) }
  const upload = async (i: number, file?: File) => {
    if (!file) return; setBusy(true)
    try {
      const small = await shrink(file, 2000); const path = `banners/${Date.now()}-${small.name}`
      const up = await adb.storage.from('product-images').upload(path, small.blob, { contentType: small.blob.type }); if (up.error) throw up.error
      set(i, { image: adb.storage.from('product-images').getPublicUrl(path).data.publicUrl })
    } catch (e: any) { flash(e.message || 'Could not upload the photo', true) }
    setBusy(false)
  }
  const save = async () => {
    const bad = list.findIndex(b => !b.title.trim()); if (bad >= 0) { setOpen(bad); return flash(`Banner ${bad + 1} needs a headline.`, true) }
    const clean = list.map(b => ({ ...b, title: b.title.trim(), subtitle: b.subtitle.trim(), ctaLink: b.ctaLink.trim() || '/shop' }))
    setBusy(true); const { error } = await adb.from('store_settings').upsert([{ key: 'home_banners', value: clean, is_public: true }], { onConflict: 'key' }); setBusy(false)
    if (error) return flash(error.message, true)
    applySettings([{ key: 'home_banners', value: clean }]); setDirty(false); flash('Saved. The homepage now shows these banners.')
  }
  const Inp = (i: number, k: keyof Banner, l: string, hint = '') => <label className="lbl">{l}<input className="field" value={String(list[i][k] ?? '')} onChange={e => set(i, { [k]: e.target.value } as Partial<Banner>)} />{hint && <small className="opacity-60">{hint}</small>}</label>
  return <>
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1>Homepage banners</h1><p className="text-sm opacity-70">The big slides at the top of the homepage. With no banners, the default slides are shown.</p></div><button className="btn btn-t" onClick={add}>+ Add banner</button></div>
    {!list.length && <div className="apanel text-sm opacity-80">No banners yet. Add one, or leave this empty to keep the default homepage slides.</div>}
    {list.map((b, i) => <div key={i} className="apanel">
      <div className="flex flex-wrap items-center gap-3">
        {b.image ? <img src={b.image} alt="" className="h-16 w-12 rounded object-cover" /> : <span className="grid h-16 w-12 place-items-center rounded bg-black/10 text-xs">No photo</span>}
        <div className="min-w-0 flex-1"><b className="font-medium">{b.title ? <Rich text={b.title} /> : <span className="opacity-60">Untitled banner</span>}</b><br /><span className="text-xs opacity-60">Slide {i + 1}</span></div>
        <button className={`st ${b.active ? 'ok' : ''}`} onClick={() => set(i, { active: !b.active })} title="Click to show or hide this slide">{b.active ? 'Showing' : 'Hidden'}</button>
        <button className="ic !min-w-[36px]" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={16} /></button>
        <button className="ic !min-w-[36px]" aria-label="Move down" disabled={i === list.length - 1} onClick={() => move(i, 1)}><ArrowDown size={16} /></button>
        <button className="underline" onClick={() => setOpen(open === i ? null : i)}>{open === i ? 'Close' : 'Edit'}</button>
        <button className="text-terra underline" onClick={() => remove(i)}>Remove</button>
      </div>
      {open === i && <div className="mt-4 grid gap-3 border-t border-black/10 pt-4 sm:grid-cols-2">
        {Inp(i, 'kicker', 'Small line above headline')}{Inp(i, 'title', 'Headline', 'Put *stars* around a word to colour it')}
        <label className="lbl sm:col-span-2">Text<textarea className="field" rows={2} value={b.subtitle} onChange={e => set(i, { subtitle: e.target.value })} /></label>
        {Inp(i, 'ctaText', 'Button text')}{Inp(i, 'ctaLink', 'Button link', 'e.g. /shop/lehengas or /shop?occasion=Wedding')}
        <div className="sm:col-span-2"><p className="text-sm">Photo <small className="opacity-60">(portrait works best)</small></p>
          <label className="mt-1 inline-flex cursor-pointer items-center gap-2 rounded-md border-2 border-dashed border-[#D6BF9C] px-4 py-3 text-sm"><ImagePlus size={18} />{b.image ? 'Change photo' : 'Upload photo'}<input type="file" accept="image/*" className="sr-only" onChange={e => upload(i, e.target.files?.[0])} /></label></div>
      </div>}
    </div>)}
    <div className="mt-4 flex flex-wrap items-center gap-3"><button disabled={busy || !dirty} className="btn btn-t" onClick={save}>{busy ? 'Please wait…' : 'Save banners'}</button>
      {dirty && <span className="text-sm opacity-70">Unsaved changes</span>}{msg && <p role="status" className={`text-sm ${msg.bad ? 'err' : 'text-green-700'}`}>{msg.bad ? '' : '✓ '}{msg.t}</p>}</div>
    {isDemo && <p className="mt-2 text-xs opacity-60">Demo: changes last until you close this tab.</p>}
  </>
}

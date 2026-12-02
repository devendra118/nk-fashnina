import { useEffect, useState } from 'react'
import { adb } from './db'
import { applySettings } from '../lib/hydrate'
import { store } from '../config/store'

const slug = (s: string) => s.toLowerCase().replace(/&/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const useFlash = () => { const [m, setM] = useState<{ t: string; bad?: boolean } | null>(null); return [m, (t: string, bad = false) => { setM({ t, bad }); setTimeout(() => setM(null), 3000) }] as const }
const Flash = ({ m }: { m: { t: string; bad?: boolean } | null }) => m ? <p role="status" className={`mt-3 text-sm ${m.bad ? 'err' : 'text-green-700'}`}>{m.bad ? '' : '✓ '}{m.t}</p> : null

export function Categories() {
  const [rows, setRows] = useState<any[] | null>(null); const [name, setName] = useState(''); const [m, flash] = useFlash()
  const load = async () => setRows((await adb.from('categories').select('*').order('sort_order')).data ?? [])
  useEffect(() => { load() }, [])
  const run = async (p: PromiseLike<any>, ok: string) => { const { error } = await p; error ? flash(error.message, true) : flash(ok); load() }
  return <>
    <h1>Categories</h1><p className="text-sm opacity-70">These show in the website menu. Keep it short: the menu is designed for about 5.</p>
    <div className="apanel max-w-2xl">
      <form className="flex flex-wrap gap-2" onSubmit={e => { e.preventDefault(); if (name.trim()) { run(adb.from('categories').insert({ name: name.trim(), slug: slug(name), sort_order: (rows?.length ?? 0) + 1, active: true }), 'Category added'); setName('') } }}>
        <input className="field min-w-[200px] flex-1" placeholder="New category name" aria-label="New category name" value={name} onChange={e => setName(e.target.value)} /><button className="btn btn-t">Add</button></form>
      <Flash m={m} />
      <table className="tbl mt-3"><thead><tr><th>Name</th><th>Order</th><th>Status</th><th /></tr></thead><tbody>{(rows ?? []).map(r => <tr key={r.id}><td>{r.name}<br /><span className="text-xs opacity-60">/shop/{r.slug}</span></td>
        <td><input type="number" aria-label={`Order of ${r.name}`} className="field !min-h-[38px] w-20" defaultValue={r.sort_order} onBlur={e => Number(e.target.value) !== r.sort_order && run(adb.from('categories').update({ sort_order: Number(e.target.value) }).eq('id', r.id), 'Order saved')} /></td>
        <td><button className={`st ${r.active ? 'ok' : ''}`} onClick={() => run(adb.from('categories').update({ active: !r.active }).eq('id', r.id), r.active ? 'Hidden from menu' : 'Shown in menu')}>{r.active ? 'Shown' : 'Hidden'}</button></td>
        <td><button className="text-terra underline" onClick={() => confirm(`Delete “${r.name}”? Products in it become uncategorised.`) && run(adb.from('categories').delete().eq('id', r.id), 'Deleted')}>Delete</button></td></tr>)}</tbody></table></div></>
}

export function Coupons() {
  const [rows, setRows] = useState<any[] | null>(null); const [n, setN] = useState<any>({ type: 'percent' }); const [m, flash] = useFlash()
  const load = async () => setRows((await adb.from('coupons').select('*').order('code')).data ?? [])
  useEffect(() => { load() }, [])
  const run = async (p: PromiseLike<any>, ok: string) => { const { error } = await p; error ? flash(error.message, true) : flash(ok); load() }
  const I = (k: string, l: string, t = 'text') => <label className="lbl">{l}<input type={t} min={t === 'number' ? 0 : undefined} className="field" value={n[k] ?? ''} onChange={e => setN({ ...n, [k]: e.target.value })} /></label>
  const add = (e: React.FormEvent) => {
    e.preventDefault(); if (!n.code?.trim() || !(Number(n.value) > 0)) return flash('Code and a value above 0 are required.', true)
    if (n.type === 'percent' && Number(n.value) > 90) return flash('Percent discount looks too high.', true)
    run(adb.from('coupons').insert({ code: n.code.trim().toUpperCase(), type: n.type, value: Number(n.value), min_order: Number(n.min) || 0, max_discount: n.max ? Number(n.max) : null, expires_at: n.exp || null, usage_limit: n.limit ? Number(n.limit) : null, active: true }), 'Coupon added'); setN({ type: 'percent' })
  }
  return <>
    <h1>Coupons</h1><p className="text-sm opacity-70">Discount codes customers type at checkout. The server checks them, so they can't be faked.</p>
    <form className="apanel grid gap-3 sm:grid-cols-4" onSubmit={add}>{I('code', 'Code')}<label className="lbl">Type<select className="field" value={n.type} onChange={e => setN({ ...n, type: e.target.value })}><option value="percent">% off</option><option value="fixed">₹ off</option></select></label>{I('value', n.type === 'percent' ? 'Percent' : 'Amount (₹)', 'number')}{I('min', 'Min order (₹)', 'number')}
      {I('max', 'Max discount (₹)', 'number')}{I('exp', 'Expires on', 'date')}{I('limit', 'Usage limit', 'number')}<div className="flex items-end"><button className="btn btn-t w-full">Add coupon</button></div></form>
    <Flash m={m} />
    <div className="apanel overflow-x-auto"><table className="tbl"><thead><tr><th>Code</th><th>Discount</th><th>Min order</th><th>Expires</th><th>Status</th><th /></tr></thead><tbody>{(rows ?? []).map(r => <tr key={r.id}><td className="font-medium">{r.code}</td><td>{r.type === 'percent' ? `${r.value}%${r.max_discount ? ` (max ₹${r.max_discount})` : ''}` : `₹${r.value}`}</td><td>₹{r.min_order}</td><td>{r.expires_at ? new Date(r.expires_at).toLocaleDateString('en-IN') : 'Never'}</td>
      <td><button className={`st ${r.active ? 'ok' : ''}`} onClick={() => run(adb.from('coupons').update({ active: !r.active }).eq('id', r.id), r.active ? 'Coupon paused' : 'Coupon active')}>{r.active ? 'Active' : 'Paused'}</button></td>
      <td><button className="text-terra underline" onClick={() => confirm(`Delete ${r.code}?`) && run(adb.from('coupons').delete().eq('id', r.id), 'Deleted')}>Delete</button></td></tr>)}</tbody></table></div></>
}

const GROUPS: [string, [string, string, string?][]][] = [
  ['Homepage', [['hero_kicker', 'Small line above headline'], ['hero_title', 'Homepage headline', 'Put *stars* around a word to colour it. Homepage banners, if any, replace this.'], ['tagline', 'Homepage text'], ['announcement', 'Top announcement bar', 'Leave empty for the automatic free-shipping / COD line']]],
  ['Contact', [['store_name', 'Store name'], ['contact_email', 'Email'], ['phone', 'Phone'], ['whatsapp', 'WhatsApp number', 'Digits with country code, e.g. 918302296663'], ['instagram', 'Instagram link']]],
  ['Shipping', [['shipping_fee', 'Shipping fee (₹)'], ['free_shipping_above', 'Free shipping above (₹)']]],
  ['Invoices', [['business_address', 'Business address on invoices'], ['gstin', 'GSTIN', 'Shown in the website footer, Terms page and on invoices']]],
]
const NUM = ['shipping_fee', 'free_shipping_above']
export function StoreSettings() {
  const [s, setS] = useState<any>(null); const [m, flash] = useFlash(); const [busy, setBusy] = useState(false)
  useEffect(() => { adb.from('store_settings').select('key,value').then(({ data }: any) => { const o: any = Object.fromEntries((data ?? []).map((x: any) => [x.key, typeof x.value === 'string' ? x.value : JSON.stringify(x.value)])); if (!o.gstin) o.gstin = store.gstin; setS(o) }) }, [])
  if (!s) return <p>Loading…</p>
  const save = async () => {
    setBusy(true)
    const rows = [...GROUPS.flatMap(([, f]) => f.map(([k]) => ({ key: k, value: NUM.includes(k) ? Number(s[k]) || 0 : s[k] ?? '', is_public: true }))), { key: 'cod_enabled', value: s.cod_enabled === 'true', is_public: true }]
    const { error } = await adb.from('store_settings').upsert(rows, { onConflict: 'key' }); setBusy(false)
    if (error) flash(error.message, true); else { applySettings(rows); flash('Saved. The website uses the new details straight away.') }
  }
  return <>
    <h1>Settings</h1><p className="text-sm opacity-70">Change website text and details without touching code.</p>
    {GROUPS.map(([g, fields]) => <fieldset key={g} className="apanel grid max-w-3xl gap-3"><legend className="sr-only">{g}</legend><b className="font-medium">{g}</b>
      {fields.map(([k, l, hint]) => <label key={k} className="lbl">{l}<input className="field" inputMode={NUM.includes(k) || k === 'whatsapp' ? 'numeric' : undefined} value={s[k] ?? ''} onChange={e => setS({ ...s, [k]: e.target.value })} />{hint && <small className="opacity-60">{hint}</small>}</label>)}
      {g === 'Shipping' && <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={s.cod_enabled === 'true'} onChange={e => setS({ ...s, cod_enabled: String(e.target.checked) })} style={{ accentColor: '#B5502F' }} />Offer cash on delivery</label>}</fieldset>)}
    <div className="mt-4 flex items-center gap-3"><button disabled={busy} className="btn btn-t" onClick={save}>{busy ? 'Saving…' : 'Save settings'}</button><Flash m={m} /></div></>
}

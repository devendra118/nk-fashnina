import { useEffect, useState } from 'react'
import { shrink } from '../lib/resize'
import { ImagePlus, X } from 'lucide-react'
import { adb, isDemo } from './db'
import { inr } from '../config/store'

const SIZES = ['XS', 'S', 'M', 'L', 'XL']
const blank = () => ({ name: '', sku: '', category_id: '', price: '', sale_price: '', fabric: '', collection: '', occasion: '', description: '', featured: false, new_arrival: true, best_seller: false, active: true, stock: Object.fromEntries(SIZES.map(s => [s, 0])), images: [] as any[], files: [] as File[] })
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export default function Products() {
  const [list, setList] = useState<any[] | null>(null); const [cats, setCats] = useState<any[]>([]); const [f, setF] = useState<any>(null); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false); const [q, setQ] = useState('')
  const reload = async () => {
    const [p, c] = await Promise.all([adb.from('products').select('id,name,sku,price,sale_price,active,category_id,product_variants(stock),product_images(url,sort_order)').order('created_at', { ascending: false }), adb.from('categories').select('id,name').order('sort_order')])
    setList(p.data ?? []); setCats(c.data ?? [])
  }
  useEffect(() => { reload() }, [])
  const edit = async (id?: string) => {
    setMsg(''); if (!id) return setF(blank())
    const { data: p } = await adb.from('products').select('*, product_variants(size,stock), product_images(id,url,sort_order)').eq('id', id).single(); if (!p) return
    const stock: any = Object.fromEntries(SIZES.map(s => [s, 0])); p.product_variants.forEach((v: any) => { stock[v.size] = v.stock })
    setF({ ...blank(), ...p, price: p.price ?? '', sale_price: p.sale_price ?? '', category_id: p.category_id ?? '', stock, images: [...p.product_images].sort((a: any, b: any) => a.sort_order - b.sort_order), files: [] })
  }
  const save = async () => {
    setMsg(''); if (!f.name.trim() || !f.sku.trim() || !(Number(f.price) > 0)) return setMsg('Name, SKU and a price above 0 are required.')
    if (f.sale_price !== '' && Number(f.sale_price) >= Number(f.price)) return setMsg('Sale price must be lower than the price.')
    setBusy(true)
    try {
      const row: any = { name: f.name.trim(), sku: f.sku.trim().toUpperCase(), slug: f.slug || slugify(f.name), category_id: f.category_id || null, price: Number(f.price), sale_price: f.sale_price === '' ? null : Number(f.sale_price), fabric: f.fabric, collection: f.collection, occasion: f.occasion, description: f.description, featured: f.featured, new_arrival: f.new_arrival, best_seller: f.best_seller, active: f.active }
      const r = f.id ? await adb.from('products').update(row).eq('id', f.id).select().single() : await adb.from('products').insert(row).select().single(); if (r.error) throw r.error
      const pid = r.data.id
      // One row per size: update the existing size row (even if the SKU changed) so editing never creates duplicate sizes.
      const ex = await adb.from('product_variants').select('id,size').eq('product_id', pid); if (ex.error) throw ex.error
      for (const s of SIZES) {
        const stock = Math.max(0, Math.floor(Number(f.stock[s]) || 0)); const old = (ex.data ?? []).find((x: any) => x.size === s)
        const w = old ? await adb.from('product_variants').update({ sku: `${row.sku}-${s}`, stock, active: true }).eq('id', old.id) : await adb.from('product_variants').insert({ product_id: pid, sku: `${row.sku}-${s}`, size: s, stock })
        if (w.error) throw w.error
      }
      let n = f.images.length
      for (const file of f.files as File[]) {
        const small = await shrink(file); const path = `${pid}/${Date.now()}-${small.name}`; const up = await adb.storage.from('product-images').upload(path, small.blob, { contentType: small.blob.type }); if (up.error) throw up.error
        const ins = await adb.from('product_images').insert({ product_id: pid, url: adb.storage.from('product-images').getPublicUrl(path).data.publicUrl, sort_order: n, is_main: n === 0 }); if (ins.error) throw ins.error; n++
      }
      setF(null); await reload()
    } catch (e: any) { setMsg(e.message || 'Could not save') }
    setBusy(false)
  }
  const del = async (id: string) => { if (confirm('Delete this product permanently? Past orders keep their details.')) { const { error } = await adb.from('products').delete().eq('id', id); if (error) alert(error.message); reload() } }
  const toggle = async (p: any) => { const { error } = await adb.from('products').update({ active: !p.active }).eq('id', p.id); if (error) alert(error.message); reload() }
  const Inp = (l: string, k: string, t = 'text', hint = '') => <label className="lbl">{l}<input type={t} min={t === 'number' ? 0 : undefined} className="field" value={f[k] ?? ''} onChange={e => setF({ ...f, [k]: e.target.value })} />{hint && <small className="opacity-60">{hint}</small>}</label>

  if (f) return <>
    <button className="text-sm underline" onClick={() => setF(null)}>← All products</button>
    <h1 className="mt-2">{f.id ? 'Edit product' : 'New product'}</h1>
    <div className="apanel grid max-w-3xl gap-4">
      <div className="grid gap-4 sm:grid-cols-2">{Inp('Product name', 'name')}{Inp('SKU (unique code)', 'sku', 'text', 'e.g. NK-009')}</div>
      <div className="grid gap-4 sm:grid-cols-3"><label className="lbl">Category<select className="field" value={f.category_id} onChange={e => setF({ ...f, category_id: e.target.value })}><option value="">Choose…</option>{cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>{Inp('Price (₹)', 'price', 'number')}{Inp('Sale price (₹)', 'sale_price', 'number', 'Leave empty if not on sale')}</div>
      <div className="grid gap-4 sm:grid-cols-3">{Inp('Fabric', 'fabric')}{Inp('Collection', 'collection')}{Inp('Occasion', 'occasion', 'text', 'Wedding, Festive, Mehendi…')}</div>
      <label className="lbl">Description<textarea className="field" rows={4} value={f.description ?? ''} onChange={e => setF({ ...f, description: e.target.value })} /></label>
      <fieldset><legend className="text-sm">Stock per size</legend><div className="mt-1 grid grid-cols-5 gap-2">{SIZES.map(s => <label key={s} className="text-xs">{s}<input type="number" min={0} className="field mt-1" value={f.stock[s]} onChange={e => setF({ ...f, stock: { ...f.stock, [s]: e.target.value } })} /></label>)}</div></fieldset>
      <div className="flex flex-wrap gap-x-5 text-sm">{([['active', 'Live on website'], ['featured', 'Featured'], ['new_arrival', 'New arrival'], ['best_seller', 'Best seller']] as const).map(([k, l]) => <label key={k} className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={!!f[k]} onChange={e => setF({ ...f, [k]: e.target.checked })} style={{ accentColor: '#B5502F' }} />{l}</label>)}</div>
      <div><p className="text-sm">Photos <small className="opacity-60">(first photo is the main one; portrait 4:5 works best)</small></p>
        <div className="mt-2 flex flex-wrap gap-2">
          {f.images.map((im: any) => <div key={im.id} className="relative"><img src={im.url} alt="" className="h-28 w-[88px] rounded-md object-cover" /><button aria-label="Remove photo" className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-black/60 text-white" onClick={async () => { const r = await adb.from('product_images').delete().eq('id', im.id); if (r.error) return setMsg(r.error.message); setF({ ...f, images: f.images.filter((x: any) => x.id !== im.id) }) }}><X size={14} /></button></div>)}
          {f.files.map((file: File, i: number) => <div key={i} className="relative"><img src={URL.createObjectURL(file)} alt="" className="h-28 w-[88px] rounded-md object-cover opacity-80" /><span className="absolute inset-x-1 bottom-1 rounded bg-black/60 px-1 text-[10px] text-white">New</span></div>)}
          <label className="grid h-28 w-[88px] cursor-pointer place-items-center rounded-md border-2 border-dashed border-[#E6DBC8] text-center text-xs opacity-80 hover:opacity-100"><span><ImagePlus className="mx-auto mb-1" size={20} />Add photos</span><input type="file" accept="image/*" multiple className="sr-only" onChange={e => setF({ ...f, files: [...f.files, ...Array.from(e.target.files ?? [])] })} /></label>
        </div></div>
      {msg && <p role="alert" className="err">{msg}</p>}
      <div className="flex gap-3"><button disabled={busy} className="btn btn-t" onClick={save}>{busy ? 'Saving…' : 'Save product'}</button><button className="btn btn-o" onClick={() => setF(null)}>Cancel</button></div>
      {isDemo && <p className="text-xs opacity-60">Demo: changes last until you close this tab.</p>}
    </div></>

  const shown = (list ?? []).filter(p => !q || (p.name + p.sku).toLowerCase().includes(q.toLowerCase()))
  return <>
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1>Products</h1><p className="text-sm opacity-70">{list ? `${list.length} products` : 'Loading…'}</p></div><button className="btn btn-t" onClick={() => edit()}>+ Add product</button></div>
    <div className="apanel"><input className="field" placeholder="Search by name or SKU" aria-label="Search products" value={q} onChange={e => setQ(e.target.value)} />
      <div className="mt-3 overflow-x-auto"><table className="tbl"><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th /></tr></thead><tbody>
        {shown.map(p => { const st = p.product_variants.reduce((s: number, x: any) => s + x.stock, 0); const img = [...(p.product_images ?? [])].sort((a: any, b: any) => a.sort_order - b.sort_order)[0]?.url
          return <tr key={p.id}><td><div className="flex items-center gap-3">{img ? <img src={img} alt="" className="h-14 w-11 rounded object-cover" /> : <span className="h-14 w-11 rounded bg-black/10" />}<span>{p.name}<br /><span className="text-xs opacity-60">{p.sku}</span></span></div></td>
            <td>{cats.find(c => c.id === p.category_id)?.name ?? '—'}</td><td>{p.sale_price ? <><b className="font-medium text-terra">{inr(p.sale_price)}</b><br /><s className="text-xs opacity-60">{inr(p.price)}</s></> : inr(p.price)}</td>
            <td>{st === 0 ? <span className="st bad">Out of stock</span> : st <= 3 ? <span className="st wait">Low · {st}</span> : st}</td>
            <td><button className={`st ${p.active ? 'ok' : ''}`} onClick={() => toggle(p)} title="Click to show/hide on the website">{p.active ? 'Live' : 'Hidden'}</button></td>
            <td className="whitespace-nowrap"><button className="mr-3 underline" onClick={() => edit(p.id)}>Edit</button><button className="text-terra underline" onClick={() => del(p.id)}>Delete</button></td></tr> })}
      </tbody></table>{list && !shown.length && <p className="py-4 text-sm opacity-70">No products found.</p>}</div></div>
  </>
}

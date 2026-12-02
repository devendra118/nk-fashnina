// Single place to edit brand details. Values saved in Admin → Settings (Supabase) override these at runtime.
export type Banner = { title: string; subtitle: string; kicker?: string; ctaText: string; ctaLink: string; image: string; active: boolean }
export const store = {
  brandName: 'NK. fashnina',
  heroKicker: 'Handcrafted in Jaipur',
  heroTitle: 'Prints, *patience* & heritage', // wrap a word in *stars* to colour it
  tagline: 'Designer lehengas, sarees and suits made with block print, bandhani and gota patti. Limited pieces, finished by hand.',
  announcement: '', // empty = automatic: free-shipping / COD / Jaipur line
  location: 'Jaipur, Rajasthan, India',
  businessAddress: 'Jaipur, Rajasthan, India', // shown on invoices
  gstin: '08RWTPK5770D1ZN', // shown in the footer, Terms page and invoices (Admin → Settings can override)
  legalName: 'Neha Kumawat', tradeName: 'NK FASHNINA', // as registered on GST
  instagram: 'https://www.instagram.com/neha.kumaw288/',
  instagramHandle: '@neha.kumaw288',
  whatsapp: '918302296663', // digits with country code
  email: 'designerneha088@gmail.com', phone: '+91 83022 96663', youtube: '', facebook: '', pinterest: '',
  currency: 'INR',
  freeShippingAbove: 1999, shippingFee: 99, codEnabled: true,
  // Policy values used on the Shipping / Returns pages. CONFIRM with the designer.
  returnDays: 7, dispatchTime: '5–7 business days', deliveryTime: '3–7 business days after dispatch', policyUpdated: 'November 2026',
  banners: [] as Banner[], // homepage hero slides, managed in Admin → Homepage banners
  get shippingMessage() { return `Free shipping above ${inr(Number(this.freeShippingAbove))}.` },
}
export const waLink = (text: string) =>
  store.whatsapp ? `https://wa.me/${store.whatsapp}?text=${encodeURIComponent(text)}` : ''
export const inr = (n: number) => '₹' + Number(n || 0).toLocaleString('en-IN')
export const announcement = () => store.announcement || `Free shipping over ${inr(Number(store.freeShippingAbove))}${store.codEnabled ? ' · Cash on delivery available' : ''} · Designed in Jaipur`

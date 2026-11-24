import { ph } from '../lib/img'
const names = ['Lehengas','Sarees','Suits & Kurtas','Dresses','Sale']
export const categories = names.map((name, i) => ({ id: 'c' + i, slug: name.toLowerCase().replace(/ & /g, '-').replace(/ /g, '-'), name, image: ph('', i) }))
export const occasions = ['Wedding','Reception','Engagement','Mehendi','Haldi','Festive','Party']

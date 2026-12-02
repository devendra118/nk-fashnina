import { soldMap } from '../lib/orders'
import { guard } from '../lib/guard'
// If order storage is unavailable the shop still works: it just shows the stock numbers from products.ts.
export default guard('stock', async () => new Response(JSON.stringify(await soldMap().catch(() => ({}))), { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=30' } }))

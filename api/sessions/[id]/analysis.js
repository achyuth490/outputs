import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const file=join(dirname(fileURLToPath(import.meta.url)),'..','..','..','data','journeys.json');
export default async function handler(req,res){
 if(req.method!=='GET') return res.status(405).json({error:'Method not allowed'});
 try { const db=JSON.parse(await readFile(file,'utf8')); const session=db.sessions.find(x=>x.id===req.query.id); if(!session) return res.status(404).json({error:'Session not found'}); const text=session.signals.join(' ').toLowerCase(); let analysis;
 if(text.includes('payment declined')) analysis={cause:'Payment failure',confidence:94,explanation:'Checkout began, the card was declined, and the shopper exited while the cart remained active. This sequence suggests payment interruption rather than low product interest.',actionTitle:'Offer another way to pay',message:`Your ${session.product} is still in your cart. Try another payment method to finish checkout.`,signals:['Checkout started','Card declined','Cart active']};
 else if(text.includes('size guide')) analysis={cause:'Sizing uncertainty',confidence:89,explanation:'The shopper viewed the size guide repeatedly without selecting a size, suggesting fit reassurance may help.',actionTitle:'Share a helpful fit guide',message:`Need help finding your fit? Take another look at the size guide for ${session.product}.`,signals:['Size guide viewed twice','Reviews opened','No size selected']};
 else analysis={cause:'Delivery uncertainty',confidence:87,explanation:'The shopper compared products and checked shipping details twice before leaving with an active cart. This points to delivery uncertainty rather than low product interest.',actionTitle:'Send a delivery estimate',message:`Your ${session.product} is in stock. Check the estimated delivery date at checkout.`,signals:['Products compared','Shipping viewed twice','Cart active']};
 return res.status(200).json({session,analysis,method:'transparent demo rules',demo:true}); } catch { return res.status(500).json({error:'Could not analyze session'}); }
}

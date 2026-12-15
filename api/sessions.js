import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const dataFile = join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'journeys.json');
export default async function handler(req,res) {
 if(req.method!=='GET') return res.status(405).json({error:'Method not allowed'});
 try { const db=JSON.parse(await readFile(dataFile,'utf8')); return res.status(200).json({sessions:db.sessions.map(({id,initials,customerType,product,price})=>({id,initials,customerType,product,price}))}); } catch { return res.status(500).json({error:'Could not load sample sessions'}); }
}

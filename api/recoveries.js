export default async function handler(req,res){
 if(req.method!=='POST') return res.status(405).json({error:'Method not allowed'});
 const {sessionId,action,message}=req.body||{};
 if(!['S-2841','S-1973','S-3308'].includes(sessionId)) return res.status(400).json({error:'Unknown sample session'});
 return res.status(201).json({recovery:{id:`R-${Date.now()}`,sessionId,action:String(action||'').slice(0,100),status:'approved in demo',approvedAt:new Date().toISOString()},note:'Demo only. No customer message was sent.'});
}

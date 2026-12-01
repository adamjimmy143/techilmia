const {getAdmin, requireAdmin, sendError} = require('./_lib');
module.exports = async (req,res) => {
 try {
  const ref=getAdmin().firestore().collection('websiteContent').doc('settings');
  if(req.method==='GET'){const s=await ref.get();return res.status(200).json({settings:s.exists?s.data():{}})}
  await requireAdmin(req);
  if(req.method==='POST'){
   const d=req.body||{}, allowed=['seoTitle','seoDescription','contactEmail','whatsapp','youtubeUrl'], out={};
   for(const k of allowed){if(d[k]!==undefined){if(typeof d[k]!=='string'||d[k].length>2000)return res.status(400).json({error:'Invalid '+k});out[k]=d[k].trim();}}
   if(out.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(out.contactEmail))return res.status(400).json({error:'Invalid contact email.'});
   if(out.whatsapp && !/^\d{8,16}$/.test(out.whatsapp))return res.status(400).json({error:'WhatsApp must contain 8–16 digits including country code.'});
   if(out.youtubeUrl && !/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//i.test(out.youtubeUrl))return res.status(400).json({error:'Use a valid YouTube URL.'});
   await ref.set(out,{merge:true});return res.status(200).json({ok:true});
  }
  res.setHeader('Allow','GET, POST');return res.status(405).end();
 }catch(e){sendError(res,e)}
};

const crypto=require('crypto');
const {requireAdmin,sendError}=require('./_lib');
module.exports=async(req,res)=>{
 try{
  await requireAdmin(req);
  const cloud=process.env.CLOUDINARY_CLOUD_NAME,key=process.env.CLOUDINARY_API_KEY,secret=process.env.CLOUDINARY_API_SECRET;
  if(!cloud||!key||!secret)return res.status(503).json({error:'Cloudinary credentials are not configured in Vercel.'});
  const auth='Basic '+Buffer.from(key+':'+secret).toString('base64');
  if(req.method==='GET'){
   const u=`https://api.cloudinary.com/v1_1/${cloud}/resources/image/upload?prefix=techilmia-website/&max_results=50`;
   const r=await fetch(u,{headers:{Authorization:auth}}),d=await r.json();
   if(!r.ok)return res.status(r.status).json({error:d.error?.message||'Cloudinary list failed.'});
   return res.status(200).json({resources:(d.resources||[]).map(x=>({public_id:x.public_id,secure_url:x.secure_url,format:x.format}))});
  }
  if(req.method==='DELETE'){
   const id=String(req.body?.public_id||'');
   if(!id.startsWith('techilmia-website/')||id.length>250)return res.status(400).json({error:'Invalid media ID.'});
   const timestamp=Math.floor(Date.now()/1000),toSign=`public_id=${id}&timestamp=${timestamp}`;
   const signature=crypto.createHash('sha1').update(toSign+secret).digest('hex');
   const body=new URLSearchParams({public_id:id,timestamp:String(timestamp),api_key:key,signature});
   const r=await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/destroy`,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body});
   const d=await r.json();if(!r.ok||d.result!=='ok')return res.status(400).json({error:d.result||d.error?.message||'Delete failed.'});
   return res.status(200).json({ok:true});
  }
  res.setHeader('Allow','GET, DELETE');return res.status(405).end();
 }catch(e){sendError(res,e)}
};

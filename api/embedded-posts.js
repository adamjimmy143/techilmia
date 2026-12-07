const {getAdmin,requireAdmin,sendError}=require('./_lib');
const clean=(v,n=2000)=>typeof v==='string'?v.trim().slice(0,n):'';
function safeHtml(html){let s=clean(html,500000);s=s.replace(/<(script|style|iframe|object|embed|form|input|button|textarea|video|audio)[\s\S]*?<\/\1\s*>/gi,'').replace(/<(script|style|iframe|object|embed|form|input|button|textarea|video|audio)\b[^>]*\/?\s*>/gi,'').replace(/\s(on[a-z]+|srcdoc)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi,'').replace(/javascript\s*:/gi,'');return s;}
module.exports=async(req,res)=>{try{const col=getAdmin().firestore().collection('websiteEmbeddedPosts');
 if(req.method==='GET'){const isAdmin=req.query?.admin==='1';if(isAdmin){await requireAdmin(req);const snap=await col.get();return res.status(200).json({items:snap.docs.map(d=>({slug:d.id,...d.data()}))});}const snap=await col.get();return res.status(200).json({items:snap.docs.map(d=>({slug:d.id,...d.data()}))});}
 await requireAdmin(req);const d=req.body||{},slug=clean(d.slug,120).toLowerCase();if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))return res.status(400).json({error:'Invalid blog slug.'});
 if(req.method==='POST'||req.method==='PUT'){const title=clean(d.title,180),description=clean(d.description,1000),html=safeHtml(d.html||'');if(!title||!html.replace(/<[^>]*>/g,'').trim())return res.status(400).json({error:'Title and article content are required.'});const item={title,description,seoTitle:clean(d.seoTitle||title,180),seoDescription:clean(d.seoDescription||description,320),keywords:Array.isArray(d.keywords)?d.keywords.filter(x=>typeof x==='string').slice(0,30).map(x=>clean(x,80)):[],html,hidden:!!d.hidden,updatedAt:new Date().toISOString()};await col.doc(slug).set(item,{merge:true});return res.status(200).json({ok:true,item:{slug,...item}});}
 if(req.method==='DELETE'){await col.doc(slug).delete();return res.status(200).json({ok:true});}
 res.setHeader('Allow','GET, POST, PUT, DELETE');return res.status(405).end();
 }catch(e){sendError(res,e)}};

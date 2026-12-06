const {getAdmin, requireAdmin, sendError} = require('./_lib');
const db = () => getAdmin().firestore();
const clean = (v, max=20000) => typeof v === 'string' ? v.trim().slice(0,max) : '';
const slugify = s => clean(s,180).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,100);
function safeHtml(html) {
  let s = clean(html, 500000);
  s = s.replace(/<(script|style|iframe|object|embed|form|input|button|textarea|video|audio)[\s\S]*?<\/\1\s*>/gi,'');
  s = s.replace(/<(script|style|iframe|object|embed|form|input|button|textarea|video|audio)\b[^>]*\/?>/gi,'');
  s = s.replace(/\s(on[a-z]+|srcdoc)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi,'');
  s = s.replace(/\s(href|src)\s*=\s*(["'])\s*javascript:[\s\S]*?\2/gi,'');
  s = s.replace(/javascript\s*:/gi,'');
  return s;
}
module.exports = async (req,res) => {
 try {
  const col=db().collection('websitePosts');
  if(req.method==='GET') {
   const isAdmin = req.query && req.query.admin === '1';
   if(isAdmin) {
    await requireAdmin(req);
    const snap=await col.orderBy('updatedAt','desc').limit(100).get();
    return res.status(200).json({posts:snap.docs.map(d=>({id:d.id,...d.data()}))});
   }
   const snap=await col.where('status','==','published').limit(100).get();
   const published=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>String(b.publishedAt||'').localeCompare(String(a.publishedAt||'')));
   return res.status(200).json({posts:published.map(d=>({id:d.id,title:d.title,slug:d.id,excerpt:d.excerpt,featuredImage:d.featuredImage,category:d.category,publishedAt:d.publishedAt,seoTitle:d.seoTitle,seoDescription:d.seoDescription}))});
  }
  await requireAdmin(req);
  if(req.method==='POST' || req.method==='PUT') {
   const d=req.body||{}, title=clean(d.title,180), slug=slugify(d.slug||title);
   if(!title || !slug) return res.status(400).json({error:'Title and a valid URL slug are required.'});
   const html=safeHtml(d.html||'');
   if(!html.replace(/<[^>]*>/g,'').trim()) return res.status(400).json({error:'Please add article content before saving.'});
   const ref=col.doc(slug), originalSlug=req.method==='PUT'?slugify(d.originalSlug||slug):slug, oldRef=col.doc(originalSlug), old=await oldRef.get(), target=await ref.get();
   if(req.method==='POST' && target.exists) return res.status(409).json({error:'This URL slug already exists. Choose another slug.'});
   const status=d.status==='published'?'published':'draft';
   const now=new Date().toISOString();
   const post={
    title,slug,excerpt:clean(d.excerpt,500),html,
    featuredImage:clean(d.featuredImage,2000),category:clean(d.category,80)||'Insights',
    seoTitle:clean(d.seoTitle||title,180),seoDescription:clean(d.seoDescription||d.excerpt,320),
    keywords:clean(d.keywords,500),imageAlt:clean(d.imageAlt,250),
    status,updatedAt:now,createdAt:old.exists?(old.data().createdAt||now):now,
    publishedAt:status==='published'?(old.exists&&old.data().publishedAt?old.data().publishedAt:now):null
   };
   if(target.exists && slug!==originalSlug)return res.status(409).json({error:'The new URL slug is already in use.'});
   const batch=db().batch();batch.set(ref,post);if(req.method==='PUT' && originalSlug!==slug && old.exists)batch.delete(oldRef);await batch.commit();
   return res.status(200).json({ok:true,post:{id:slug,...post},url:'/blog/'+slug});
  }
  if(req.method==='DELETE') {
   const slug=slugify(req.body&&req.body.slug);
   if(!slug)return res.status(400).json({error:'A valid slug is required.'});
   await col.doc(slug).delete();return res.status(200).json({ok:true});
  }
  res.setHeader('Allow','GET, POST, PUT, DELETE');return res.status(405).end();
 } catch(e){sendError(res,e)}
};

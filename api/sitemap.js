const {getAdmin}=require('./_lib');
module.exports=async(req,res)=>{
 try{
  const snap=await getAdmin().firestore().collection('websitePosts').where('status','==','published').limit(1000).get();
  const host=String(req.headers['x-forwarded-host']||req.headers.host||'techilmia.vercel.app').split(',')[0].trim(), origin='https://'+host;
  const urls=snap.docs.map(d=>`<url><loc>${origin}/blog/${encodeURIComponent(d.id)}</loc><lastmod>${new Date(d.data().updatedAt||Date.now()).toISOString().slice(0,10)}</lastmod></url>`).join('');
  res.setHeader('Content-Type','application/xml; charset=utf-8');
  res.setHeader('Cache-Control','public, s-maxage=300, stale-while-revalidate=3600');
  return res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${origin}/</loc></url>${urls}</urlset>`);
 }catch(e){console.error(e);res.status(500).send('Sitemap unavailable')}
};

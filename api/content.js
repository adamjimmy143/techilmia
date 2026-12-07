const {getAdmin, requireAdmin, sendError} = require('./_lib');
module.exports = async (req,res) => {
  try {
    const db = getAdmin().firestore();
    // Serve the dynamic XML sitemap through this existing function to stay within
    // Vercel Hobby's 12-function deployment limit.
    if (req.query && req.query.sitemap === '1') {
      if (req.method !== 'GET') return res.status(405).end();
      const snap = await db.collection('websitePosts').where('status','==','published').limit(1000).get();
      const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'techilmia.vercel.app').split(',')[0].trim();
      const origin = 'https://' + host;
      const urls = snap.docs.map(d => {
        const updated = d.data().updatedAt || d.data().publishedAt || Date.now();
        const date = new Date(updated).toISOString().slice(0,10);
        return `<url><loc>${origin}/blog/${encodeURIComponent(d.id)}</loc><lastmod>${date}</lastmod></url>`;
      }).join('');
      res.setHeader('Content-Type','application/xml; charset=utf-8');
      res.setHeader('Cache-Control','public, s-maxage=300, stale-while-revalidate=3600');
      return res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${origin}/</loc></url>${urls}</urlset>`);
    }
    const ref = db.collection('websiteContent').doc('public');
    if (req.method === 'GET') {
      const snap = await ref.get();
      return res.status(200).json(snap.exists ? snap.data() : {text:{}});
    }
    await requireAdmin(req);
    if (req.method === 'POST' || req.method === 'DELETE') {
      const {selector,value} = req.body || {};
      if (typeof selector !== 'string' || !selector.trim() || selector.length > 250) return res.status(400).json({error:'Invalid selector.'});
      if (req.method === 'POST' && (typeof value !== 'string' || value.length > 5000)) return res.status(400).json({error:'Invalid text value.'});
      await db.runTransaction(async tx => {
        const snap = await tx.get(ref), text = snap.exists && snap.data().text ? {...snap.data().text} : {};
        if (req.method === 'POST') text[selector.trim()] = value;
        else delete text[selector.trim()];
        tx.set(ref,{text,updatedAt:new Date().toISOString()});
      });
      return res.status(200).json({ok:true});
    }
    res.setHeader('Allow','GET, POST, DELETE'); return res.status(405).end();
  } catch(e) { sendError(res,e); }
};

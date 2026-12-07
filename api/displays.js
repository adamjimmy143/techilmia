const {getAdmin, requireAdmin, sendError} = require('./_lib');
const clean = (v, max=500) => typeof v === 'string' ? v.trim().slice(0,max) : '';
const slugify = s => clean(s,180).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,100);
const validImage = value => {
  const url = clean(value,2000);
  if (!url) return '';
  try { const u = new URL(url); return u.protocol === 'https:' ? url : ''; } catch { return ''; }
};
module.exports = async (req,res) => {
  try {
    const col = getAdmin().firestore().collection('websiteDisplays');
    if (req.method === 'GET') {
      const adminView = req.query && req.query.admin === '1';
      if (adminView) {
        await requireAdmin(req);
        const snap = await col.orderBy('updatedAt','desc').limit(100).get();
        return res.status(200).json({items:snap.docs.map(d=>({id:d.id,...d.data()}))});
      }
      const snap = await col.where('status','==','published').limit(100).get();
      const items = snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(Number(a.sortOrder)||0)-(Number(b.sortOrder)||0));
      return res.status(200).json({items});
    }
    await requireAdmin(req);
    if (req.method === 'POST' || req.method === 'PUT') {
      const d = req.body || {};
      const title = clean(d.title,180), id = slugify(d.id || title);
      const imageUrl = validImage(d.imageUrl);
      if (!title || !id) return res.status(400).json({error:'Display title is required.'});
      if (!imageUrl) return res.status(400).json({error:'Please upload a valid HTTPS image first.'});
      const placement = ['home','before-footer'].includes(d.placement) ? d.placement : 'home';
      const layout = ['image-left','image-right','image-full'].includes(d.layout) ? d.layout : 'image-left';
      const ref = col.doc(id), existing = await ref.get();
      if (req.method === 'POST' && existing.exists) return res.status(409).json({error:'This display ID already exists. Change the title or edit the existing item.'});
      const now = new Date().toISOString();
      const item = {
        title, id, description:clean(d.description,1200), imageUrl,
        imageAlt:clean(d.imageAlt,250), seoTitle:clean(d.seoTitle || title,180),
        seoDescription:clean(d.seoDescription || d.description,320),
        placement, layout, sortOrder:Math.max(0,Math.min(9999,Number(d.sortOrder)||0)),
        status:d.status === 'published' ? 'published' : 'draft',
        createdAt:existing.exists ? (existing.data().createdAt || now) : now,
        updatedAt:now
      };
      await ref.set(item);
      return res.status(200).json({ok:true,item});
    }
    if (req.method === 'DELETE') {
      const id = slugify(req.body && req.body.id);
      if (!id) return res.status(400).json({error:'A valid display ID is required.'});
      await col.doc(id).delete();
      return res.status(200).json({ok:true});
    }
    res.setHeader('Allow','GET, POST, PUT, DELETE');
    return res.status(405).end();
  } catch(e) { sendError(res,e); }
};

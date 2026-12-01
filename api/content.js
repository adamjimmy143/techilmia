const {getAdmin, requireAdmin, sendError} = require('./_lib');
module.exports = async (req,res) => {
  try {
    const db = getAdmin().firestore(), ref = db.collection('websiteContent').doc('public');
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

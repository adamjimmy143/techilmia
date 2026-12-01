const {getAdmin, requireAdmin, sendError} = require('./_lib');
module.exports = async (req,res) => {
  try {
    const a = getAdmin(), db = a.firestore();
    if (req.method === 'POST') {
      const d=req.body||{};
      const name=String(d.name||'').trim(), organisation=String(d.organisation||'').trim(),
        email=String(d.email||'').trim(), interest=String(d.interest||'').trim(), message=String(d.message||'').trim();
      if(!name||!organisation||!email||name.length>100||organisation.length>150||email.length>150||message.length>2000)
        return res.status(400).json({error:'Please check the required fields and length.'});
      await db.collection('leads').add({name,organisation,email,interest,message,createdAt:a.firestore.FieldValue.serverTimestamp()});
      return res.status(201).json({ok:true});
    }
    if(req.method==='GET'){
      await requireAdmin(req);
      const snap=await db.collection('leads').orderBy('createdAt','desc').limit(100).get();
      return res.status(200).json({leads:snap.docs.map(x=>({id:x.id,...x.data(),createdAt:x.data().createdAt?.toDate?.().toISOString()||null}))});
    }
    res.setHeader('Allow','GET, POST');return res.status(405).end();
  }catch(e){sendError(res,e)}
};

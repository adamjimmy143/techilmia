const crypto = require('crypto');
const {requireAdmin, sendError} = require('./_lib');
module.exports = async (req,res) => {
  try {
    if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).end()}
    await requireAdmin(req);
    const cloudName=process.env.CLOUDINARY_CLOUD_NAME, apiKey=process.env.CLOUDINARY_API_KEY, apiSecret=process.env.CLOUDINARY_API_SECRET;
    if(!cloudName||!apiKey||!apiSecret) return res.status(503).json({error:'Cloudinary is not configured on Vercel yet.'});
    const timestamp=Math.floor(Date.now()/1000), folder='techilmia-website';
    const params=`folder=${folder}&timestamp=${timestamp}`;
    const signature=crypto.createHash('sha1').update(params+apiSecret).digest('hex');
    res.status(200).json({cloudName,apiKey,timestamp,folder,signature});
  }catch(e){sendError(res,e)}
};

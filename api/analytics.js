const {BetaAnalyticsDataClient} = require('@google-analytics/data');
const {requireAdmin, sendError} = require('./_lib');
module.exports=async(req,res)=>{
 try{
  if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).end()}
  const {admin}=await requireAdmin(req);
  const property=process.env.GA4_PROPERTY_ID;
  if(!property)return res.status(503).json({error:'GA4_PROPERTY_ID is not configured in Vercel.'});
  const credentials={client_email:process.env.FIREBASE_CLIENT_EMAIL,private_key:(process.env.FIREBASE_PRIVATE_KEY||'').replace(/\\n/g,'\n')};
  const client=new BetaAnalyticsDataClient({credentials});
  const [report]=await client.runReport({property:`properties/${property}`,dateRanges:[{startDate:'30daysAgo',endDate:'today'}],
    metrics:[{name:'totalUsers'},{name:'newUsers'},{name:'sessions'},{name:'screenPageViews'}]});
  const v=report.rows?.[0]?.metricValues||[];
  res.status(200).json({totalUsers:Number(v[0]?.value||0),newUsers:Number(v[1]?.value||0),sessions:Number(v[2]?.value||0),pageViews:Number(v[3]?.value||0)});
 }catch(e){sendError(res,e)}
};

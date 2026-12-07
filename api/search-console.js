const {requireAdmin,sendError}=require('./_lib');
module.exports=async(req,res)=>{try{
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).end()}
 await requireAdmin(req);
 const siteUrl=process.env.GSC_SITE_URL;
 const email=process.env.GSC_CLIENT_EMAIL||process.env.FIREBASE_CLIENT_EMAIL;
 const key=(process.env.GSC_PRIVATE_KEY||process.env.FIREBASE_PRIVATE_KEY||'').replace(/\\n/g,'\n');
 if(!siteUrl)return res.status(503).json({error:'GSC_SITE_URL is not configured in Vercel.'});
 if(!email||!key)return res.status(503).json({error:'Google Search Console service-account credentials are not configured.'});
 const {GoogleAuth}=require('google-auth-library');
 const auth=new GoogleAuth({credentials:{client_email:email,private_key:key},scopes:['https://www.googleapis.com/auth/webmasters.readonly']});
 const client=await auth.getClient();const token=await client.getAccessToken();
 const end=new Date();end.setDate(end.getDate()-2);const start=new Date(end);start.setDate(start.getDate()-27);
 const fmt=d=>d.toISOString().slice(0,10);
 const endpoint='https://searchconsole.googleapis.com/webmasters/v3/sites/'+encodeURIComponent(siteUrl)+'/searchAnalytics/query';const headers={Authorization:'Bearer '+token.token,'Content-Type':'application/json'};
 const [queryResponse,totalResponse]=await Promise.all([fetch(endpoint,{method:'POST',headers,body:JSON.stringify({startDate:fmt(start),endDate:fmt(end),dimensions:['query'],rowLimit:25})}),fetch(endpoint,{method:'POST',headers,body:JSON.stringify({startDate:fmt(start),endDate:fmt(end)})})]);const data=await queryResponse.json(),totalData=await totalResponse.json();if(!queryResponse.ok)throw Object.assign(new Error(data.error?.message||'Search Console request failed'),{status:queryResponse.status});if(!totalResponse.ok)throw Object.assign(new Error(totalData.error?.message||'Search Console totals request failed'),{status:totalResponse.status});
 const rows=data.rows||[],tot=totalData.rows?.[0]||{};
 return res.status(200).json({siteUrl,startDate:fmt(start),endDate:fmt(end),rows:rows.map(x=>({query:x.keys?.[0]||'',clicks:x.clicks||0,impressions:x.impressions||0,ctr:x.ctr||0,position:x.position||0})),clicks:tot.clicks||0,impressions:tot.impressions||0});
 }catch(e){sendError(res,e)}};

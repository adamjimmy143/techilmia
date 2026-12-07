const {BetaAnalyticsDataClient}=require('@google-analytics/data');
const {requireAdmin,sendError}=require('./_lib');
module.exports=async(req,res)=>{try{
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).end()}
 await requireAdmin(req);const property=process.env.GA4_PROPERTY_ID;
 if(!property)return res.status(503).json({error:'GA4_PROPERTY_ID is not configured in Vercel.'});
 const credentials={client_email:process.env.FIREBASE_CLIENT_EMAIL,private_key:(process.env.FIREBASE_PRIVATE_KEY||'').replace(/\\n/g,'\n')};
 const client=new BetaAnalyticsDataClient({credentials});const base={property:`properties/${property}`,dateRanges:[{startDate:'30daysAgo',endDate:'today'}]};
 const [summary,countries,cities,sources,devices,pages]=await Promise.all([
  client.runReport({...base,metrics:[{name:'totalUsers'},{name:'newUsers'},{name:'sessions'},{name:'screenPageViews'},{name:'engagementRate'},{name:'bounceRate'}]}),
  client.runReport({...base,dimensions:[{name:'country'}],metrics:[{name:'totalUsers'},{name:'sessions'}],orderBys:[{metric:{metricName:'totalUsers'},desc:true}],limit:20}),
  client.runReport({...base,dimensions:[{name:'city'}],metrics:[{name:'totalUsers'},{name:'sessions'}],orderBys:[{metric:{metricName:'totalUsers'},desc:true}],limit:20}),
  client.runReport({...base,dimensions:[{name:'sessionSourceMedium'}],metrics:[{name:'totalUsers'},{name:'sessions'}],orderBys:[{metric:{metricName:'sessions'},desc:true}],limit:15}),
  client.runReport({...base,dimensions:[{name:'deviceCategory'}],metrics:[{name:'totalUsers'},{name:'sessions'}],orderBys:[{metric:{metricName:'totalUsers'},desc:true}],limit:10}),
  client.runReport({...base,dimensions:[{name:'pagePath'}],metrics:[{name:'screenPageViews'},{name:'totalUsers'}],orderBys:[{metric:{metricName:'screenPageViews'},desc:true}],limit:15})
 ]);
 const vals=summary[0].rows?.[0]?.metricValues||[];const map=(report,keys,metrics)=>(report[0].rows||[]).map(row=>Object.fromEntries([...keys.map((k,i)=>[k,row.dimensionValues?.[i]?.value||'']),...metrics.map((k,i)=>[k,Number(row.metricValues?.[i]?.value||0)])]));
 res.status(200).json({totalUsers:Number(vals[0]?.value||0),newUsers:Number(vals[1]?.value||0),sessions:Number(vals[2]?.value||0),pageViews:Number(vals[3]?.value||0),engagementRate:Number(vals[4]?.value||0),bounceRate:Number(vals[5]?.value||0),countries:map(countries,['country'],['users','sessions']),cities:map(cities,['city'],['users','sessions']),sources:map(sources,['sourceMedium'],['users','sessions']),devices:map(devices,['device'],['users','sessions']),pages:map(pages,['pagePath'],['pageViews','users'])});
 }catch(e){sendError(res,e)}};

const {getAdmin, requireAdmin, sendError} = require('./_lib');
module.exports = async (req,res) => {
 try {
  const ref=getAdmin().firestore().collection('websiteContent').doc('settings');
  if(req.method==='GET'){const s=await ref.get();return res.status(200).json({settings:s.exists?s.data():{}})}
  await requireAdmin(req);
  if(req.method==='POST'){
   const d=req.body||{}, allowed=['homeNavLabel','seoTitle','seoDescription','contactEmail','whatsapp','youtubeUrl','youtubeUrduUrl','youtubeEnglishUrl','videoDemoKicker','videoDemoHeading','videoDemoDescription','videoDemoUrduButton','videoDemoEnglishButton','videoDemoPlaceholderHeading','videoDemoPlaceholderText','videoDemoContactButton','gaMeasurementId','searchConsoleVerification','canonicalUrl','facebookUrl','instagramUrl','youtubeChannelUrl','linkedInUrl','dashboardPurposeImageUrl','dashboardLaptopImageUrl','dashboardSideImageUrl'], out={};
   for(const k of allowed){if(d[k]!==undefined){if(typeof d[k]!=='string'||d[k].length>2000)return res.status(400).json({error:'Invalid '+k});out[k]=d[k].trim();}}
   if(d.homeNavVisible!==undefined){if(typeof d.homeNavVisible!=='boolean')return res.status(400).json({error:'Invalid homeNavVisible'});out.homeNavVisible=d.homeNavVisible;}
   for(const k of ['dashboardLaptopImageDeleted','dashboardSideImageDeleted','dashboardPurposeImageDeleted']){if(d[k]!==undefined){if(typeof d[k]!=='boolean')return res.status(400).json({error:'Invalid '+k});out[k]=d[k];}}
   const validColor=v=>typeof v==='string' && /^#[0-9a-f]{6}$/i.test(v);
   if(d.pricingPackages!==undefined){if(!Array.isArray(d.pricingPackages)||d.pricingPackages.length<1||d.pricingPackages.length>12)return res.status(400).json({error:'Add between 1 and 12 pricing packages.'});out.pricingPackages=d.pricingPackages.map(p=>{if(!p||typeof p!=='object'||typeof p.name!=='string'||!p.name.trim()||p.name.length>80||!Number.isFinite(Number(p.price))||Number(p.price)<0||Number(p.price)>999999999||!Array.isArray(p.features)||p.features.length>30)return null;return {name:p.name.trim(),range:typeof p.range==='string'?p.range.slice(0,140):'',price:Number(p.price),period:typeof p.period==='string'?p.period.slice(0,40):'/ month',description:typeof p.description==='string'?p.description.slice(0,300):'',buttonText:typeof p.buttonText==='string'?p.buttonText.slice(0,80):'Choose package',features:p.features.filter(x=>typeof x==='string').slice(0,30).map(x=>x.slice(0,180)),featured:!!p.featured};});if(out.pricingPackages.some(x=>!x))return res.status(400).json({error:'One or more package details are invalid.'});}
   for(const key of ['demoDesign','pricingDesign','contactDesign']){if(d[key]!==undefined){if(!d[key]||typeof d[key]!=='object'||Array.isArray(d[key]))return res.status(400).json({error:'Invalid '+key});const v=d[key], clean={};for(const [k,val] of Object.entries(v)){if(typeof val==='boolean'){clean[k]=val;continue;}if(k==='interestOptions'&&Array.isArray(val)){clean[k]=val.filter(x=>typeof x==='string').slice(0,20).map(x=>x.trim().slice(0,120)).filter(Boolean);continue;}if(typeof val!=='string')continue;if(['background','accent','formBackground','formBorder'].includes(k)){if(!validColor(val))return res.status(400).json({error:'Invalid colour in '+key});clean[k]=val;}else clean[k]=val.slice(0, key==='contactDesign'?700:1000);}out[key]=clean;}}
   if(out.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(out.contactEmail))return res.status(400).json({error:'Invalid contact email.'});
   if(out.whatsapp && !/^\d{8,16}$/.test(out.whatsapp))return res.status(400).json({error:'WhatsApp must contain 8–16 digits including country code.'});
   for(const k of ['youtubeUrl','youtubeUrduUrl','youtubeEnglishUrl']){if(out[k]&&!/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//i.test(out[k]))return res.status(400).json({error:'Use a valid YouTube URL for '+k+'.'});}
   const urlFields=['facebookUrl','instagramUrl','youtubeChannelUrl','linkedInUrl','dashboardPurposeImageUrl','dashboardLaptopImageUrl','dashboardSideImageUrl'];for(const k of urlFields){if(out[k]&&!/^https:\/\/[^\s]+$/i.test(out[k]))return res.status(400).json({error:k+' must be a valid HTTPS URL.'});}
   const socialHosts={facebookUrl:/^(www\.)?facebook\.com$/i,instagramUrl:/^(www\.)?instagram\.com$/i,youtubeChannelUrl:/^(www\.)?youtube\.com$/i,linkedInUrl:/^(www\.)?linkedin\.com$/i};for(const [k,host] of Object.entries(socialHosts)){if(out[k]){try{if(!host.test(new URL(out[k]).hostname))return res.status(400).json({error:'Use the official '+k+' domain.'});}catch(_){return res.status(400).json({error:'Invalid '+k});}}}
   if(out.gaMeasurementId && !/^G-[A-Z0-9]+$/i.test(out.gaMeasurementId))return res.status(400).json({error:'Enter a valid GA4 Measurement ID (G-XXXXXXXXXX).'});
   if(out.canonicalUrl && !/^https:\/\/[^\s]+$/i.test(out.canonicalUrl))return res.status(400).json({error:'Canonical URL must start with https://'});
   await ref.set(out,{merge:true});return res.status(200).json({ok:true});
  }
  res.setHeader('Allow','GET, POST');return res.status(405).end();
 }catch(e){sendError(res,e)}
};

const {getAdmin,requireAdmin,sendError}=require('./_lib');
const DOC='websiteContent/siteBuilder';
module.exports=async(req,res)=>{try{
 const ref=getAdmin().firestore().doc(DOC);
 if(req.method==='GET'){const snap=await ref.get();const d=snap.exists?snap.data():{};return res.status(200).json({changes:Array.isArray(d.changes)?d.changes:[],global:d.global&&typeof d.global==='object'?d.global:{},customCss:typeof d.customCss==='string'?d.customCss:''});}
 await requireAdmin(req);
 if(req.method==='POST'){
  const body=req.body||{}; if(!Array.isArray(body.changes)||body.changes.length>1000)return res.status(400).json({error:'Invalid editor changes.'});
  const changes=body.changes.map(x=>{if(!x||typeof x.selector!=='string'||!x.selector.trim()||x.selector.length>500)throw new Error('Invalid CSS selector.');const styles={};for(const k of ['color','backgroundColor','fontSize','fontFamily','fontWeight','textAlign','borderRadius','padding','margin','maxWidth','display']){const v=x.styles?.[k];if(typeof v==='string'&&v.length<120&&!/[<>]/.test(v))styles[k]=v;}
   const placeholder=typeof x.placeholder==='string'?x.placeholder.slice(0,500):'';const titleAttr=typeof x.titleAttr==='string'?x.titleAttr.slice(0,500):'';const imageUrl=typeof x.imageUrl==='string'&&/^https:\/\//i.test(x.imageUrl)?x.imageUrl.slice(0,2000):'';const altText=typeof x.altText==='string'?x.altText.slice(0,500):'';const href=typeof x.href==='string'&&/^(https?:|mailto:|tel:|#)/i.test(x.href)?x.href.slice(0,2000):'';return {selector:x.selector.trim(),text:typeof x.text==='string'?x.text.slice(0,12000):null,hidden:!!x.hidden,styles,imageUrl,altText,href,placeholder,titleAttr};});
  const global={};for(const k of ['fontFamily','primaryColor','accentColor','pageBackground','textColor','baseFontSize']){if(typeof body.global?.[k]==='string'&&body.global[k].length<100)global[k]=body.global[k];}
  const customCss=typeof body.customCss==='string'?body.customCss.slice(0,20000):'';
  await ref.set({changes,global,customCss,updatedAt:getAdmin().firestore.FieldValue.serverTimestamp()},{merge:true});return res.status(200).json({ok:true,count:changes.length});
 }
 res.setHeader('Allow','GET, POST');return res.status(405).end();
 }catch(e){sendError(res,e)}};

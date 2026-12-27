
const express=require('express'),session=require('express-session'),helmet=require('helmet'),multer=require('multer'),fs=require('fs'),path=require('path'),crypto=require('crypto'),Parser=require('app-info-parser');
const app=express(),PORT=process.env.PORT||3000,DATA=process.env.DATA_DIR||path.join(__dirname,'data'),UP=path.join(DATA,'uploads'),IC=path.join(DATA,'icons');
for(const d of [UP,IC])fs.mkdirSync(d,{recursive:true});
const files={apps:path.join(DATA,'apps.json'),requests:path.join(DATA,'requests.json'),links:path.join(DATA,'links.json')};
for(const f of Object.values(files))if(!fs.existsSync(f))fs.writeFileSync(f,'[]');
const read=k=>{try{return JSON.parse(fs.readFileSync(files[k],'utf8'))}catch{return []}},write=(k,v)=>fs.writeFileSync(files[k],JSON.stringify(v,null,2));
const admin=(q,s,n)=>q.session.admin?n():s.status(401).json({error:'Admin login required'});
const safe=s=>path.basename(String(s||'file')).replace(/[^a-zA-Z0-9._-]/g,'_');
app.use(helmet({contentSecurityPolicy:false}));app.use(express.json());app.use(express.urlencoded({extended:true}));
app.use(session({secret:process.env.SESSION_SECRET||'change-this-session-secret',resave:false,saveUninitialized:false,cookie:{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',maxAge:28800000}}));
app.use('/uploads',express.static(UP));app.use('/icons',express.static(IC));
const upload=multer({storage:multer.diskStorage({destination:(_,f,cb)=>cb(null,UP),filename:(_,f,cb)=>cb(null,Date.now()+'-'+crypto.randomBytes(5).toString('hex')+'-'+safe(f.originalname))}),limits:{fileSize:500*1024*1024},fileFilter:(_,f,cb)=>path.extname(f.originalname).toLowerCase()==='.apk'?cb(null,true):cb(Error('Only APK files accepted'))});
const pub=a=>{let {file,...v}=a;return v},WA='923150596250';
app.get('/api/apps',(_,s)=>s.json(read('apps').map(pub)));
app.get('/api/links',(_,s)=>s.json(read('links')));
app.post('/api/login',(q,s)=>{if(q.body.username===(process.env.ADMIN_USER||'admin')&&q.body.password===(process.env.ADMIN_PASSWORD||'change-this-password')){q.session.admin=true;return s.json({ok:true})}s.status(401).json({error:'Incorrect login'})});
app.get('/api/admin/session',(q,s)=>s.json({admin:!!q.session.admin}));
app.post('/api/logout',admin,(q,s)=>q.session.destroy(()=>s.json({ok:true})));
app.post('/api/apps',admin,upload.single('apk'),async(q,s)=>{if(!q.file)return s.status(400).json({error:'Select APK'});let meta={},appMeta={};try{meta=await new Parser(q.file.path).parse();appMeta=meta.application||meta}catch(e){console.log('APK metadata extraction unavailable:',e.message)}
const pick=(o,keys)=>{for(const k of keys)if(typeof o?.[k]==='string'&&o[k])return o[k]};
let name=q.body.name||pick(appMeta,['label','name','appName'])||path.basename(q.file.originalname,'.apk').replace(/[_-]/g,' '),version=q.body.version||pick(meta,['versionName','version_name'])||pick(appMeta,['versionName']);
let iconUrl='';try{let icon=meta.icon||appMeta.icon;if(icon){let b=String(icon).replace(/^data:image\\/[^;]+;base64,/,'');if(/^[A-Za-z0-9+/=\\r\\n]+$/.test(b)){let fn=crypto.randomUUID()+'.png';fs.writeFileSync(path.join(IC,fn),Buffer.from(b,'base64'));iconUrl='/icons/'+fn}}}catch{}
let a={id:crypto.randomUUID(),name:String(name).slice(0,90),version:version||'',category:q.body.category||'Apps',description:q.body.description||'',price:Math.max(0,Number(q.body.price)||0),iconUrl,icon:'📦',file:q.file.filename,fileName:q.file.originalname,size:q.file.size,downloads:0,createdAt:new Date().toISOString()};
let apps=read('apps');apps.unshift(a);write('apps',apps);s.status(201).json(pub(a))});
app.delete('/api/apps/:id',admin,(q,s)=>{let a=read('apps'),x=a.find(v=>v.id===q.params.id);if(!x)return s.status(404).json({error:'Not found'});for(let p of [path.join(UP,safe(x.file)),...(x.iconUrl?[path.join(IC,safe(path.basename(x.iconUrl)))]:[])])if(fs.existsSync(p))fs.unlinkSync(p);write('apps',a.filter(v=>v.id!==x.id));s.json({ok:true})});
app.post('/api/requests',(q,s)=>{let a=read('apps').find(v=>v.id===q.body.appId);if(!a)return s.status(404).json({error:'App not found'});let r={id:crypto.randomBytes(5).toString('hex').toUpperCase(),token:crypto.randomBytes(24).toString('hex'),appId:a.id,appName:a.name,price:a.price,status:'pending',createdAt:new Date().toISOString()};let rs=read('requests');rs.unshift(r);write('requests',rs);let msg=`Assalam-o-Alaikum, purchase request ${r.id} for ${a.name}, price PKR ${a.price}. Please guide me for payment verification.`;s.json({requestId:r.id,token:r.token,whatsapp:`https://wa.me/${WA}?text=${encodeURIComponent(msg)}`,price:a.price})});
app.get('/api/requests/:token',(q,s)=>{let r=read('requests').find(v=>v.token===q.params.token);if(!r)return s.status(404).json({error:'Not found'});s.json({status:r.status,id:r.id})});
app.get('/api/admin/requests',admin,(q,s)=>s.json(read('requests').map(({token,...r})=>r)));
app.post('/api/admin/requests/:id/:action',admin,(q,s)=>{let rs=read('requests'),r=rs.find(v=>v.id===q.params.id);if(!r)return s.status(404).json({error:'Not found'});if(!['approve','reject'].includes(q.params.action))return s.status(400).json({error:'Bad action'});r.status=q.params.action==='approve'?'approved':'rejected';write('requests',rs);s.json({ok:true})});
app.get('/download/:id',(q,s)=>{let r=read('requests').find(v=>v.token===q.query.token&&v.appId===q.params.id&&v.status==='approved');if(!r)return s.status(403).send('Admin approval required');let apps=read('apps'),a=apps.find(v=>v.id===q.params.id);if(!a)return s.status(404).send('Not found');let p=path.join(UP,safe(a.file));if(!fs.existsSync(p))return s.status(404).send('APK missing');a.downloads++;write('apps',apps);s.download(p,safe(a.fileName))});
app.post('/api/links',admin,(q,s)=>{try{let u=new URL(q.body.url);if(!['http:','https:'].includes(u.protocol))throw 0;let x={id:crypto.randomUUID(),url:u.href,host:u.hostname,name:(q.body.name||u.hostname.replace(/^www\\./,'')).slice(0,90),category:q.body.category||'Hosting',description:q.body.description||''};let a=read('links');a.unshift(x);write('links',a);s.status(201).json(x)}catch{s.status(400).json({error:'Enter a valid http/https URL'})}});
app.delete('/api/links/:id',admin,(q,s)=>{write('links',read('links').filter(x=>x.id!==q.params.id));s.json({ok:true})});
app.use(express.static(path.join(__dirname,'public')));app.get('*',(_,s)=>s.sendFile(path.join(__dirname,'public/index.html')));
app.use((e,q,s,n)=>s.status(400).json({error:e.message||'Request failed'}));
app.listen(PORT,()=>console.log('MK KING MODDED Store on '+PORT));

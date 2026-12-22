import {firebaseConfig, formsEnabled, defaults} from './cb2r-v21-config.js?v=5';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const fmt=n=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(n);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
function url(value,host){if(!value)return '';try{const u=new URL(value);return u.protocol==='https:'&&(!host||u.hostname===host||u.hostname===`www.${host}`)&&!u.username&&!u.password?u.href:''}catch{return ''}}
function status(n,t,kind=''){if(n){n.textContent=t;n.className=`status ${kind}`}}
function setSettings(data){const s={...defaults,...data},n=Number(s.raised)||0;$$('[data-raised]').forEach(x=>x.textContent=fmt(n));$$('[data-progress]').forEach(x=>{x.value=Math.min(10000,n);x.setAttribute('aria-label','Progression de la collecte')});$$('[data-percent]').forEach(x=>x.textContent=`${Math.round(n/100)} % financés`);$$('[data-updated]').forEach(x=>x.textContent=s.updated?`Mis à jour : ${s.updated}`:'Montant initial à actualiser');const link=url(s.donationUrl,'helloasso.com');$$('[data-donation]').forEach(x=>{x.href=link||'#contact';x.textContent=link?'Contribuer sur HelloAsso ↗':'Nous contacter →';if(link){x.target='_blank';x.rel='noopener noreferrer'}});$$('[data-donation-status]').forEach(x=>x.textContent=link?'Choisissez votre montant sur notre page de collecte sécurisée HelloAsso.':'La collecte en ligne n’est pas encore activée. Contactez-nous pour connaître les modalités.');for(const name of ['instagram','tiktok']){$$(`[data-social=${name}]`).forEach(x=>{const link=url(s[name],`${name}.com`);x.hidden=!link;if(link){x.href=link;x.target='_blank';x.rel='noopener noreferrer'}})}}
setSettings(defaults);
const configured=Boolean(firebaseConfig.apiKey&&firebaseConfig.projectId&&firebaseConfig.appId);
let db,fs,auth,au;const admin=Boolean($('#admin-status'));
let activeUser=null,unsubs=[];
const forms=$$('[data-form]');
for(const f of forms){const mail=f.querySelector('.mailfallback');const draft=()=>{const fd=new FormData(f),topic=String(fd.get('topic')||'Question'),subject=`${f.dataset.form==='sponsor'?'Partenariat':'Contact'} 4L Trophy — ${topic}`;const body=`Bonjour Nathan et Clément,\n\n${String(fd.get('message')||'')}\n\nNom : ${String(fd.get('name')||'')}\nE-mail : ${String(fd.get('email')||'')}\n`;mail.href=`mailto:cestbeau2rever@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;mail.textContent='Préparer un e-mail avec mon message'};f.addEventListener('input',draft);f.addEventListener('change',draft);draft();f.addEventListener('submit',async e=>{e.preventDefault();const st=f.querySelector('.status');const fd=new FormData(f);if(fd.get('website')){status(st,'Envoi refusé.','error');return}if(!db||!formsEnabled){draft();status(st,'L’envoi en ligne n’est pas activé. Utilisez le lien e-mail ci-dessous.','error');return}const button=f.querySelector('button[type=submit]');button.disabled=true;try{await fs.addDoc(fs.collection(db,'messages'),{kind:f.dataset.form,name:String(fd.get('name')).trim(),email:String(fd.get('email')).trim(),topic:String(fd.get('topic')).trim(),message:String(fd.get('message')).trim(),consent:true,createdAt:fs.serverTimestamp()});f.reset();draft();status(st,'Votre demande a bien été enregistrée. Merci !','success')}catch(err){console.error(err);status(st,'Envoi impossible. Votre texte est conservé ; réessayez ou écrivez-nous par e-mail.','error')}finally{button.disabled=false}})}
function renderPosts(rows){$$('[data-posts]').forEach(box=>{box.replaceChildren();if(!rows.length){box.append(el('p','Le journal se prépare. Les prochaines nouvelles seront publiées ici.'));return}for(const d of rows.slice(0,box.dataset.posts==='all'?undefined:Number(box.dataset.posts))){const a=el('article');const pic=url(d.image);if(pic){const im=el('img');im.src=pic;im.alt='Illustration de l’actualité';im.loading='lazy';im.addEventListener('error',()=>im.remove());a.append(im)}a.append(el('p',d.date,'eyebrow'),el('h3',d.title),el('p',d.body,'postbody'));box.append(a)}})}
function renderPartners(rows){$$('[data-partners]').forEach(box=>{box.replaceChildren();if(!rows.length){box.append(el('p','Aucun partenaire publié pour le moment.'));return}const list=el('div',null,'partner-list');for(const d of rows){const a=el(url(d.url)?'a':'span');if(a.tagName==='A'){a.href=url(d.url);a.target='_blank';a.rel='noopener noreferrer'}if(url(d.logo)){const im=el('img');im.src=url(d.logo);im.alt='';im.loading='lazy';im.addEventListener('error',()=>im.remove());a.append(im)}a.append(el('b',d.name));list.append(a)}box.append(list)})}
function renderZones(rows){const map=new Map(rows.map(d=>[d.id,d.status]));$$('[data-zone-state]').forEach(s=>{const v=map.get(s.dataset.zoneState);s.textContent=({available:'Disponible',pending:'En discussion',reserved:'Réservée'})[v]||'À confirmer';const b=s.closest('button');b.dataset.reserved=String(v==='reserved');b.disabled=v==='reserved'});const select=$('#zone');if(select){for(const o of select.options)o.disabled=map.get(o.value)==='reserved';if(select.selectedOptions[0]?.disabled)select.value=''}}
function publicListen(){const listen=(ref,fn)=>fs.onSnapshot(ref,fn,e=>console.warn('Lecture publique indisponible',e));listen(fs.doc(db,'public','settings'),s=>setSettings(s.exists()?s.data():{}));if($('[data-posts]'))listen(fs.query(fs.collection(db,'posts'),fs.orderBy('date','desc'),fs.limit(100)),s=>renderPosts(s.docs.map(d=>d.data())));if($('[data-partners]'))listen(fs.collection(db,'partners'),s=>renderPartners(s.docs.map(d=>d.data())));if($('#zonegrid'))listen(fs.collection(db,'zones'),s=>renderZones(s.docs.map(d=>({id:d.id,...d.data()}))))}
const textfields=(f,names)=>Object.fromEntries(names.map(k=>[k,String(f.elements[k].value).trim()]));
function fill(f,d){for(const [k,v] of Object.entries(d)){if(f.elements[k])f.elements[k].value=v??''}f.scrollIntoView({block:'center'});f.querySelector('input:not([type=hidden])')?.focus({preventScroll:true})}
function bindAdmin(){const st=$('#admin-status'), login=$('#login'),panel=$('#admin-panel');login.innerHTML = '<button type="submit" class="button">Se connecter avec Google</button>'; login.addEventListener('submit',async e=>{e.preventDefault();const b=login.querySelector('button');b.disabled=true;try{await au.signInWithPopup(auth, new au.GoogleAuthProvider());login.reset()}catch{status(st,'Identifiants incorrects ou connexion indisponible.','error')}finally{b.disabled=false}});$('#logout').addEventListener('click',()=>au.signOut(auth));au.onAuthStateChanged(auth,async user=>{activeUser=null;unsubs.forEach(u=>u());unsubs=[];panel.hidden=true;for(const id of ['admin-posts','admin-partners','admin-inbox'])$('#'+id).replaceChildren();if(!user){login.hidden=false;status(st,'Connectez-vous avec un compte habilité.');return}login.hidden=true;try{const ok=await fs.getDoc(fs.doc(db,'admins',user.uid));if(!ok.exists())throw Error('not admin');if(auth.currentUser?.uid!==user.uid)return;activeUser=user;panel.hidden=false;status(st,`Connecté : ${user.email}`,'success');startAdminListeners()}catch{await au.signOut(auth);status(st,'Ce compte n’est pas habilité ou le service est indisponible.','error')}});
function save(id,handler){const f=$('#'+id);f.addEventListener('submit',async e=>{e.preventDefault();if(!activeUser)return;const b=f.querySelector('button[type=submit],button:not([type])');b.disabled=true;try{await handler(f);status(st,'Modification enregistrée.','success')}catch(err){console.error(err);status(st,err.message||'Enregistrement impossible.','error')}finally{b.disabled=false}})}
save('settings-form',async f=>{const d=textfields(f,['donationUrl','instagram','tiktok']);for(const [key,host] of [['donationUrl','helloasso.com'],['instagram','instagram.com'],['tiktok','tiktok.com']])if(d[key]&&!url(d[key],host))throw Error(`Lien invalide : ${key}`);await fs.setDoc(fs.doc(db,'public','settings'),{...d,raised:Number(f.elements.raised.value),updated:new Date().toLocaleDateString('fr-FR')})});
save('post-form',async f=>{const d=textfields(f,['title','date','body','image']);if(d.image&&!url(d.image))throw Error('URL HTTPS nécessaire.');const id=f.elements.id.value;if(id)await fs.setDoc(fs.doc(db,'posts',id),d);else await fs.addDoc(fs.collection(db,'posts'),d);f.reset()});
save('partner-form',async f=>{const d=textfields(f,['name','url','logo','zone']);for(const k of ['url','logo'])if(d[k]&&!url(d[k]))throw Error('URL HTTPS nécessaire.');const id=f.elements.id.value;if(id)await fs.setDoc(fs.doc(db,'partners',id),d);else await fs.addDoc(fs.collection(db,'partners'),d);f.reset()});
save('zone-form',f=>fs.setDoc(fs.doc(db,'zones',f.elements.id.value),{status:f.elements.status.value}));
function startAdminListeners(){const listen=(ref,fn)=>unsubs.push(fs.onSnapshot(ref,fn,()=>status(st,'Lecture impossible. Vérifiez les règles Firebase.','error')));listen(fs.doc(db,'public','settings'),s=>{const d={...defaults,...s.data()};for(const k of ['raised','donationUrl','instagram','tiktok'])$('#settings-form').elements[k].value=d[k]});
function cards(collection,boxId,titleKey,formId){listen(fs.collection(db,collection),s=>{const box=$('#'+boxId);box.replaceChildren();if(s.empty)box.append(el('p','Aucun élément.'));for(const doc of s.docs){const d=doc.data(),a=el('article');a.append(el('h3',d[titleKey]||d.name));if(collection==='messages'){a.append(el('p',`${d.kind} · ${d.topic} · ${d.email}`,'fine'),el('p',d.createdAt?.toDate?.().toLocaleString('fr-FR')||'','fine'),el('p',d.message,'admin-message'));const reply=el('a','Répondre par e-mail','textlink');reply.href=`mailto:${encodeURIComponent(d.email)}?subject=${encodeURIComponent('Re: '+d.topic)}`;a.append(reply)}else a.append(el('p',d.date||d.zone||'', 'fine'),el('p',d.body||d.url||'','admin-message'));const actions=el('div',null,'admin-action');if(formId){const edit=el('button','Modifier','button outline');edit.addEventListener('click',()=>fill($('#'+formId),{...d,id:doc.id}));actions.append(edit)}const del=el('button','Supprimer','button outline delete');del.addEventListener('click',async()=>{if(!activeUser||!confirm('Supprimer définitivement cet élément ?'))return;try{await fs.deleteDoc(doc.ref);status(st,'Élément supprimé.','success')}catch{status(st,'Suppression impossible.','error')}});actions.append(del);a.append(actions);box.append(a)}})}cards('posts','admin-posts','title','post-form');cards('partners','admin-partners','name','partner-form');cards('messages','admin-inbox','name',null)} }

async function boot() {
    if (!configured) {
        if (admin) {
            status(
                $('#admin-status'),
                'Firebase non configuré.',
                'error'
            );
        }
        return;
    }

    try {
        const base = 'https://www.gstatic.com/firebasejs/11.10.0/';

        const core = await import(base + 'firebase-app.js');
        const app = core.initializeApp(firebaseConfig);

        // Protection Firebase App Check
        const ac = await import(base + 'firebase-app-check.js');

        const appCheck = ac.initializeAppCheck(app, {
            provider: new ac.ReCaptchaEnterpriseProvider(
                '6LePDE4uAAAAAHD9KP_AzVnS44r9iAzea97mZKj9'
            ),
            isTokenAutoRefreshEnabled: true
        });

        ac.getToken(appCheck, false)
            .then(() => console.log('App Check : protection active'))
            .catch(err => console.error('Erreur App Check :', err));

        // Base de données Firestore
        fs = await import(base + 'firebase-firestore.js');
        db = fs.getFirestore(app);

        publicListen();

        // Connexion administrateur Google
        if (admin) {
            au = await import(base + 'firebase-auth.js');
            auth = au.getAuth(app);
            bindAdmin();
        }

    } catch (err) {
        console.error(err);

        if (admin) {
            status(
                $('#admin-status'),
                'Firebase indisponible. Vérifiez la configuration.',
                'error'
            );
        }
    }
}

boot();

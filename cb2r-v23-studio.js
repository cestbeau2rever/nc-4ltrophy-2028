// Studio CB2R V2.3 — indépendante de Firebase : les états viennent du plan déjà synchronisé.
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const host=$('#viewer'), load=$('#load3d'), msg=$('#model-status'), zoneSelect=$('#studio-zone');
const status=t=>msg.textContent=t;
const money=n=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(n);
let T,DecalGeometry,renderer,scene,camera,controls,model,pivot,scale,center,box,observer,ready=false;
let logos=[],active=null,nextId=1,selected='1',anchors=new Map(),paintMeshes=[],surfaces=[],bodySurfaces=[];
// Axes du GLB original : avant +Z, haut +Y ; gauche +X, droite -X.
// Repères indicatifs dérivés du plan de marquage fourni, à confirmer sur la vraie 4L.
const Z={};
function zone(id,origin,dir,width,height,view,kind='body'){Z[String(id)]={origin,dir,width,height,view,kind};}
zone(1,[0,2,.77],[0,-1,0],.37,.39,'haut');
zone(2,[.255,2,.77],[0,-1,0],.15,.36,'haut');
zone(3,[-.255,2,.77],[0,-1,0],.15,.36,'haut');
zone(4,[0,1.355,2],[0,0,-1],.49,.045,'avant','glass');
zone(25,[0,1.365,-2],[0,0,1],.42,.045,'arriere');
zone(26,[0,1.255,-2],[0,0,1],.42,.16,'arriere','glass');
zone(27,[0,1.105,-2],[0,0,1],.44,.075,'arriere');
zone(28,[.22,.93,-2],[0,0,1],.105,.12,'arriere');
zone(29,[0,2,-.22],[0,-1,0],.40,.68,'haut');
function side(id,s,y,z,w,h,kind='body'){zone(id,[s*2,y,z],[-s,0,0],w,h,s>0?'gauche':'droite',kind);}
side(5,-1,1.31,-.30,.28,.09,'glass');side(6,-1,1.25,-.65,.16,.15,'glass');side(7,-1,1.075,-.69,.24,.055);side(8,-1,.86,-.89,.12,.12);side(9,-1,1.18,-.30,.28,.09,'glass');side(10,-1,1.03,-.31,.27,.07);side(11,-1,.88,-.31,.26,.12);side(12,-1,1.005,.77,.32,.065);side(13,-1,.90,.48,.12,.09);side(14,-1,1.415,-.22,.64,.035);
side(15,1,1.415,-.22,.64,.035);side(16,1,1.31,-.30,.28,.09,'glass');side(17,1,1.18,-.30,.28,.09,'glass');side(18,1,1.03,-.31,.27,.07);side(19,1,.88,-.31,.26,.12);side(20,1,1.25,-.65,.16,.15,'glass');side(21,1,1.075,-.69,.24,.055);side(22,1,.86,-.89,.12,.12);side(23,1,.90,.48,.12,.09);side(24,1,1.005,.77,.32,.065);
const grid=()=>$$('#zonegrid [data-zone]');
const card=id=>grid().find(b=>b.dataset.zone===id);
const zoneState=id=>card(id)?.querySelector('[data-zone-state]')?.textContent?.trim()||'À confirmer';
const reserved=id=>card(id)?.dataset.reserved==='true'||card(id)?.disabled===true;
const zoneName=id=>card(id)?.querySelector('b')?.textContent||'Emplacement';
const price=id=>Number(card(id)?.dataset.price)||0;
function updateZones(){
 for(const o of zoneSelect.options){const id=o.value;o.textContent=`${id} — ${zoneName(id)} · ${zoneState(id)}`;o.disabled=reserved(id);}
 if(reserved(selected)){const first=[...zoneSelect.options].find(o=>!o.disabled);if(first){selected=first.value;zoneSelect.value=selected;}else selected='';}
 const amount=price(selected);$('#studio-zone-name').textContent=selected?`Zone ${selected} · ${zoneName(selected)}`:'Aucun emplacement disponible';
 $('#studio-zone-price').textContent=selected?(amount?money(amount):'200–700 €'):'—';
 $('#studio-zone-state').textContent=selected?zoneState(selected):'À confirmer';
 $('#studio-request').disabled=!selected||reserved(selected);
 $('#studio-place').disabled=!ready||!active||!selected||reserved(selected)||!anchors.has(selected);
 $('#logo-file').disabled=!ready||!selected||reserved(selected)||logos.length>=12;
 updateMarkers();
}
for(const b of grid()){const o=document.createElement('option');o.value=b.dataset.zone;zoneSelect.append(o);}
zoneSelect.value=selected;
new MutationObserver(updateZones).observe($('#zonegrid'),{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['disabled','data-reserved']});
function selectZone(id,move=true){if(!Z[id]||reserved(id)){status('Cet emplacement est réservé ou indisponible.');return;}selected=id;zoneSelect.value=id;updateZones();if(move&&ready) setView(Z[id].view);}
zoneSelect.addEventListener('change',()=>selectZone(zoneSelect.value));
function world(raw){return new T.Vector3(...raw).sub(center).multiplyScalar(scale);}
function raw(p){return p.clone().divideScalar(scale).add(center);}
function materialNames(m){return (Array.isArray(m.material)?m.material:[m.material]).map(a=>a?.name||'');}
function outward(hit,dir){let n=hit.face.normal.clone().applyMatrix3(new T.Matrix3().getNormalMatrix(hit.object.matrixWorld)).normalize();if(n.dot(dir)>0)n.negate();return n;}
function findAnchors(){
 for(const [id,z] of Object.entries(Z)){
  const dir=new T.Vector3(...z.dir),ray=new T.Raycaster(world(z.origin),dir);
  const targets=z.kind==='glass'?surfaces.filter(m=>materialNames(m).includes('verreAA')):bodySurfaces;
  const h=ray.intersectObjects(targets,false).find(h=>h.face);
  if(h)anchors.set(id,{mesh:h.object,point:h.point.clone(),normal:outward(h,dir),zone:id,maxW:z.width*scale,maxH:z.height*scale});
 }
}
const viewVectors={perspective:[1,.62,1.3],gauche:[1,.08,0],droite:[-1,.08,0],avant:[0,.12,1],arriere:[0,.12,-1],haut:[0,1,.001]};
function setView(name){if(!ready)return;const d=new T.Vector3(...(viewVectors[name]||viewVectors.perspective)).normalize();camera.position.copy(controls.target).addScaledVector(d,Math.max(7.4,4.9/camera.aspect));controls.target.set(0,.04,0);camera.position.copy(controls.target).addScaledVector(d,Math.max(7.4,4.9/camera.aspect));controls.update();redraw();}
function redraw(){if(!renderer||!ready)return;renderer.render(scene,camera);updateMarkers();}
const markerLayer=$('#studio-markers');let markerNodes=new Map();
function updateMarkers(){if(!ready||!markerLayer)return;const show=$('#studio-show-zones').checked;markerLayer.hidden=!show;if(!show)return;const rect=renderer.domElement.getBoundingClientRect();for(const [id,a] of anchors){let b=markerNodes.get(id);if(!b){b=document.createElement('button');b.type='button';b.className='studio-marker';b.textContent=id;b.addEventListener('click',()=>selectZone(id,false));markerLayer.append(b);markerNodes.set(id,b);}
 const v=camera.position.clone().sub(a.point).normalize(),p=a.point.clone().project(camera);const visible=v.dot(a.normal)>.32&&Math.abs(p.x)<.98&&Math.abs(p.y)<.98&&p.z>=-1&&p.z<=1;
 b.hidden=!visible;b.disabled=reserved(id);b.classList.toggle('chosen',id===selected);b.classList.toggle('reserved',reserved(id));b.setAttribute('aria-label',`Zone ${id}, ${zoneName(id)}, ${zoneState(id)}`);b.title=`Zone ${id} — ${zoneName(id)} — ${zoneState(id)}`;b.style.left=`${(p.x+1)*rect.width/2}px`;b.style.top=`${(1-p.y)*rect.height/2}px`;
 }}
function destroyDecal(l){if(l.decal){scene.remove(l.decal);l.decal.geometry.dispose();l.decal.material.dispose();l.decal=null;}}
function makeDecal(l){destroyDecal(l);if(!l.mark)return;const a=l.mark,normal=a.normal.clone();let up=new T.Vector3(0,1,0);if(Math.abs(up.dot(normal))>.85)up.set(0,0,-1);up.addScaledVector(normal,-up.dot(normal)).normalize();const right=new T.Vector3().crossVectors(up,normal).normalize();up.crossVectors(normal,right).normalize();const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,normal));q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),l.rotation*Math.PI/180));const rot=new T.Euler().setFromQuaternion(q);
 const factor=l.size/100,ratio=l.aspect,theta=l.rotation*Math.PI/180,c=Math.abs(Math.cos(theta)),s=Math.abs(Math.sin(theta));const width=Math.min(a.maxW/(c+s/ratio||1),a.maxH/(s+c/ratio||1))*factor;
 const size=new T.Vector3(width,width/ratio,Math.min(.18,Math.max(.035,width*.5)));
 const geo=new DecalGeometry(a.mesh,a.point,rot,size);if(!geo.attributes.position.count){geo.dispose();status('Surface trop petite : choisissez un autre emplacement.');return;}
 const mat=new T.MeshPhongMaterial({map:l.texture,transparent:true,alphaTest:.02,depthTest:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5,side:T.DoubleSide,shininess:12});
 l.decal=new T.Mesh(geo,mat);l.decal.renderOrder=20+l.id;scene.add(l.decal);redraw();}
function syncLogos(){const list=$('#studio-logos');list.replaceChildren();for(const l of logos){const o=document.createElement('option');o.value=l.id;o.textContent=`${l.name} · ${l.mark?.zone?'Zone '+l.mark.zone:l.mark?'Libre':'Non placé'}`;list.append(o);}if(active){list.value=active.id;$('#logo-size').value=active.size;$('#logo-rotation').value=active.rotation;$('#rotation-value').value=`${active.rotation}°`;$('#size-value').value=`${active.size} %`;}
 for(const id of ['logo-size','logo-rotation','logo-clear','logo-duplicate'])$('#'+id).disabled=!ready||!active||(id==='logo-duplicate'&&logos.length>=12);list.disabled=!logos.length;updateZones();}
function placeZone(){if(!active||!selected||reserved(selected))return;const a=anchors.get(selected);if(!a){status('Aucun repère 3D fiable ici. Utilisez le plan et demandez une validation.');return;}active.mark={...a};makeDecal(active);syncLogos();setView(Z[selected].view);status(`Logo placé sur la zone ${selected}. Ajustez sa taille ou sa rotation.`);}
async function start(){if(ready)return;load.disabled=true;status('Chargement du studio et de la Renault 4L…');try{
 T=await import('three');const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');const {OrbitControls}=await import('three/addons/controls/OrbitControls.js');({DecalGeometry}=await import('three/addons/geometries/DecalGeometry.js'));
 renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:false});renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;renderer.setClearColor(0xece3d0);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 scene=new T.Scene();scene.add(new T.HemisphereLight(0xfff8ec,0x69746b,2.4));const key=new T.DirectionalLight(0xffffff,3.3);key.position.set(5,8,6);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.1,far:25});key.shadow.normalBias=.025;scene.add(key);const fill=new T.DirectionalLight(0xfff2d6,1.25);fill.position.set(-5,4,-6);scene.add(fill);const rim=new T.DirectionalLight(0xffffff,1);rim.position.set(0,6,-5);scene.add(rim);
 camera=new T.PerspectiveCamera(39,1,.05,100);controls=new OrbitControls(camera,renderer.domElement);controls.minDistance=2.2;controls.maxDistance=20;controls.maxPolarAngle=Math.PI*.89;controls.enableDamping=false;controls.enablePan=false;controls.addEventListener('change',redraw);
 const gltf=await new GLTFLoader().loadAsync('cb2r-renault-4-sponsors.glb',e=>{if(e.total)status(`Chargement de la 4L… ${Math.round(e.loaded/e.total*100)} %`);});model=gltf.scene;box=new T.Box3().setFromObject(model);center=box.getCenter(new T.Vector3());const dims=box.getSize(new T.Vector3());scale=4.5/Math.max(dims.x,dims.y,dims.z);pivot=new T.Group();pivot.add(model);model.position.sub(center);pivot.scale.setScalar(scale);scene.add(pivot);scene.updateMatrixWorld(true);box=new T.Box3().setFromObject(pivot);
 model.traverse(m=>{if(!m.isMesh)return;m.castShadow=true;m.receiveShadow=true;const names=materialNames(m);if(names.includes('CB2R_CARROSSERIE_IVOIRE')){paintMeshes.push(m);bodySurfaces.push(m);surfaces.push(m);}else if(names.includes('verreAA'))surfaces.push(m);});
 findAnchors();const floor=new T.Mesh(new T.PlaneGeometry(200,200),new T.ShadowMaterial({opacity:.25}));floor.rotation.x=-Math.PI/2;floor.position.y=box.min.y-.015;floor.receiveShadow=true;scene.add(floor);
 $('#studio-poster').hidden=true;load.hidden=true;host.classList.add('active');host.prepend(renderer.domElement);renderer.domElement.setAttribute('aria-label','Renault 4L 3D, faites glisser pour tourner et zoomez');renderer.domElement.setAttribute('role','img');ready=true;
 const resize=()=>{const r=renderer.domElement.getBoundingClientRect();if(!r.width||!r.height)return;renderer.setSize(Math.round(r.width),Math.round(r.height),false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();redraw();};observer=new ResizeObserver(resize);observer.observe(host);resize();setView('perspective');for(const b of $$('[data-studio-view],#snapshot,#snapshot-sheet,#studio-show-zones,#studio-reset'))b.disabled=false;syncLogos();status(`Studio prêt · ${anchors.size}/29 repères 3D. Choisissez une zone puis importez votre logo.`);
 let down=null;renderer.domElement.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY};});renderer.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down.x,e.clientY-down.y)>6||!active||!$('#studio-free').checked)return;const r=renderer.domElement.getBoundingClientRect();const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);const hit=ray.intersectObject(model,true).find(h=>h.object.isMesh&&h.face);if(!hit||!bodySurfaces.includes(hit.object)){status('Choisissez une surface de carrosserie neutre.');return;}const p=raw(hit.point);if(Math.abs(p.x)>.25&&p.z>-.06&&p.z<.41&&p.y<1.10){status('Portes avant réservées à l’identité de l’équipage.');return;}active.mark={mesh:hit.object,point:hit.point.clone(),normal:outward(hit,ray.ray.direction),maxW:.32*scale,maxH:.19*scale,zone:null};makeDecal(active);syncLogos();status('Placement libre indicatif, non associé à une réservation.');});
 }catch(err){console.error(err);ready=false;observer?.disconnect();controls?.dispose();renderer?.dispose();renderer?.domElement.remove();host.classList.remove('active');$('#studio-poster').hidden=false;load.hidden=false;load.disabled=false;status('Studio 3D indisponible (WebGL, connexion ou modèle). Le plan reste accessible ci-dessous.');}}
load.addEventListener('click',start);
$('#logo-file').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!ready||!f||logos.length>=12)return;if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>5*1024*1024){status('Image PNG, JPEG ou WebP de 5 Mo maximum.');return;}const u=URL.createObjectURL(f);try{const img=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u;});if(!img.naturalWidth||!img.naturalHeight)throw Error('Image vide');const canvas=document.createElement('canvas'),s=Math.min(1,1024/Math.max(img.naturalWidth,img.naturalHeight));canvas.width=Math.max(1,Math.round(img.naturalWidth*s));canvas.height=Math.max(1,Math.round(img.naturalHeight*s));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());active={id:nextId++,name:f.name.slice(0,70),texture,aspect:canvas.width/canvas.height,size:88,rotation:0,mark:null,decal:null};logos.push(active);syncLogos();placeZone();}catch(err){console.error(err);status('Image illisible.');}finally{URL.revokeObjectURL(u);}});
$('#studio-logos').addEventListener('change',()=>{active=logos.find(l=>String(l.id)===$('#studio-logos').value)||null;if(active?.mark?.zone&&!reserved(active.mark.zone))selectZone(active.mark.zone,false);syncLogos();});
$('#studio-place').addEventListener('click',placeZone);
$('#logo-size').addEventListener('input',()=>{if(!active)return;active.size=Number($('#logo-size').value);$('#size-value').value=`${active.size} %`;makeDecal(active);});
$('#logo-rotation').addEventListener('input',()=>{if(!active)return;active.rotation=Number($('#logo-rotation').value);$('#rotation-value').value=`${active.rotation}°`;makeDecal(active);});
$('#logo-clear').addEventListener('click',()=>{if(!active)return;const l=active;destroyDecal(l);logos=logos.filter(x=>x!==l);if(!logos.some(x=>x.texture===l.texture))l.texture.dispose();active=logos.at(-1)||null;syncLogos();redraw();status('Logo retiré.');});
$('#logo-duplicate').addEventListener('click',()=>{if(!active||logos.length>=12)return;active={...active,id:nextId++,mark:null,decal:null};logos.push(active);syncLogos();status('Copie créée. Choisissez une autre zone puis « Placer / déplacer ».');});
$('#studio-reset').addEventListener('click',()=>{if(!confirm('Retirer tous les logos de la simulation ?'))return;for(const l of logos)destroyDecal(l);for(const t of new Set(logos.map(l=>l.texture)))t.dispose();logos=[];active=null;syncLogos();redraw();status('Simulation réinitialisée.');});
for(const b of $$('[data-studio-view]'))b.addEventListener('click',()=>setView(b.dataset.studioView));
$('#studio-show-zones').addEventListener('change',updateMarkers);
$('#studio-request').addEventListener('click',()=>{if(!selected||reserved(selected))return;const b=card(selected);if(b&&!b.disabled)b.click();});
function exportImage(sheet){if(!ready)return;try{const saved=camera.position.clone(),target=controls.target.clone(),w=renderer.domElement.width,h=renderer.domElement.height,canvas=document.createElement('canvas');canvas.width=sheet?w*2:w;canvas.height=(sheet?h*2:h)+94;const ctx=canvas.getContext('2d');const views=sheet?['perspective','gauche','droite','haut']:['current'];views.forEach((v,i)=>{if(v!=='current')setView(v);redraw();const x=sheet?(i%2)*w:0,y=sheet?Math.floor(i/2)*h:0;ctx.drawImage(renderer.domElement,x,y);if(sheet){ctx.fillStyle='#293b31';ctx.fillRect(x+12,y+12,110,24);ctx.fillStyle='#fff9eb';ctx.font='14px sans-serif';ctx.fillText(({perspective:'3/4',gauche:'Gauche',droite:'Droite',haut:'Dessus'})[v],x+20,y+29);}});camera.position.copy(saved);controls.target.copy(target);controls.update();redraw();const y=canvas.height-94;ctx.fillStyle='#293b31';ctx.fillRect(0,y,canvas.width,94);ctx.fillStyle='#fff9eb';ctx.font=`${Math.max(12,Math.min(20,canvas.width/32))}px sans-serif`;ctx.fillText('C’est Beau 2 Rêver · Équipage 0224 · Simulation indicative',12,y+24,canvas.width-24);ctx.font=`${Math.max(10,Math.min(14,canvas.width/45))}px sans-serif`;ctx.fillText('Renault 4 L Jogging 1982 · Configcars / maxipub · CC BY 4.0 · Modifié CB2R',12,y+48,canvas.width-24);ctx.fillText('creativecommons.org/licenses/by/4.0/ · Emplacements et dimensions à confirmer',12,y+69,canvas.width-24);canvas.toBlob(blob=>{if(!blob){status('Export impossible.');return;}const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=sheet?'simulation-4l-0224-4-vues.png':'simulation-4l-0224.png';a.click();setTimeout(()=>URL.revokeObjectURL(u),1500);status('Simulation exportée.');},'image/png');}catch(e){console.error(e);status('Export impossible sur ce navigateur.');}}
$('#snapshot').addEventListener('click',()=>exportImage(false));$('#snapshot-sheet').addEventListener('click',()=>exportImage(true));
updateZones();

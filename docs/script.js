const $=s=>document.querySelector(s), audio=$('audio'), gift=$('#gift')
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
let data=window.__localGift||null,scene,photo=0,opened=false,muted=false
function show(id){
 document.querySelectorAll('section').forEach(s=>s.hidden=s.id!==id)
 scene=id
 $('#sound').hidden=id==='lock'
 scrollTo(0,0)
 if(id==='album'){
  formName()
  $('#greeting').textContent=data.message
  displayPhoto()
 };if(id==='intro')setPull(0)
 if(id==='game')game()
 document.body.dataset.scene=id; if(id==='end')celebrate()
}
document.querySelectorAll('[data-next]').forEach(b=>b.onclick=()=>show(b.closest('section').nextElementSibling.id))
const firstHash=location.hash
function linkChanged(){
 if(firstHash===location.hash)return
 audio.pause()
 document.body.hidden=true
 location.reload()
}
window.addEventListener('hashchange',linkChanged)
window.addEventListener('pageshow',linkChanged)
const [key, giftCode] = location.hash.slice(1).split(".")
const lockForm = $('#lock form')
let loadingGift = false
async function loadGift(code) {
 if (loadingGift) return
 const title = $('#lock h2'), message = $('#lock p')
 if (!/^[a-f0-9]{48}$/.test(key) || !/^[A-Za-z0-9_-]{16}$/.test(code || '')) {
  title.textContent='Falta el enlace o el código'
  message.textContent='Abre el enlace completo que te enviaron.'
  return
 }
 loadingGift = true
 lockForm.hidden = true
 title.textContent='Estamos preparando tu regalo…'
 message.textContent=''
 const ctrl = new AbortController()
 const timer = setTimeout(()=>ctrl.abort(), 25000)
 let stage='Archivo de configuración'
 try {
  const config = await fetch('./endpoint.json',{cache:'no-store',signal:ctrl.signal})
  if(!config.ok) throw new Error('HTTP '+config.status)
  const {url}=await config.json()
  if(typeof url!=='string'||!/^https:\/\/[a-z0-9]+\.supabase\.co\/functions\/v1\/hediye\/?$/.test(url))throw new Error('La dirección del servicio no es válida.')
  stage='Regalo'
  const response=await fetch(url,{method:'POST',body:JSON.stringify({key,code}),signal:ctrl.signal})
  if(!response.ok)throw new Error('HTTP '+response.status)
  const result=await response.json()
  if(!result.name||!Array.isArray(result.photos)||!result.photos.length||!Array.isArray(result.wishes)||!result.wishes.length)throw new Error('Falta contenido.')
  data=result
  $('#lock input').value=''
  if(data.music)audio.src=data.music
  show('intro')
 }catch(error){
  title.textContent='No se pudo abrir el regalo'
  message.textContent=stage+' — '+(ctrl.signal.aborted?'Se agotó el tiempo de espera.':error.message)
  if(giftCode){
   let retry=$('#retryGift')
   if(!retry){
    retry=document.createElement('button')
    retry.type='button';retry.id='retryGift';retry.textContent='Volver a intentar'
    retry.onclick=()=>{retry.hidden=true;loadGift(giftCode)}
    message.after(retry)
   }
   retry.hidden=false
  }else lockForm.hidden=false
 }finally{clearTimeout(timer);loadingGift=false}
}
lockForm.onsubmit=e=>{
 e.preventDefault()
 loadGift($('#lock input').value.trim())
}
audio.volume=.28
audio.onplaying=()=>$('#sound').textContent='♫　Sonido activado'
audio.onpause=()=>$('#sound').textContent='♫　Sonido desactivado'
function play(){audio.play().catch(()=>$('#sound').textContent='Toca para activar el sonido')}
$('#sound').onclick=()=>{muted=!audio.paused;if(muted)audio.pause();else play()}

const sky=$('#sky'),c=sky.getContext('2d'),rand=Math.random,pi=Math.PI*2
let w,h,sparks=[],last=0
const dust=Array.from({length:200},()=>[rand(),rand(),rand()*1.5+.3,rand()*6])
function resize(){
 if(scene==='album'&&(nameCanvas.clientWidth*2!==nameCanvas.width||nameCanvas.clientHeight*2!==nameCanvas.height))formName('resize')
 if(!opened&&scene==="intro")setPull(progress)
 w=innerWidth;h=innerHeight
 let d=Math.min(2,devicePixelRatio)
 sky.width=w*d;sky.height=h*d;c.scale(d,d)
 valley();if(calm)paint(0)
}
function burst(x,y){
 for(let i=0;i<85;i++){
 let a=i*pi/85,v=(i%2?3.8:2.5)+rand()*.45
 sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-2,t:1,color:rand()<.6?'#ffe1a2':'#a2dfff'})
 }
}
function paint(t){
 c.clearRect(0,0,w,h)
 c.fillStyle='#ffe5ad'
 for(let [x,y,r,p] of dust){
 if(!calm){
  x+=Math.sin(t*.00026+p)*(.005+r*.003)
  y+=Math.cos(t*.0003+p*3)*.012
  if(r>1.65&&y<.6)star(c,x*w,y*h,2.7+Math.sin(t*.001+p),.43)
 }
 c.globalAlpha=.55+.4*Math.sin(t/850+p)
 c.beginPath();c.arc(w*x,h*y,r,0,pi);c.fill()
 if(r>1.58){c.globalAlpha*=.12;c.beginPath();c.arc(w*x,h*y,r*3,0,pi);c.fill()}
 }
 if(!calm&&scene==='end'&&t-last>710){burst(w*(.1+rand()*.8),h*(.08+rand()*.44));last=t}
 for(let s of sparks){
 c.globalAlpha=Math.max(0,s.t);c.fillStyle=s.color;c.strokeStyle=s.color;c.lineWidth=1.55;c.beginPath();c.moveTo(s.x,s.y);c.lineTo(s.x-s.vx*3,s.y-s.vy*3);c.stroke()
 s.x+=s.vx;s.y+=s.vy;s.vy+=.065;s.vx*=.985;s.t-=.011
 }
 sparks=sparks.filter(s=>s.t>0)
 c.globalAlpha=1; if(!calm)shootingStar(t);if(scene==='game')constellation(t);if(scene==='wish'&&flight)lanterns(t);if(!calm)requestAnimationFrame(paint)
}
onresize=resize
function landscape(i){
 let cv=document.createElement('canvas'),g=cv.getContext('2d')
 cv.width=cv.height=650
 let grad=g.createLinearGradient(0,0,0,500)
 grad.addColorStop(0,['#0b193b','#633e65','#063945'][i]);grad.addColorStop(1,['#e5ab8c','#f9b265','#69c4ae'][i])
 g.fillStyle=grad;g.fillRect(0,0,650,650)
 g.fillStyle='#fff3c6';g.beginPath();g.arc(420-i*95,180,58,0,pi);g.fill()
 for(let j=0;j<4;j++){
 g.fillStyle=['#8591a2','#525975','#27384e','#101f32'][j]
 g.beginPath();g.moveTo(0,650)
 for(let x=0;x<=670;x+=10)g.lineTo(x,330+j*73+Math.sin(x/78+i+j*2)*60+rand()*14)
 g.lineTo(660,650);g.fill()
 }
 for(let j=0;j<100;j++){g.fillStyle='#fffb';g.fillRect(rand()*650,rand()*650,3,3)}
 return cv.toDataURL()
}
function move(n){photo=(photo+n+data.photos.length)%data.photos.length;displayPhoto()}
$('#prev').onclick=()=>move(-1);$('#next').onclick=()=>move(1)
let touch
$('#photo').ontouchstart=e=>touch=e.touches[0].clientX
$('#photo').ontouchend=e=>{let dx=e.changedTouches[0].clientX-touch;if(Math.abs(dx)>35){e.preventDefault();move(dx<0?1:-1)}}
$('#photo').onclick=()=>{$('dialog img').src=$('#photo img').src;$('dialog').showModal()}
$('dialog').onclick=()=>$('dialog').close()
$('#again').onclick=()=>{
 if(scene!=='end')return
 renderId++
 if(temporary)URL.revokeObjectURL(temporary)
 temporary='';photo=0;opened=false;drag=null;flight=0;flash=0;caught=0
 cancelAnimationFrame(spring)
 sparks=[];last=0
 gift.classList.remove('open')
 $('#countdown').hidden=true
 $('#ticket').getContext('2d').clearRect(0,0,1200,1560)
 $('#end a').removeAttribute('href')
 $('#notice').textContent=''
 $('#local').value=''
 $('#stars').querySelectorAll('.memory').forEach(el=>el.remove())
 $('#game h2').textContent='Constelación de deseos'
 $('.guide').textContent='Toca las estrellas fugaces y descubre los deseos que he pedido para ti.'
 $('#wish').classList.remove('flying')
 $('#wish input').value=''
 $('#fly').disabled=false
 $('#lamp').classList.remove('lit')
 $('#lamp').removeAttribute('style')
 $('#mail').hidden=$('#mail').disabled=$('#letter p').hidden=false
 $('#mail').classList.remove('unseal')
 $('article').hidden=$('#letter [data-next]').hidden=true
 $('#letter article').textContent=''
 audio.pause()
 if(audio.readyState)audio.currentTime=0
 show('intro')
 knob.focus({preventScroll:true})
}

function valley(){
 const v=$('#valley'),d=Math.min(2,devicePixelRatio),g=v.getContext('2d')
 v.width=w*d;v.height=h*d;g.scale(d,d)
 let seed=37
 function noise(){seed=seed*16807%2147483647;return seed/2147483647}
 function glow(x,y,r,color){
  const m=g.createRadialGradient(x,y,0,x,y,r);m.addColorStop(0,color);m.addColorStop(1,'transparent')
  g.fillStyle=m;g.fillRect(x-r,y-r,2*r,2*r)
 }
 glow(w*.22,h*.51,w*.33,'#4c68b036');glow(w*.8,h*.58,w*.4,'#93639b29')
 const x=w*.86,y=h*(w<550?.164:.225),r=Math.min(31,w*.039)
 glow(x,y,r*4,'#ffe5aa2b')
 g.beginPath();g.arc(x,y,r,0,pi);g.fillStyle='#ffefc6';g.fill()
 g.globalCompositeOperation='destination-out';g.beginPath();g.arc(x+r*.38,y-r*.28,r*.95,0,pi);g.fill();g.globalCompositeOperation='source-over'
 for(let layer=0;layer<4;layer++){
  const ridge=x=>h*(.885+layer*.04-.15*Math.pow(Math.abs(x/w-.5)*2,1.5)+.029*Math.sin(14*x/w+layer*5)+.014*Math.cos(36*x/w+layer))
  g.beginPath();g.moveTo(0,h)
  for(let i=0;i<=w+3;i+=3)g.lineTo(i,ridge(i)-noise()*4)
  g.lineTo(w,h);g.fillStyle=['#283957','#192b48','#101f39','#060f23'][layer];g.fill()
  if(layer>1)for(let i=0;i<w;i+=3){
   let b=ridge(i)+4,l=(4+noise()*25)*(layer-1)*(.25+Math.abs(i/w-.5)*2)
   g.beginPath();g.moveTo(i,b-l);g.lineTo(i-l*.19,b);g.lineTo(i+l*.19,b);g.fill()
  }
  if(layer===2)for(let i=0;i<w/6;i++){
   let a=noise()*w,b=ridge(a)+noise()*h*.05
   glow(a,b,6,'#ffb04d88');g.fillStyle='#ffe0a1';g.fillRect(a,b,1.8,1.3)
  }
 }
}
function star(g,x,y,r,opacity=1){
 g.save();g.globalAlpha=opacity;g.fillStyle='#fff2c3';g.beginPath()
 for(let j=0;j<8;j++){let a=j*pi/8,l=j%2?r*.23:r;g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l*1.2)}
 g.closePath();g.fill();g.restore()
}
let caught=0,epoch=0,flash=0,flight=0
const comet=$('#comet'),map=$('#map')
function game(){
 caught=0;epoch=performance.now();comet.hidden=false
 $('#game [data-next]').hidden=true
 $('#game p').textContent=''
 score();constellation(epoch)
}
function score(){$('#count').textContent=caught+' / '+data.wishes.length+' ESTRELLAS'}
function constellation(t){
 const W=map.clientWidth,H=map.clientHeight,g=map.getContext('2d'),N=data.wishes.length
 if(!W||!H)return
 if(map.width!==W*2||map.height!==H*2){map.width=W*2;map.height=H*2;g.scale(2,2)}
 g.clearRect(0,0,W,H)
 const node=i=>[N===1?W/2:42+(W-84)*i/(N-1),H*(.48+.17*Math.cos(i*2.7))]
 g.lineWidth=1.2
 for(let i=0;i<N;i++){
  const [x,y]=node(i)
  if(i){g.beginPath();g.moveTo(...node(i-1));g.lineTo(x,y);g.strokeStyle=i<caught?'#fada98':'#a4b7dc55';g.setLineDash(i<caught?[]:[3,6]);g.stroke()}
  if(i<caught){
   const mark=$('#point'+i)
   if(mark){mark.style.left=x+'px';mark.style.top=y+'px'}
   g.shadowColor='#ffbd52';g.shadowBlur=13;star(g,x,y,12);g.shadowBlur=0}
  else {g.beginPath();g.arc(x,y,5,0,pi);g.strokeStyle='#fff2cc77';g.setLineDash([]);g.stroke()}
 }
 if(caught&&!calm&&t-flash<750){
  let [x,y]=node(caught-1),u=(t-flash)/750
  for(let i=0;i<20;i++)star(g,x+u*62*Math.cos(i*2.4),y+u*62*Math.sin(i*2.4),4*(1-u),1-u)
 }
 if(caught===N)return
 let u=calm?0:(t-epoch)*.00078
 const pos=v=>[W*.5+(W*.5-43)*Math.sin(v+2*caught),H*(.5+.28*Math.sin(1.8*v+caught))]
 const [x,y]=pos(u)
 comet.style.left=x+'px';comet.style.top=y+'px'
 for(let i=1;i<=22;i++){let [a,b]=pos(u-i*.027);star(g,a,b,3-i*.12,.6-i*.026)}
 let aura=g.createRadialGradient(x,y,0,x,y,40);aura.addColorStop(0,'#ffcd73cf');aura.addColorStop(1,'#ffac3700')
 g.fillStyle=aura;g.fillRect(x-40,y-40,80,80);star(g,x,y,17+Math.sin(6*u)*2)
}
comet.onclick=()=>{
 if(caught>=data.wishes.length)return
 const index=caught++
 const mark=document.createElement('button')
 mark.className='memory';mark.id='point'+index
 mark.setAttribute('aria-label','Volver a leer el deseo '+(index+1))
 mark.onclick=()=>{
  $('#game p').textContent=data.wishes[index]
  if(!calm)$('#game p').animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],420)
 }
 $('#stars').append(mark);mark.click();flash=epoch=performance.now();score()
 if(caught===data.wishes.length){
  comet.hidden=true;$('#game h2').textContent='¡Tu cielo está completo!'
  $('.guide').textContent='Toca de nuevo una estrella para volver a leer su deseo.'
  $('#game [data-next]').hidden=false
 }
 constellation(epoch)
}
function shootingStar(t){
 if(scene==='game'||scene==='end')return
 const cycle=Math.floor(t/7400),f=(t%7400)/1560
 if(f>1)return
 const x=w*(.96-(cycle%3)*.11)-f*Math.min(600,w*.74),y=h*(.055+.04*(cycle%2)+.24*f)
 const tail=c.createLinearGradient(x,y,x+106,y-47)
 tail.addColorStop(0,'#fff7d9');tail.addColorStop(1,'#cdeaff00')
 c.save();c.globalAlpha=Math.sin(f*Math.PI);c.strokeStyle=tail;c.lineWidth=1.3
 c.beginPath();c.moveTo(x,y);c.lineTo(x+106,y-47);c.stroke()
 star(c,x,y,3.4,Math.sin(f*Math.PI));c.restore()
}
function lanterns(t){
 const u=(t-flight)/1000
 const b=$('#lamp').getBoundingClientRect()
 for(let j=0;j<32;j++){
  const a=(u*.8+j*.047)%1
  star(c,b.left+b.width/2+Math.sin(j*7+u)*a*44,b.bottom+a*97,(1-a)*2.3,(1-a)*.72)
 }
 for(let i=0;i<30;i++){
  const y=h*(1.05-(u-i*.065)*(.11+.02*(i%4)))
  if(y>h)continue
  let x=w*((i*.618)%1)+18*Math.sin(i+u),r=2+i%6
  c.save();c.globalAlpha=.85*Math.min(1,u)*Math.max(0,Math.min(1,(6-u)));c.shadowBlur=18;c.shadowColor='#ff9c32';c.fillStyle='#ffae59'
  c.translate(x,y);c.rotate(Math.sin(i+u)*.16)
  c.fillStyle=gradient(c,0,-r*1.6,0,r*1.4,['#dd5728','#ff9c38','#ffe699'])
  c.beginPath();c.moveTo(-r*.57,r*1.4);c.quadraticCurveTo(-r*1.35,0,-r,-r*1.25);c.quadraticCurveTo(0,-r*1.8,r,-r*1.25);c.quadraticCurveTo(r*1.35,0,r*.57,r*1.4);c.fill()
  c.fillStyle='#fff6b1';c.fillRect(-r*.3,r*.75,r*.6,r*.7);c.restore()
 }
}
$('#fly').onclick=()=>{
 if(flight||scene!=='wish')return
 const lamp=$('#lamp'),layer=$('#flightLayer')
 const spacer=document.createElement('div')
 const bounds=lamp.getBoundingClientRect()
 const saved=getComputedStyle(lamp)
 spacer.style.cssText='height:'+bounds.height+'px;margin:'+saved.marginTop+' auto '+saved.marginBottom
 lamp.before(spacer)
 layer.append(lamp)
 const origin=Math.max(.27,Math.min(.68,(bounds.top+bounds.height/2)/innerHeight))
 lamp.style.cssText='position:absolute;top:0;left:50%;margin:0;transform-origin:center center'
 $('#fly').disabled=true;$('#wish input').blur();$('#wish input').value=''
 $('#wish').classList.add('flying');lamp.classList.add('lit')
 flight=performance.now()
 const duration=calm?2350:6000
 function rise(t){
  const f=Math.max(0,Math.min(1,(t-flight)/duration))
  const phase=Math.min(1,f/.20)
  const u=Math.max(0,(f-.20)/.80)
  const y=innerHeight*(origin+(.70-origin)*phase*phase*(3-2*phase)-.83*Math.pow(u,1.17))
  const x=calm?0:Math.sin(u*Math.PI*2.4)*Math.min(68,innerWidth*.13)*Math.sin(u*Math.PI)
  const size=1+.09*Math.sin(phase*Math.PI)-.86*u
  const tilt=calm?0:Math.sin(u*10)*7
  lamp.style.transform='translate3d(calc(-50% + '+x+'px),calc(-50% + '+y+'px),0) rotate('+tilt+'deg) scale('+size+')'
  lamp.style.opacity=Math.min(1,(1-f)*12)
  if(f<1){requestAnimationFrame(rise);return}
  flight=0;spacer.replaceWith(lamp);lamp.removeAttribute('style');lamp.classList.remove('lit')
  show('letter')
 }
 rise(flight)
}
$('#lamp').onclick=()=>$('#fly').click()
$('#wish input').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('#fly').click()}

const rail=$('#rail'),knob=$('#pull'),box=$('#present').getContext('2d')
let progress=0,drag=null,spring=0
function gradient(g,x,y,X,Y,colors){
 const a=g.createLinearGradient(x,y,X,Y)
 colors.forEach((color,i)=>a.addColorStop(i/(colors.length-1),color));return a
}
const satin=['#96501c','#fae0a2','#ffecc0','#c27b32','#ffe198','#ac6724']
function drawGift(p,opening=0){
 const g=box
 g.clearRect(0,0,960,660)
 const metal=(x,y,X,Y)=>gradient(g,x,y,X,Y,satin)
 const rect=(x,y,W,H,color)=>{g.fillStyle=color;g.fillRect(x,y,W,H)}
 const ruby=(x,y)=>gradient(g,x,y,x+500,y+130,['#ec504a','#bc172e','#860d24','#b41930','#65091c'])
 const gold='#f3cb83'
 function frame(x,y,W,H){
  rect(x,y,W,H,ruby(x,y))
  g.strokeStyle=gold;g.lineWidth=2;g.strokeRect(x,y,W,H);g.strokeRect(x+12,y+12,W-24,H-24)
 }
 frame(216,277,528,310)
 for(let i=0;i<49;i++)star(g,240+(i*127)%475,335+(i*i*37)%222,2+i%5,.62)
 for(const x of [329,631]){
  star(g,x,453,24);g.beginPath();g.arc(x,453,39,0,pi);g.lineWidth=1;g.stroke()
  star(g,x,399,6);star(g,x,507,6)
 }
 const ribbonWidth=86*(1-p)
 if(ribbonWidth>0)rect(480-ribbonWidth/2,277,ribbonWidth,310,metal(480-ribbonWidth/2,0,480+ribbonWidth/2,0))
 rect(216,282,528,72,gradient(g,0,282,0,354,['#000b','#0000']))
 if(opening){
  let aura=g.createRadialGradient(480,277,0,480,277,365)
  aura.addColorStop(0,'#fff9cf');aura.addColorStop(.4,'#ffce6644');aura.addColorStop(1,'#ffce6600')
  rect(100,0,760,640,aura)
 }
 g.save();g.translate(480+opening*195,258-opening*370);g.rotate(opening*.48);g.globalAlpha=1-opening**3
 frame(-287,-56,574,114)
 if(ribbonWidth>0)rect(-ribbonWidth/2,-56,ribbonWidth,114,metal(-ribbonWidth/2,0,ribbonWidth/2,0))
 g.translate(0,-52)
 for(let side of [-1,1]){
  g.save();g.scale(side*(1-p*.95),1-p*.8);g.rotate(-p*.8)
  function shape(path,fill){
   const curve=new Path2D(path);g.fillStyle=fill;g.fill(curve);g.strokeStyle='#ffdfa3';g.lineWidth=1.5;g.stroke(curve)
  }
  shape('M0 0 Q80 -12 126 27 T224 50 L193 81 L209 117 Q147 110 108 67 Q58 17 0 24Z',metal(90,-5,39,74))
  shape('M0 4 C30 -70 174 -183 210 -108 C256 -19 168 20 0 12Z',metal(30,-130,162,21))
  shape('M16 5 C104 -42 170 -105 198 -78 C225 -47 160 9 16 5Z',gradient(g,0,-80,0,6,['#6c3010','#9d5619','#ffcf72']))
  g.restore()
 }
 g.scale(1-p*.94,1-p*.94)
 rect(-35,-31,70,65,metal(-35,0,35,0))
 g.restore()
 if(p>0&&p<1){
  g.save();g.globalAlpha=Math.min(1,p*10,(1-p)*10)
  g.lineWidth=24;g.strokeStyle=metal(0,0,960,0);g.beginPath();g.moveTo(480,203)
  g.bezierCurveTo(520,315,90+780*p,430,65+830*p,660);g.stroke();g.restore()
 }
}
function travel(){return rail.clientWidth-knob.offsetWidth}
function setPull(p){
 progress=p;const x=travel()*p
 knob.style.transform='translateX('+x+'px)'
 $('#pull b').style.transform='rotate('+p*240+'deg)'
 $('#band').style.width=(x+14)+'px'
 $('#rail span').style.opacity=Math.max(0,1-p*2.7)
 drawGift(p)
}
knob.onpointerdown=e=>{
 if(opened||!e.isPrimary||e.button!==0)return
 cancelAnimationFrame(spring)
 if(!muted&&audio.paused)play()
 drag={id:e.pointerId,x:e.clientX-progress*travel()}
 knob.setPointerCapture(e.pointerId)
}
knob.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const p=Math.max(0,Math.min(1,(e.clientX-drag.x)/travel()))
 setPull(p)
 if(p>=.97)unwrap()
}
function release(e){
 if(!drag||drag.id!==e.pointerId)return
 drag=null
 const from=progress,time=performance.now()
 function back(t){
  let u=Math.min(1,Math.max(0,(t-time)/440))
  setPull(from*(1-u)**3)
  if(u<1)spring=requestAnimationFrame(back)
 }
 spring=requestAnimationFrame(back)
}
knob.onpointerup=knob.onpointercancel=knob.onlostpointercapture=release
knob.onclick=e=>{if(e.detail===0)unwrap()}
function unwrap(){
 if(opened)return
 cancelAnimationFrame(spring);drag=null;opened=true;setPull(1);gift.classList.add('open')
 if(!muted&&audio.paused)play()
 const b=$('#present').getBoundingClientRect(),start=performance.now()
 function lift(t){let u=Math.min(1,Math.max(0,(t-start)/900));drawGift(1,1-(1-u)**2);if(u<1)requestAnimationFrame(lift)}
 if(!calm){requestAnimationFrame(lift);burst(w/2,b.top+b.height*.4)}
 setTimeout(()=>{show('album')},calm?0:980)
}
function displayPhoto(){
 const n=data.photos.length
 const row=data.photos[photo]

 $('#behind').src=data.photos[(photo+n-1)%n][0]
 $('#after').src=data.photos[(photo+1)%n][0]
 $('#photo img').src=row[0];$('#photo img').alt=row[1];$('#photo span').textContent=row[1]
 $('#dots').textContent=''
 data.photos.forEach((item,i)=>{
  let b=document.createElement('button');b.setAttribute('aria-label','Foto '+(i+1))
  if(i===photo)b.className='current'
  b.onclick=()=>{photo=i;displayPhoto()};$('#dots').append(b)
 })
 if(!calm)$('#photo').animate([{transform:'translate(-14%,18px) rotate(-10deg)',opacity:.1},{transform:'translate(1%,-4px) rotate(3deg)',opacity:1,offset:.78},{transform:'rotate(2deg)',opacity:1}],{duration:620,easing:'ease-out'})
}
$('#mail').onclick=()=>{
 const envelope=$('#mail'),note=$('#letter article')
 if(envelope.disabled)return
 envelope.disabled=true
 $('#mail .insert span').textContent=data.name
 envelope.classList.add('unseal')
 setTimeout(()=>{
  const from=$('#mail .insert').getBoundingClientRect()
  envelope.hidden=$('#letter p').hidden=true
  note.textContent=data.letter
  note.hidden=$('#letter [data-next]').hidden=false
  if(!calm&&note.animate){
   const to=note.getBoundingClientRect()
   const dy=from.top+from.height/2-to.top-to.height/2
   const start='translateY('+dy+'px) rotate(-3deg) scale('+from.width/to.width+','+from.height/to.height+')'
   note.animate([{transform:start,opacity:.74},{transform:'none',opacity:1}],{duration:580,easing:'cubic-bezier(.17,.77,.26,1)'})
  }
 },calm?0:1220)
}
function celebrate(){
 const end=$('#end'),digit=$('#countdown')
 ticket();if(calm)return
 end.hidden=true;digit.hidden=false
 let n=3
 function tick(){
 if(!n){digit.hidden=true;end.hidden=false;burst(w*.2,h*.24);burst(w*.8,h*.24);return}
 digit.textContent=n--;digit.animate([{transform:'scale(.68)',opacity:0},{opacity:1,offset:.35},{opacity:0,transform:'scale(1.22)'}],890)
 setTimeout(tick,900)
 }
 tick()
}
let renderId=0,temporary=''
function ticket(){
 const n=++renderId,img=new Image(),download=$('#end a')
 download.removeAttribute('href');$('#notice').textContent=''
 img.onload=()=>{
 if(n!==renderId)return
 const cv=$('#ticket'),g=cv.getContext('2d')
 cv.width=1200;cv.height=1560
 const gold=gradient(g,0,0,1200,1560,['#f9d78d','#fff1c7','#c78a39','#fff4d4','#d2a04d'])
 const ink='#0c1e38'
 function textAt(t,y,size,color=gold,max=1040,italic=false){
 g.textAlign='center';g.fillStyle=color;g.font=(italic?'italic ':'')+size+'px Georgia,serif';g.fillText(t,600,y,max)
 }
 function rule(x,y,X,Y){g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
 g.fillStyle=gradient(g,0,0,1100,1225,['#233b58','#08162e','#182c4a'])
 g.fillRect(0,0,1200,1560)
 for(let i=0;i<184;i++)star(g,45+i*193%1110,46+(i*i*91)%1200,1.3+i%4,.46)
 g.fillStyle=gradient(g,0,1320,1200,1560,['#ddba7f','#fff3d4','#fae5b4'])
 g.fillRect(0,1290,1200,270)
 g.strokeStyle=gold;g.lineWidth=5;g.strokeRect(22,22,1156,1516)
 g.lineWidth=2;g.strokeRect(37,37,1126,1486)
 for(let x of [38,1162])for(let y of [38,1252]){
  g.save();g.translate(x,y);g.scale(x===38?1:-1,y===38?1:-1)
  for(let j=0;j<4;j++){g.beginPath();g.arc(0,0,56+j*12,0,pi/4);g.stroke()}
  star(g,65,65,17);g.restore()
 }
 textAt('2 0 2 7',128,44)
 rule(150,169,515,169);rule(685,169,1050,169);star(g,600,169,23)
 const side=Math.min(img.naturalWidth,img.naturalHeight)
 g.save();g.beginPath();g.moveTo(146,900);g.lineTo(146,531);g.bezierCurveTo(146,87,1054,87,1054,531);g.lineTo(1054,900);g.closePath()
 g.strokeStyle=gold;g.lineWidth=18;g.stroke();g.clip()
 g.drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,146,99,908,908)
 g.restore()
 for(let x of [141,1059]){star(g,x,899,42);star(g,x,531,25)}
 textAt(data.name,1068,138,gold,930,true)
 textAt(data.ticketMessage||'Qué alegría que formes parte de esta historia.',1167,56,'#fff2cc',936,true)
 for(let i=-2;i<=2;i++)star(g,600+i*52,1220,19-Math.abs(i)*5)
 g.strokeStyle='#875b2d';g.lineWidth=3;g.setLineDash([14,13]);rule(0,1291,1200,1291);g.setLineDash([])
 textAt('U N   R E C U E R D O',1388,46,ink)
 textAt('01 DE ENERO DE 2027     •     00.00',1480,56,ink)
 for(let x of [0,1200]){
  g.globalCompositeOperation='destination-out';g.beginPath();g.arc(x,1290,39,0,pi);g.fill()
 }
 g.globalCompositeOperation='source-over'
 download.href=cv.toDataURL('image/png')
 if(!calm)cv.animate([{opacity:.65,transform:'rotate(-3deg)'},{opacity:1,transform:'none'}],350)
 }
 img.onerror=()=>{if(n===renderId)$('#notice').textContent='No se pudo abrir la foto. Elige otra.'}
 img.src=temporary||data.photos[photo][0]
}
function changeTicket(n){if(temporary)URL.revokeObjectURL(temporary);temporary='';photo=(photo+n+data.photos.length)%data.photos.length;ticket()}
$('#rightPic').onclick=()=>changeTicket(1)
$('#leftPic').onclick=()=>changeTicket(-1)
$('#pick').onclick=()=>$('#local').click()
$('#local').onchange=e=>{
 const f=e.target.files[0];if(!f)return
 if(temporary)URL.revokeObjectURL(temporary)
 temporary=URL.createObjectURL(f);e.target.value='';ticket()
}
document.addEventListener('keydown',e=>{
 if($('dialog').open)return
 const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0
 if(d&&scene==='album')move(d)
 if(d&&scene==='end')changeTicket(d)
})
let nameFrame=0,nameElapsed=0
const nameCanvas=$("#stardust")
const nameButton=$('#reform')
function formName(mode='enter'){
 if(mode!=='resize')nameElapsed=mode==='enter'&&!calm?-720:0
 cancelAnimationFrame(nameFrame)
 const name=data.name.trim().toLocaleUpperCase('es')
 nameButton.setAttribute('aria-label',name+' — repetir la animación de las estrellas')
 const cv=$('#stardust'),g=cv.getContext('2d'),W=cv.clientWidth,H=cv.clientHeight
 if(!W||!H)return
 cv.width=W*2;cv.height=H*2;g.scale(2,2)
 const mask=document.createElement('canvas');mask.width=W*2;mask.height=H*2
 const m=mask.getContext('2d');m.scale(2,2)
 m.font='bold 100px Georgia, serif'
 const size=Math.min((H-80)*.84,(W-32)*100/m.measureText(name).width)
 m.font='bold '+size+'px Georgia, serif';m.textAlign='center'
 const info=m.measureText(name)
 const baseline=H/2+((info.actualBoundingBoxAscent||size*.73)-(info.actualBoundingBoxDescent||0))/2
 m.fillStyle=gradient(m,0,baseline-size*.75,0,baseline,['#fff8d8','#ffdf95','#e2a950'])
 m.fillText(name,W/2,baseline)
 const pixels=m.getImageData(0,0,2*W,2*H).data,points=[]
 const step=size<36?3:size<68?4:5
 for(let y=1;y<2*H;y+=step)for(let x=1;x<2*W;x+=step){
  if(pixels[(y*2*W+x)*4+3]<74)continue
  const r=rand()
  points.push({x:x/2,y:y/2,dx:(rand()-.5)*W*.94,dy:(rand()-.5)*H*.92,r,phase:rand()*pi,delay:rand()*440+x/W*145})
 }
 let previous=performance.now()
 function frame(t){
  if(scene!=='album')return
  nameElapsed+=Math.min(64,Math.max(0,t-previous))*(calm?1.45:1)
  previous=t
  const ms=Math.max(0,nameElapsed)
  g.clearRect(0,0,W,H)
  const fill=Math.min(1,Math.max(0,(ms-2060)/1050))
  if(fill){
   g.globalAlpha=fill*.82;g.shadowColor='#ffbf54';g.shadowBlur=12
   g.drawImage(mask,0,0,W,H);g.shadowBlur=0
  }
  g.fillStyle='#ffdf99'
  for(const p of points){
   const u=Math.min(1,Math.max(0,(ms-p.delay)/1780))
   const k=(1-u*u*(3-2*u))*(calm?.48:1)
   const x=p.x+(W/2+p.dx-p.x)*k+Math.sin(u*pi)*k*p.dy*.47
   const y=p.y+(H/2+p.dy-p.y)*k-Math.sin(u*Math.PI)*p.dx*.12
   const pulse=.5+.5*Math.sin(t*.004+p.phase)
   const alpha=(.48+.5*pulse)*(.36+.64*u)*(1-fill*.63)
   g.globalAlpha=alpha
   g.beginPath();g.arc(x,y,(.45+p.r*.82)*step/4,0,pi);g.fill()
   if(p.r>.966)star(g,x,y,1.4+2.6*pulse,.36+.62*pulse)
  }
  g.globalAlpha=1
  if(ms>2400&&ms<3600){
   const u=(ms-2400)/1200
   star(g,W/2+info.width*(u-.5),baseline-size*.76,7,Math.sin(u*Math.PI))
  }
  if(!calm||ms<4100)nameFrame=requestAnimationFrame(frame)
 }
 frame(previous)
}
nameButton.onclick=()=>formName('replay')

show(data?'intro':'lock');resize();setPull(0)
if(!data){
 if(!key){
  lockForm.hidden=true
  $('#lock h2').textContent='Esta página es privada.'
  $('#lock p').textContent='Abre el enlace que te enviaron.'
 }else if(giftCode)loadGift(giftCode)
}
if(!calm)requestAnimationFrame(paint)


    // Efecto de nieve
const snowCanvas = document.createElement("canvas");
snowCanvas.style.cssText = `
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 0;
`;

document.body.insertBefore(snowCanvas, document.querySelector("main"));

const snowCtx = snowCanvas.getContext("2d");
let snowflakes = [];

function resizeSnow() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);

    snowCanvas.width = window.innerWidth * ratio;
    snowCanvas.height = window.innerHeight * ratio;

    snowCtx.setTransform(ratio, 0, 0, ratio, 0, 0);

    const count = window.innerWidth < 600 ? 50 : 120;

    snowflakes = Array.from({ length: count }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        radius: Math.random() * 2 + 0.5,
        speed: Math.random() * 0.6 + 0.2,
        phase: Math.random() * Math.PI * 2,
        drift: Math.random() * 0.4 + 0.1
    }));
}

function animateSnow(time) {
    const width = window.innerWidth;
    const height = window.innerHeight;

    snowCtx.clearRect(0, 0, width, height);

    for (const flake of snowflakes) {
        flake.y += flake.speed;
        flake.x += Math.sin(time * 0.001 + flake.phase)
                   * flake.drift;

        if (flake.y > height) {
            flake.y = -5;
            flake.x = Math.random() * width;
        }

        const edge = Math.abs(flake.x / width - 0.5) * 2;
        const opacity = 0.08 + edge * 0.55;

        snowCtx.beginPath();
        snowCtx.arc(
            flake.x,
            flake.y,
            flake.radius,
            0,
            Math.PI * 2
        );

        snowCtx.fillStyle = `rgba(255,255,255,${opacity})`;
        snowCtx.fill();
    }

    requestAnimationFrame(animateSnow);
}

resizeSnow();
window.addEventListener("resize", resizeSnow);
requestAnimationFrame(animateSnow);
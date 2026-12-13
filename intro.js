;(()=>{
const layer=$('opening'),film=$('film'),ctx=film.getContext('2d'),main=document.querySelector('main')
let seed=rng(341),genes=Array.from({length:5},(_,i)=>{let d=Array.from({length:20},seed);d[9]=[.22,.05,.51,.78,.95][i];d[10]=(i+.1)/5;return d})
Object.assign(genes[0],{0:.85,1:.82,2:.59,3:.52,4:.94,5:.46,6:.26,7:.48,8:.41,11:.62,12:.56})
const cast=genes.map(spawn);cast.forEach(skin)
const scenes=[
 ['02:13 AM   /   CANNING LINE 4','The sonic jar sealer jammed on the night shift. For eleven minutes, Batch 09 heard a single note.'],
 ['02:24 AM   /   POWER DISCONNECTED','We pulled the plug. The pickles kept humming. Then one of them made a break for the loading dock.'],
 ['03:05 AM   /   FLOOR TEST','Vibration alone moves them. When a pickle stalls, it tries another rhythm until it gets traction.'],
 ['06:00 AM   /   SELECTIVE BREEDING','Every 24 seconds, the two that got farthest survive. Three offspring inherit their shapes and rhythms.'],
 ['08:00 AM   /   SHIFT HANDOVER','Pick a course and breed the next batch. Your job is to beat the distance record on each line.']
]
let clock=0,lastTime=0,index=-1,menu=false,started=false,handle=0,runners=[],sound=null,tick=-1,seen=false
try{seen=localStorage.ddStory==='1'}catch{}
function tone(freq,length=.19,volume=.035){
 if(!sound)return
 let o=sound.createOscillator(),v=sound.createGain(),t=sound.currentTime
 o.type='triangle';o.frequency.value=freq;v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(volume,t+.022);v.gain.exponentialRampToValueAtTime(.0001,t+length)
 o.connect(v).connect(sound.destination);o.start();o.stop(t+length)
}
$('audio').onclick=()=>{if(sound){sound.close();sound=null}else{sound=new AudioContext();tone(220)}$('audio').textContent=sound?'Music on':'Music off'}
function open(asMenu){
 cancelAnimationFrame(handle);menu=asMenu;clock=lastTime=0;index=tick=-1
 layer.hidden=false;keysFor(menu);silence();main.inert=true;layer.classList.toggle('menu',menu)
 $('start').hidden=!menu;for(let id of ['subs','skip','playhead'])$(id).hidden=menu
 if(menu){
 try{localStorage.ddStory='1'}catch{}
 $('begin').innerHTML=(started?'Resume trial':gen>1||record>0?'Continue trial':'Start trial')+'<span>→</span>'
 $('saved').textContent='GEN '+String(gen).padStart(3,'0')+'   /   RECORD '+record.toFixed(2)+' m'
 }else{$('reel').textContent='NIGHT SHIFT   /   09'}
 handle=requestAnimationFrame(loop)
}
$('home').onclick=()=>{save();open(true)}
$('skip').onclick=()=>open(true)
$('replay').onclick=()=>open(false)
$('manual').onclick=()=>$('help').click()
$('begin').onclick=()=>{tone(147);enableAudio();started=true;layer.hidden=true;main.inert=false;last=performance.now();cancelAnimationFrame(handle);resize()}
addEventListener('keydown',e=>{
 if(e.repeat||$('modal').open)return
 if(layer.hidden){if(e.key==='Escape')$('home').click();return}
 if(e.key==='Escape'&&!menu){e.preventDefault();open(true)}
 if((e.key==='Enter'||e.key===' ')&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();$(menu?'begin':'skip').click()}
})
const amber='#ff983d'
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function ring(x,y,w,h,c,width=1,fill=false){
 ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,TAU)
 if(fill){ctx.fillStyle=c;ctx.fill()}else{ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke()}
}
function beam(x,y,r,c){
 let grad=ctx.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,c);grad.addColorStop(1,'transparent');rect(x-r,y-r,r*2,r*2,grad)
}
function txt(s,x,y,size=14,c='#adc0c1'){
 ctx.font='bold '+size+'px monospace';ctx.textAlign='center';ctx.fillStyle=c;ctx.fillText(s,x,y)
}
function specimen(p,x,y,size,angle,tilt=.1){
 let old=[unit,pitch,yaw,cy,sy,sp,cp,p.t]
 unit=size;pitch=tilt;yaw=.08;cy=cos(yaw);sy=sin(yaw);sp=sin(pitch);cp=cos(pitch);p.t=angle
 renderSkin(p);ctx.drawImage(p.cv,x+p.l*size,y+p.top*size,p.cv.width*p.scale,p.cv.height*p.scale)
 ;[unit,pitch,yaw,cy,sy,sp,cp,p.t]=old
}
function chamber(t,hero){
 let shake=hero?0:limit((t-2)*.8),sz=hero?1:1+.045*t
 ctx.save();ctx.scale(sz,sz);ctx.translate(sin(85*t)*shake*5,0)
 let glass=ctx.createLinearGradient(-161,0,161,0)
 ;[[0,'#a5d2cc77'],[.03,'#49626044'],[.13,'#98d9cd24'],[.34,'#19393566'],[.8,'#244a4188'],[1,'#b9f8e966']].forEach(([a,b])=>glass.addColorStop(a,b))
 for(let s of [-1,1]){
 rect(s*187-7,-280,14,560,'#24343a');rect(s*187-3,-220,4,440,'#97adae')
 rect(s*202-1,-145,2,290,amber)
 for(let j=-18;j<=18;j++)rect(s*151-((s>0)?(j%5?8:21):0),j*10,j%5?8:21,1,'#bdcbc996')
 }
 rect(-161,-223,322,452,glass);rect(-161,-183,322,407,'#558c6a22')
 ring(0,-183,161,13,'#a7ebbc44',1,true)
 ring(0,-183,161,13,'#abd1b6aa')
 beam(0,40,220,'#8ca33a52')
 for(let i=0;i<53;i++){
 let x=136*sin(i*123.4)+4*sin(t*2+i),y=220-((i*359+t*(22+i%7*6)*(1+shake))%392)
 ring(x,y,1+i%4,1+i%4,'#d4ffdf55')
 }
 let a=1.25+sin(t*.7)*.09
 specimen(cast[0],0,4+9*sin(t*1.7)+shake*5*cos(t*67),161,a,.18+.22*sin(t*.55))
 rect(-139,-198,6,390,'#c9fef41f');rect(116,-202,18,396,'#e3fff814')
 for(let s of [-1,1]){
 let y=s*241,metal=ctx.createLinearGradient(-185,0,185,0)
 ;['#111a1f','#536465','#192325','#091013','#374449','#131f23'].forEach((c,i)=>metal.addColorStop(i/5,c))
 rect(-180,y-24,360,48,metal);ring(0,y-24,180,13,'#283539',1,true)
 ring(0,y-24,180,13,'#677575');ring(0,y+22,180,12,'#0a1116',4)
 for(let j=-8;j<=8;j++)rect(j*20-3,y-6,5,20,'#04080b99')
 rect(-148,y-3,296,2,hero?amber:shake>.5?'#ff4d23':'#a9f6dc')
 }
 rect(-74,226,148,31,'#0a1014');txt(hero?'DD  /  009':shake>.5?'FAULT  09':'SEALING',0,247,15,amber)
 ctx.restore()
}
function runShot(i,t,w){
 let lead=runners.reduce((a,b)=>b.x>a.x?b:a),scale=min(w/(i===1?4.6:7.2),i===1?190:119)
 let fx=lead.x,sy0=i===1?90:116
 for(let j=-8;j<=8;j++){
 let m=floor(fx)+j,x=(m-fx)*scale
 rect(x,-260,1,485,'#566c713b');txt(m+' m',x,-206,16)
 }
 runners.forEach((p,k)=>{
 let base=sy0-(runners.length-1-k)*110
 ctx.beginPath();for(let x=-w*.55;x<=w*.55;x+=4)ctx.lineTo(x,base-(terrain(fx+x/scale,0)-terrain(fx,0))*scale)
 ctx.lineWidth=4;ctx.strokeStyle='#8b9fa4';ctx.stroke()
 ctx.lineTo(w*.55,base+50);ctx.lineTo(-w*.55,base+50);ctx.fillStyle='#233038';ctx.fill()
 let x=(p.x+p.dx-fx)*scale,y=base-(p.y+p.dy-terrain(fx,0))*scale
 ring(x,base-(terrain(p.x,0)-terrain(fx,0))*scale,scale*.84,7,'#040709bb',1,true)
 specimen(p,x,y,scale,p.t,0)
 if(i===2)txt(modes[p.m].toUpperCase(),min(w*.42-56,max(-w*.42+56,x)),base+29,16,p.color)
 })
}
function lineage(t){
 for(let i=0;i<3;i++){
 let x=(i-1)*252
 for(let s of [-1,1]){
 ctx.beginPath();ctx.moveTo(145*s,-83);ctx.lineTo(145*s,-26);ctx.lineTo(x,-26);ctx.lineTo(x,44);ctx.strokeStyle='#88a794';ctx.lineWidth=2;ctx.stroke()
 }
 if(t>1+i*.45){let k=limit((t-1-i*.45)*2.8);specimen(cast[i+2],x,97,83*k,.2*sin(i+t));txt('0'+(i+3),x,190,17,cast[i+2].color)}
 }
 for(let i=0;i<2;i++){specimen(cast[i],i?145:-145,-150,100,.14*sin(i+t));txt('0'+(i+1),i?145:-145,-232,17,amber)}
}
function loop(now){
 let delta=lastTime?min(.5,(now-lastTime)/1000):0;lastTime=now
 if(!document.hidden&&!$('modal').open)clock+=delta
 let i=floor(clock/6),t=clock%6
 if(!menu&&i>=5){open(true);return}
 if(!menu&&i!==index){
 index=i;$('scene').textContent=scenes[i][0];$('lines').textContent=scenes[i][1]
 runners=(i===1?[genes[0]]:i===2?[genes[2],genes[3]]:genes.slice(0,3)).map(spawn);runners.forEach(skin)
 }
 let pulse=floor(clock*2)
 if(sound&&tick!==pulse&&!$('modal').open){tick=pulse;tone([55,82.41,110,73.42,55,82.41,130.81,73.42][pulse%8],.75,.047);if(pulse%4===0)tone(220,.28,.014)}
 let w=film.clientWidth,h=film.clientHeight,d=min(1.5,devicePixelRatio)
 if(film.width!==floor(w*d)||film.height!==floor(h*d)){film.width=w*d;film.height=h*d}
 ctx.setTransform(d,0,0,d,0,0);rect(0,0,w,h,menu?'#302b91':'#080e12')
 let narrow=w/h<=.8,X=menu&&!narrow?w*.716:w*.5,Y=menu?(narrow?h*.267:h*.494):h*.44
 let s=menu?(narrow?min(w/520,h/1240):min(w/1024,h/740)):min(w/(i===3?845:565),h/870)
 ctx.save();ctx.translate(X,Y);ctx.scale(s,s)
 beam(0,-38,610,menu?'#151149':'#37525a')
 for(let j=-9;j<=9;j++){
 let x=j*112;rect(x,-800,1,1600,'#aecfd21a');rect(x,-410,4,820,'#00000022')
 if(!menu&&abs(j)===3){rect(x-9,-210,18,420,'#0a1116');rect(x-3,-196,6,392,'#ffc887');beam(x,0,258,'#fe7a2233')}
 }
 if(menu||i===0)chamber(menu?clock:t,menu)
 else if(i===3)lineage(t)
 else{
 for(let p of runners)while(p.age<t*(i===1?.68:1))step(p,0)
 runShot(i,t,w/s)
 }
 ctx.restore()
 if(menu){
 let f=narrow?ctx.createLinearGradient(0,0,0,h):ctx.createLinearGradient(0,0,w,0)
 f.addColorStop(0,narrow?'#302b9100':'#302b91');f.addColorStop(narrow?.42:.28,narrow?'#302b9100':'#302b91fa');f.addColorStop(narrow?.57:.58,narrow?'#302b91':'#302b9100')
 rect(0,0,w,h,f)
 }else{
 $('playhead').style.width=clock/30*100+'%'
 rect(0,0,w,h,'rgba(5,9,12,'+max(0,1-min(t,6-t)*3)+')')
 }
 handle=requestAnimationFrame(loop)
}
open(seen||matchMedia('(prefers-reduced-motion: reduce)').matches)
})()

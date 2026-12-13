let state;try{state=JSON.parse(localStorage.brine01)}catch{}
let gen=state?.gen||1,record=state?.record||0,rate=state?.rate??.34,historyList=state?.historyList||[],pop,time,follow=-1,pin=-1,paused=false,auto=true,duration=24,timer,acc=0
course=state?.course??0
let logs=state?.logs||{}
function save(){logs[course]={record,historyList};try{localStorage.brine01=JSON.stringify({dna:pop.map(p=>p.d),gen,record,rate,historyList,course,logs})}catch{}}
function rank(){return [...pop].sort((a,b)=>b.score-a.score)}
function toast(str){$('toast').textContent=str;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2000)}
function graph(){
 let c=$('history').getContext('2d');c.clearRect(0,0,480,120)
 c.fillStyle='#4148a5';for(let i=0;i<4;i++)c.fillRect(0,118-38*i,480,2)
 let a=historyList.slice(-36),w=480/max(a.length,12)
 a.forEach((v,i)=>{let h=112*v/max(1,...a);c.fillStyle=i===a.length-1?'#ffe38d':'#9aabff';c.fillRect(i*w,118-h,w-4,h)})
 $('result').textContent=a.length?'Last heat    '+a.at(-1).toFixed(2)+' m':'Waiting for first heat'
}
function load(dna){
 pop=dna.map(spawn);focusX=focusY=focusZ=time=0;follow=pin=-1
 $('population').replaceChildren();$('gen').textContent=String(gen).padStart(3,'0')
 pop.forEach(p=>{
 p.z=3-p.i*1.5;skin(p)
 let btn=p.btn=document.createElement('button');btn.className='sample'
 btn.innerHTML='<div class="flex"><span class="dot" style="background:'+p.color+'"></span><b>Lane 0'+(p.i+1)+'</b><span class="push"></span></div><div class="flex sub"><canvas width="166" height="48"></canvas><span class="push"></span></div>'
 btn.onclick=()=>choose(p.i);$('population').append(btn)
 p.trace=btn.querySelector('canvas').getContext('2d');p.samples=[]
 })
 graph();save()
}
function choose(i){follow=follow===i?-1:i;document.querySelector('aside').classList.remove('open');$('leader').textContent=follow<0?'Auto cam':'Follow 0'+(follow+1)}
function breed(){
 let r=rank(),a=r[0],b=pin<0||pin===a.i?r[1]:pop[pin]
 record=max(record,a.score);historyList.push(a.score);historyList=historyList.slice(-36);gen++
 toast('0'+(a.i+1)+' led at '+a.score.toFixed(2)+' m  /  Gen '+gen)
 load([a.d,b.d,offspring(a.d,b.d,rate),offspring(a.d,a.d,rate),offspring(b.d,r[2].d,rate*1.28)])
 $('leader').textContent='Auto cam'
}
function pause(v){paused=v;$('pause').innerHTML='<svg viewBox="0 0 24 24" style="fill:currentColor"><path d="'+(v?'M6 3L21 12 6 21Z':'M6 5h3v14H6zM15 5h3v14h-3z')+'"/></svg>'}
function panel(title,html){$('modal').className='';$('title').textContent=title;$('copy').innerHTML=html;$('modal').showModal()}
$('help').onclick=()=>panel('How it works','<p>Five irregular pickles vibrate on a steel test bed. Their internal oscillators shake the body. Friction at the contact points turns that motion into sliding, hopping and tumbling.</p><p>Each specimen checks its own speed about once a second. When progress drops it tries a different pattern. Watch the waveforms for steady, pulse, scatter, sweep and doublet.</p><p>The farthest two survive each 24-second heat. Three offspring mix shape, frequency, amplitude, grip, vibration angle and switching strategy. Select a specimen to follow it. Evolution lets you preserve a favorite for one heat.</p><p>F1 pauses · F3 changes course · F5 opens evolution · F7 breeds · M toggles buzz · Space pauses · B breeds · Drag to orbit · Scroll to zoom · View button resets zoom after cycling angles.</p>')
$('tune').onclick=()=>{
 panel('Evolution','<p>Survivors pass their traits to the next heat. A pinned specimen takes the second slot unless it already won.</p><p>Mutation <input id="mutation" type="range" min="0" max="90" value="'+Math.round(rate*100)+'"> <span id="pct">'+Math.round(rate*100)+'%</span></p><p><label><input type="checkbox" id="auto" '+(auto?'checked':'')+'> Breed automatically</label></p><p>Keep <select id="pin"><option value="-1">Top two</option>'+pop.map(p=>'<option value="'+p.i+'">Lane 0'+(p.i+1)+'</option>').join('')+'</select></p><div style="line-height:2">'+rank().map(p=>'0'+(p.i+1)+'　'+p.score.toFixed(2)+' m　'+p.f.toFixed(1)+' Hz　'+p.changes+(p.changes===1?' switch':' switches')).join('<br>')+'</div><p class="flex"><button id="new">Reset population</button><button class="push" id="done">Done</button></p>')
 $('mutation').oninput=e=>{rate=e.target.value/100;$('pct').textContent=e.target.value+'%';save()}
 $('pin').value=pin;$('pin').onchange=e=>pin=+e.target.value
 $('auto').onchange=e=>auto=e.target.checked
 $('new').onclick=()=>{if($('new').textContent==='Reset population'){$('new').textContent='Confirm reset?';return}
 gen=1;record=0;historyList=[];load(Array.from({length:5},(_,i)=>fresh(i)));choose(-1);pause(false);$('modal').close()}
 $('done').onclick=()=>$('modal').close()
}
$('pause').onclick=()=>{if(time>=duration)breed();pause(!paused)}
$('next').onclick=()=>{breed();pause(false)}
$('monitor').onclick=()=>document.querySelector('aside').classList.toggle('open')
$('leader').onclick=()=>{choose(-1);zoom=1;pitch=.57;yaw=-.22}
let view=0
$('view').onclick=()=>{view=(view+1)%3;pitch=[.57,.86,.34][view];yaw=[-.22,.36,-.65][view];zoom=1;$('view').textContent=['Orbit ↗','High ↗','Low ↗'][view]}
let drag
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,pitch]}
canvas.onpointermove=e=>{if(!drag)return;yaw=limit(drag[2]+(e.clientX-drag[0])*.006,-1.08,1.08);pitch=limit(drag[3]+(e.clientY-drag[1])*.005,.23,1.19)}
canvas.onpointerup=e=>{if(drag&&hypot(e.clientX-drag[0],e.clientY-drag[1])<6){
 let r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height
 let p=pop.find(o=>o.screen&&hypot(x-o.screen[0],y-o.screen[1])<unit*.68);if(p)choose(p.i)
 }drag=null}
canvas.onpointercancel=()=>drag=null
canvas.onwheel=e=>{e.preventDefault();zoom=limit(zoom*Math.exp(-e.deltaY*.001),.5,2.9)}
onkeydown=e=>{if(!$("opening").hidden)return;if($('modal').open||e.repeat||e.target.tagName==='SELECT')return;if(e.key===' '||e.key==='b'){e.preventDefault();$(e.key===' '?'pause':'next').click()}}
function telemetry(p,leader){
 let [a,b]=p.btn.querySelectorAll('.push')
 a.textContent=p.score.toFixed(2)+' m';b.textContent=modes[p.m]
 b.style.color=p.age-p.last<.8&&p.changes?'#ffa845':''
 p.btn.classList.toggle('picked',p===leader)
 let t=p.trace;t.clearRect(0,0,166,48);t.strokeStyle=p.color;t.lineWidth=2.2;t.beginPath()
 p.samples.forEach((v,i)=>t.lineTo(166-(p.samples.length-i)*2,24-400*v));t.stroke()
}
addEventListener('pagehide',save);let last=performance.now(),frameId=0
function frame(now){
 let delta=min(.12,(now-last)/1000);last=now
 if(!$("opening").hidden){requestAnimationFrame(frame);return}
 let run=!paused&&!$('modal').open,speed=+$('speed').value
 if(run){
 acc+=delta*speed
 while(acc>=dt){
 for(let p of pop){step(p);if(frameId%3===0){p.samples.push(p.dy);if(p.samples.length>82)p.samples.shift()}}
 frameId++;time+=dt;acc-=dt
 if(time>=duration){if(auto)breed();else{pause(true);acc=0;toast('Heat complete · Breed to continue');break}}
 }}
 let leader=rank()[0],target=follow<0?leader:pop[follow]
 record=max(leader.score,record);playBuzz(run,target)
 let f=1-Math.exp(-delta*9*speed)
 let [ax,ay]=course===5?rail(target.x,target.y):[target.x,max(terrain(target.x),target.y-1.1)]
 if(course===5)ay=ay*.46+radius*.54
 focusX+=(ax-focusX)*f;focusY+=(ay-focusY)*f;focusZ+=((follow<0?.21:1)*target.z-focusZ)*f
 $('record').textContent=record.toFixed(2)+' m';$('time').textContent=max(0,duration-time).toFixed(1)+'s';$('progress').style.width=time/duration*100+'%'
 $('live').textContent=run?'● Live':'Paused'
 $('note').textContent=(follow<0?'LEAD ':'CAM ')+'0'+(target.i+1)+'  /  '+modes[target.m].toUpperCase()
 for(let p of pop){p.screen=null;telemetry(p,target)}
 draw(pop,target,follow)
 requestAnimationFrame(frame)
}
function syncCourse(){
 for(let id of ['course','menuCourse'])$(id).innerHTML='<span>Course</span> '+courses[course][0]+' ▾'
 $('saved').textContent='GEN '+String(gen).padStart(3,'0')+'   /   RECORD '+record.toFixed(2)+' m'
}
function selectCourse(i){
 if(i!==course){
 save();course=i;record=logs[i]?.record||0;historyList=logs[i]?.historyList||[]
 let dna=pop.map(p=>p.d)
 load(dna);acc=0;pause(false);$('leader').click();syncCourse()
 if(!$('opening').hidden)$('begin').innerHTML='Start trial <span>→</span>'
 }
 $('modal').close()
}
function coursesPanel(){
 save()
 panel('Course selector','<p>Switching courses restarts this heat with the same five pickles. Each course keeps its own record.</p><div id="maplist"></div>')
 $('modal').className='maps'
 courses.forEach(([title,diff,desc,col],i)=>{
 let b=document.createElement('button')
 b.className='route';b.style.setProperty('--ink',col)
 b.setAttribute('aria-pressed',i===course)
 b.innerHTML='<canvas width="300" height="116"></canvas><div><div class="flex"><b>'+title+'</b><small class="push">'+diff+'</small></div><div class="desc">'+desc+'</div><small>'+(i===course?'Selected   /   ':'')+'Record '+(logs[i]?.record||0).toFixed(2)+' m</small></div>'
 let c=b.firstChild.getContext('2d')
 c.fillStyle='#101716';c.fillRect(0,0,300,116)
 c.fillStyle='#27332e';for(let x=0;x<=300;x+=20)c.fillRect(x,0,1,116)
 for(let y=0;y<116;y+=20)c.fillRect(0,y,300,1)
 c.strokeStyle=col;c.lineWidth=4;c.beginPath()
 let pts=Array.from({length:601},(_,j)=>i===5?rail(j*.08):[j*.05,terrain(j*.05,i)])
 let lo=min(...pts.map(p=>p[1])),hi=max(...pts.map(p=>p[1]))
 for(let [x,y] of pts)c.lineTo(8+x*284/pts.at(-1)[0],hi===lo?58:98-80*(y-lo)/(hi-lo))
 c.stroke();b.onclick=()=>selectCourse(i);$('maplist').append(b)
 })
}
$('course').onclick=$('menuCourse').onclick=coursesPanel
syncCourse()
load(state?.dna||Array.from({length:5},(_,i)=>fresh(i)));pause(false);requestAnimationFrame(frame)

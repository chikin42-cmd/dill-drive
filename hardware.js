// Block lettering for the title screen
const glyph={D:[30,27,27,27,27,27,30],I:[15,6,6,6,6,6,15],L:[24,24,24,24,24,24,31],R:[30,27,27,30,28,30,27],V:[27,27,27,27,27,14,4],E:[31,24,24,30,24,24,31]}
let logo=''
for(let [j,str] of ['DILL','DRIVE'].entries()){
 let path='',x=0
 for(let letter of str){
 glyph[letter].forEach((row,y)=>{for(let i=0;i<5;i++)if(row&(16>>i))path+='M'+(x+i)+' '+y+'h1v1h-1Z'})
 x+=6
 }
 logo+='<svg viewBox="0 0 '+x+' 8" aria-hidden="true"><path transform="translate(.55 .68)" fill="#151454" d="'+path+'"/><path fill="'+(j?'#ffd27d':'#f6f0ce')+'" d="'+path+'"/></svg>'
}
$('wordmark').innerHTML=logo
const fn=['F1','F3','F5','F7']
function keysFor(menu){
 let labels=menu?['Run','Course','Help','Intro']:['Skip','Music']
 let ids=menu?['begin','menuCourse','manual','replay']:['skip','audio']
 $('functionKeys').replaceChildren()
 labels.forEach((label,i)=>{
 let button=document.createElement('button')
 button.innerHTML='<b>'+fn[i]+'</b>'+label
 button.onclick=()=>$(ids[i]).click()
 $('functionKeys').append(button)
 })
}
addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||$('modal').open)return
 let n=fn.indexOf(e.key)
 if(n>=0){
 e.preventDefault()
 let button=$('opening').hidden?$(['pause','course','tune','next'][n]):$('functionKeys').children[n]
 button?.click()
 }
 if(e.key.toLowerCase()==='m')$('buzz').click()
})
let ac,master,voices=[],buzzOn=true
try{buzzOn=localStorage.ddBuzz!=='off'}catch{}
function indicate(){
 for(let id of ['buzz','menuBuzz']){
 let b=$(id);b.setAttribute('aria-pressed',buzzOn)
 b.title='Pickle vibration sound (M)';b.textContent='Buzz '+(buzzOn?'on':'off')
 }
}
indicate()
function enableAudio(){
 if(!buzzOn||!window.AudioContext)return
 if(ac){if(ac.state==='suspended')ac.resume();return}
 ac=new AudioContext();master=ac.createGain();master.gain.value=0;master.connect(ac.destination)
 for(let i=0;i<5;i++){
 let osc=ac.createOscillator(),amp=ac.createGain(),tone=ac.createBiquadFilter(),pan=ac.createStereoPanner()
 osc.type='sawtooth';tone.type='lowpass';tone.frequency.value=510
 pan.pan.value=(i-2)*.23;amp.gain.value=0
 osc.connect(tone).connect(amp).connect(pan).connect(master);osc.start()
 voices.push({osc,amp,tone})
 }
}
function silence(){if(ac)master.gain.setTargetAtTime(0,ac.currentTime,.013)}
function playBuzz(run,target){
 if(!ac||!buzzOn)return
 if(!run||document.hidden){silence();return}
 let now=ac.currentTime
 master.gain.setTargetAtTime(.48,now,.035)
 pop.forEach((p,i)=>{
 let {osc,amp,tone}=voices[i],touch=p.age-(p.contact??-1)<.045
 let strength=min(1.5,(p.strength||0)/.026)
 osc.frequency.setTargetAtTime(48+5.8*(p.hz||p.f)+3*sin(p.phase),now,.018)
 tone.frequency.setTargetAtTime((touch?550:205)+strength*135,now,.025)
 amp.gain.setTargetAtTime(strength*(touch?1:.32)*(target===p?.115:.021),now,.016)
 })
}
document.addEventListener('visibilitychange',silence)
$('buzz').onclick=$('menuBuzz').onclick=()=>{
 buzzOn=!buzzOn;indicate()
 try{localStorage.ddBuzz=buzzOn?'on':'off'}catch{}
 if(buzzOn)enableAudio();else silence()
}

function readDisk(text){
 let data=JSON.parse(text)
 const valid=n=>Number.isFinite(n)&&n>=0&&n<1e8
 if(data.format!=='DD64'||!Number.isSafeInteger(data.gen)||data.gen<1||!Number.isInteger(data.course)||!courses[data.course]||!valid(data.rate)||data.rate>.9||!Array.isArray(data.dna)||data.dna.length!==5||!data.dna.every(d=>Array.isArray(d)&&d.length===20&&d.every(v=>valid(v)&&v<1)))throw Error('Invalid save')
 let records={}
 for(let i=0;i<courses.length;i++){
 let r=data.logs[i]
 if(!r)continue
 if(!valid(r.record)||!Array.isArray(r.historyList)||r.historyList.length>36||!r.historyList.every(valid))throw Error('Invalid scores')
 records[i]={record:r.record,historyList:r.historyList}
 }
 if(!records[data.course])throw Error('Missing course')
 return {...data,logs:records}
}
$('disk').onclick=()=>{
 panel('1541 • Save / Load','<p>Copy your five pickles, generation, mutation setting and course records to another computer. A loaded heat starts at zero seconds.</p><button id="exportSave">Save to file</button><p>Load a Dill Drive save file</p><input type="file" accept=".json" id="importSave"><p id="diskInfo" role="status"></p><button id="confirmSave" hidden>Replace current progress</button>')
 let pending
 $('exportSave').onclick=()=>{
 save()
 let blob=new Blob([JSON.stringify({format:'DD64',dna:pop.map(p=>p.d),gen,course,rate,logs})],{type:'application/json'})
 let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='DillDrive-Gen'+gen+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
 $('importSave').onchange=async e=>{
 let file=e.target.files[0],btn=$('confirmSave'),msg=$('diskInfo')
 pending=null;btn.hidden=true
 if(!file)return
 try{
 if(file.size>50000)throw Error()
 let data=readDisk(await file.text())
 if(e.target.files[0]!==file)return
 pending=data;msg.textContent='Generation '+data.gen+' / '+courses[data.course][0]+'. Loading replaces the current population and records.';btn.hidden=false
 }catch{msg.textContent='This file is not a valid Dill Drive save.'}
 }
 $('confirmSave').onclick=()=>{
 if(!pending)return
 ;({gen,course,rate,logs}=pending);({record,historyList}=logs[course])
 load(pending.dna);acc=0;pause(false);$('leader').click();syncCourse()
 $('begin').innerHTML='Continue trial <span>→</span>';$('modal').close()
 }
}

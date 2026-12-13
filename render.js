// Orthographic software renderer. The surface is the depth-buffered union of
// the collision lobes and hundreds of small skin nodules in local coordinates.
const $=s=>document.getElementById(s),canvas=$('track'),g=canvas.getContext('2d')
let W,H,zoom=1,pitch=.57,yaw=-.22,unit,cx,cy,sy,sp,cp,focusX=0,focusY=0,focusZ=0
function resize(){let ratio=min(1.6,devicePixelRatio);W=canvas.width=canvas.clientWidth*ratio;H=canvas.height=canvas.clientHeight*ratio}
onresize=resize;resize()
function project(x,y,z){
 x-=focusX;y-=focusY;z-=focusZ
 return [W*.5+unit*(x*cy+z*sy),H*.53+unit*((z*cy-x*sy)*sp-y*cp)]
}
function rgb(h){
 let f=n=>{let k=(n+h*12)%12;return 123-93*limit(min(k-3,9-k),-1,1)}
 return [f(0),f(8),f(4)]
}
function skin(p){
 let rnd=rng(floor(p.d[3]*98767))
 p.hue=rgb(p.d[9]);p.color='hsl('+p.d[9]*360+' 76% 64%)'
 p.surface=p.nodes.map(n=>({...n,z:0}))
 for(let i=1;i<p.nodes.length;i++){
 let a=p.nodes[i-1],b=p.nodes[i];p.surface.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2,r:(a.r+b.r)/2,z:0})
 }
 for(let j=0;j<380;j++){
 let n=p.nodes[floor(rnd()*25)],a=rnd()*TAU,b=2*rnd()-1,k=sqrt(1-b*b),r=n.r*.978
 p.surface.push({x:n.x+r*b,y:n.y+r*k*sin(a),z:r*k*cos(a),r:(.008+.045*rnd()**3)*(.68+n.r)})
 }
 p.cv=document.createElement('canvas');p.key=''
}
function renderSkin(p){
 let C=cos(p.t),S=sin(p.t),u=min(178,max(55,Math.round(unit))),k=[Math.round(p.t*260),yaw,pitch,u].join()
 if(p.key===k)return
 p.key=k
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
 for(let n of p.surface){
 let x=n.x*C-n.y*S,y=n.y*C+n.x*S,z=n.z*cy-x*sy
 n.X=u*(x*cy+n.z*sy);n.Y=u*(z*sp-y*cp);n.Z=u*(z*cp+y*sp);n.R=n.r*u
 left=min(left,n.X-n.R);right=max(right,n.X+n.R);top=min(top,n.Y-n.R);bottom=max(bottom,n.Y+n.R)
 }
 left=floor(left)-2;top=floor(top)-2;p.l=left/u;p.top=top/u;p.scale=unit/u
 let w=Math.ceil(right-left)+3,h=Math.ceil(bottom-top)+3
 let D=new Float32Array(w*h).fill(-9999),ctx=p.cv.getContext('2d'),im=ctx.createImageData(w,h),data=im.data
 for(let n of p.surface){
 let X=n.X-left,Y=n.Y-top,R=n.R
 for(let y=Math.ceil(Y-R);y<=Y+R;y++){
 let a=R*R-(y-Y)**2,b=sqrt(a)
 for(let x=Math.ceil(X-b);x<=X+b;x++){let j=y*w+x;D[j]=max(D[j],n.Z+sqrt(max(0,a-(x-X)**2)))}
 }}
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
 let j=y*w+x,z=D[j];if(z<-9000)continue
 let nx=limit((D[j-1]-D[j+1])*.5,-4,4),ny=limit((D[j-w]-D[j+w])*.5,-4,4)
 let inv=1/sqrt(1+nx*nx+ny*ny)
 let diffuse=max(0,(.46-.47*nx-.75*ny)*inv)
 let shine=max(0,(.854-.22*nx-.47*ny)*inv)**38*185+max(0,(.68+.69*nx-.24*ny)*inv)**24*62

 let light=.23+.91*diffuse,edge=36*(1-inv)**2
 for(let c=0;c<3;c++)data[4*j+c]=p.hue[c]*light+shine+edge+c*3
 data[4*j+3]=255
 }
 p.cv.width=w;p.cv.height=h;ctx.putImageData(im,0,0)
}
function poly(col,...points){g.beginPath();for(let p of points)g.lineTo(...p);g.closePath();g.fillStyle=col;g.fill()}
function line(col,w,...points){g.beginPath();for(let p of points)g.lineTo(...p);g.strokeStyle=col;g.lineWidth=w;g.stroke()}
function label(txt,x,y,color,size){g.fillStyle=color;g.font='bold '+size+'px monospace';g.textAlign='center';g.fillText(txt,x,y)}
function loopBed(tracked){
 const ink=courses[5][3],r=floor((tracked.x-3)/period)
 for(let n=max(0,r-2);n<=r+3;n++){
 let a=3+7*n
 for(let j=0;j<32;j++){
 let t=j*TAU/32,u=(j+1)*TAU/32
 let rim=(ang,r)=>project(a+r*sin(ang),radius-r*cos(ang),-4.25)
 let inner=radius+.18,outer=radius+.49
 poly(j%2?'#1d2930':'#202d34',rim(t,inner),rim(t,outer),rim(u,outer),rim(u,inner))
 line('#465057',2,rim(t,outer),rim(u,outer))
 if(j%4===0)line(ink,3,rim(t,inner),rim(t,outer))
 }
 for(let side of [-1,1]){
 let x=a+side*(radius+.27)
 line('#26313a',unit*.15,project(x,-3,-4),project(x,radius,-4))
 line('#566070',unit*.025,project(x,-3,-4),project(x,radius,-4))
 }
 let [sx,sy]=project(a,radius*2+.38,-3.5)
 label('TURN '+String(n+1).padStart(2,'0'),sx,sy,ink,max(12,unit*.18))
 }
 for(let lane=4;lane>=0;lane--){
 let z=3-lane*1.5,points=[]
 for(let n=max(0,r-2);n<=r+3;n++){
 let a=3+7*n
 points.push(project(a-(n?7:45),0,z))
 for(let k=1;k<7;k++)line('#68747e',2,project(a-k,0,z-.32),project(a-k,0,z+.32))
 for(let j=0;j<=96;j++){
 let t=j*TAU/96,x=a+radius*sin(t),y=radius*(1-cos(t))
 points.push(project(x,y,z))
 if(j%6===0)line(lane===tracked.i?'#a998c9':'#535c67',max(2,unit*.045),project(x,y,z-.38),project(x,y,z+.38))
 }}
 line('#11151b',unit*.19,...points)
 line(lane===tracked.i?'#62587c':'#323742',unit*.13,...points)
 line(lane===tracked.i?ink:'#776c98',max(1,unit*.022),...points)
 }
}
function draw(pop,tracked,chosen){
 cy=cos(yaw);sy=sin(yaw);sp=sin(pitch);cp=cos(pitch)
 unit=min(W/(W<H?5.3:8.7),H/(7.7*sp+2.35))*zoom
 const loop=course===5,ink=courses[course][3]
 if(loop)unit*=.72
 if(course===4||course===3)unit*=.85
 let labels=[];let L=floor(focusX-W/unit-8),R=floor(focusX+W/unit+9)
 g.fillStyle='#0b1013';g.fillRect(0,0,W,H)
 if(loop)loopBed(tracked);else{
 for(let j=L;j<R;j++){
 let [x,y]=project(j,terrain(j),-4.4);line('#20272a',2,[x,0],[x,y])
 if(j%4===0){g.fillStyle='#596665';g.fillRect(x,0,unit*.028,y);g.fillStyle=ink;g.fillRect(x,y-unit*.68,unit*.028,unit*.38)}
 }
 function pt(x,z,off=0){return project(x,terrain(x)+off,z)}
 function ribbon(z,z2,color,off=0,off2=off){
 let path=[];for(let i=L*10;i<=R*10;i++)path.push(pt(i/10,z,off))
 for(let i=R*10;i>=L*10;i--)path.push(pt(i/10,z2,off2))
 poly(color,...path)
 }
 let metal=g.createLinearGradient(0,0,0,H)
 metal.addColorStop(0,'#1c282f');metal.addColorStop(.46,'#434f55');metal.addColorStop(1,'#202a30')
 ribbon(-4.06,4.06,metal)
 ribbon(-4.06,-3.88,'#1d2529');ribbon(4.06,4.06,'#242a2e',0,-.31)
 ribbon(3.88,4.06,'#1b2023');ribbon(3.83,3.88,ink)
 ribbon(-3.88,-3.83,ink)
 for(let j=0;j<5;j++){
 let z=3-j*1.5
 ribbon(z-.74,z+.74,j%2?'#131d2340':'#a9c7cd09')
 ribbon(z+.73,z+.747,'#141b20');ribbon(z+.747,z+.76,'#788488')
 }
 for(let i=L;i<R;i++){
 line('#c7dbdc22',1,pt(i,-3.8),pt(i,3.8))
 for(let j=0;j<10;j++)for(let s of [-1,1])line('#e4e9de99',1.4,pt(i+j*.1,s*3.77),pt(i+j*.1,s*(j?3.69:3.48)))
 if(i%2===0){let [x,y]=pt(i,-4.18,.08);label(i+' m',x,y,'#c3c9c5',max(12,unit*.14))}
 if(i%4===0)for(let j=0;j<6;j++){let a=i+j*.14;poly(ink,pt(a,3.89),pt(a+.064,3.89),pt(a+.15,4.04),pt(a+.086,4.04))}
 }
 if(L<0&&R>0)line('#ffad50',2,pt(0,-3.8),pt(0,3.8))
 }
 for(let p of [...pop].sort((a,b)=>(a.z-b.z)*cy-(a.x-b.x)*sy)){
 let [wx,wy]=loop?rail(p.x+p.dx,p.y+p.dy):[p.x+p.dx,p.y+p.dy]
 let [X,Y]=project(wx,wy,p.z)
 if(X<-2*unit||X>W+2*unit)continue
 if(!loop)for(let n of p.nodes.filter((_,i)=>i%2===0)){
 let x=p.x+n.x*cos(p.t)-n.y*sin(p.t),[sx,sz]=project(x,terrain(x),p.z)
 g.beginPath();g.ellipse(sx,sz,n.r*unit*1.26,n.r*unit*sp,0,0,TAU);g.fillStyle='#05070955';g.fill()
 }
 let original=p.t
 if(loop)p.t+=loopAngle(p.x)
 renderSkin(p);p.t=original;g.drawImage(p.cv,X+p.l*unit,Y+p.top*unit,p.cv.width*p.scale,p.cv.height*p.scale)
 let h=max(12,min(21,W*.016)),y=Y+p.top*unit-9
 let txt='0'+(p.i+1)+(p.age-p.last<.85&&p.changes?' / '+modes[p.m].toUpperCase():'')
 p.screen=[X,Y]
 labels.push({txt,X,y,p,h})
 }
 let used=[]
 for(let {txt,X,y,p,h} of labels.sort((a,b)=>(b.p===tracked)-(a.p===tracked))){
 let w=txt.length*.63*h+12
 X=limit(X,w/2+2,W-w/2-2);y=limit(y,h+9,H-9)
 for(let n=0;n<6&&used.some(([a,b,c])=>abs(a-X)<(w+c)/2+4&&abs(b-y)<h+10);n++)y+=y<2*h+20?h+12:-h-12
 used.push([X,y,w])
 g.fillStyle='#0e1215e6';g.fillRect(X-w/2,y-h-3,w,h+8)
 label(txt,X,y,p===tracked?'#ffb45c':p.color,h)
 }
 let fade=g.createLinearGradient(0,0,0,H);fade.addColorStop(0,'#070a0d9c');fade.addColorStop(.16,'#0000');fade.addColorStop(.87,'#0000');fade.addColorStop(1,'#070a0d9c');g.fillStyle=fade;g.fillRect(0,0,W,H)
}

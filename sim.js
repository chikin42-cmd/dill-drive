const {PI,sin,cos,sqrt,abs,min,max,hypot,random,floor}=Math,TAU=PI*2,dt=1/360,limit=(x,a=0,b=1)=>max(a,min(b,x))
const modes=['Steady','Pulse','Scatter','Sweep','Doublet']
let course=0
const courses=[
 ['Packing Line','Standard','The original rolling steel bed. Ridges get taller as you go.','#ffad54'],
 ['Speed Table','Easy','Polished flat steel. Tune for pure speed over 24 seconds.','#99ddba'],
 ['Drain Chute','Fast','A long downhill slide with launch lips and landing bowls.','#81d5ef'],
 ['Tin Teeth','Hard','Climb a staircase of uneven corrugations. Short, sharp ramps punish bad timing.','#e8ce69'],
 ['Mount Dill','Extreme','Scale a chain of giant hills. The higher you get, the steeper the next climb.','#ff825e'],
 ['Vacuum Loop','Extreme','Suction holds you to a vertical rail. Vibrate uphill against gravity, then ride the drop. Distance follows the rail.','#c6a4ff']
]
const radius=2.36,turn=TAU*radius,period=turn+7
function loopAngle(x){return x<3?0:min(TAU,((x-3)%period)/radius)}
function rail(x,y=0){
 if(x<3)return [x,y]
 let n=floor((x-3)/period),d=x-3-n*period,t=min(TAU,d/radius)
 return [3+n*7+(radius-y)*sin(t)+max(0,d-turn),radius-(radius-y)*cos(t)]
}
function terrain(x,id=course){
 let u=max(0,x-2)
 if(id===1||id===5)return 0
 if(id===2)return -.34*u+.24*(1-cos(u*1.8))+.075*(1-cos(u*3.6))
 if(id===3)return .13*u+(.16+.012*min(20,u))*(1-cos(2.7*u+.4*sin(2*u)))+.046*(1-cos(7.4*u))
 if(id===4)return (.93+min(1.65,u*.06))*(1-cos(.56*u))+.06*u+.055*(1-cos(3*u))

 let a=max(0,x-3),b=max(0,x-9),c=max(0,x-17)
 return .068*(1-cos(a*3))+.112*(1-cos(b*4.3))+.092*(1-cos(c*7))+b*.038+.19*(1-cos(b*1.7))
}
function rng(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
function fresh(i){
 let d=Array.from({length:20},random);d[0]=[.7,.47,.93,.52,.78][i];d[1]=[.94,.13,.58,.8,.18][i];d[2]=[.4,.93,.08,.25,.79][i];d[9]=[.29,.043,.72,.49,.94][i];d[10]=(i+.2)/5;return d
}
function shape(d){
 let nodes=[],mass=0,X=0,Y=0,I=0
 for(let i=0;i<=24;i++){
 let t=i/12-1,x=t*(.49+.59*d[0]),y=(d[1]-.5)*1.39*t*t+(d[2]-.5)*.45*sin(t*3.9)+.17*(d[3]-.5)*cos(7*t)
 let r=.165+.14*d[4]+.17*(d[5]-.5)*t+.096*sin(5*t+TAU*d[6])+.042*cos(10*t+TAU*d[7])
 r=max(.105,r);let m=r*r;X+=x*m;Y+=y*m;mass+=m;nodes.push({x,y,r})
 }
 for(let n of nodes){n.x-=X/mass;n.y-=Y/mass;I+=n.r**2*(n.x**2+n.y**2+.4*n.r**2)}
 return {nodes,I:I/mass}
}
function spawn(d,i){
 let {nodes,I}=shape(d),order=[0,1,2,3,4].sort((a,b)=>d[14+a]-d[14+b]),m=floor(d[10]*5)
 return {d,i,nodes,I,x:0,y:max(...nodes.map(n=>n.r-n.y))+.02,v:0,u:0,o:0,t:0,phase:0,f:9+d[8]*17,A:.013+d[11]*.023,axis:.41+d[12]*.87,mu:.52+d[13]*.67,order:[m,...order.filter(k=>k!==m)],m,age:0,trial:0,anchor:0,score:0,changes:0,last:0,rand:rng(floor(d[19]*1e9)),noise:1,dx:0,dy:0,peak:0}
}
function step(p,id=course){
 p.age+=dt;p.trial+=dt
 if(p.trial>.72+p.d[19]*.53){
 let speed=(p.x-p.anchor)/p.trial
 if(speed<max(.105,p.peak*.52)||p.x<p.score-.14){
 p.m=p.order[++p.changes%5];p.last=p.age;p.peak*=.62
 }
 p.peak=max(p.peak*.87,speed);p.anchor=p.x;p.trial=0
 }
 let a=p.age,m=p.m
 if(floor(a*15)!==floor((a-dt)*15))p.noise=.22+p.rand()*1.12
 let amp=p.A*[1,(a*4%1)<.47?1.48:.09,p.noise,1,.77+.57*cos(a*31)][m]
 let f=p.f*(m===3?1+.4*sin(a*8):m===2?.7+.45*p.noise:1)
 p.hz=f;p.strength=amp;p.phase+=TAU*dt*f
 // Oscillating housing relative to the center of mass. Only ground impulses move the center horizontally.
 let c=cos(p.t),s=sin(p.t),q=amp*sin(p.phase),w=amp*.21*cos(p.phase)
 let dx=q*cos(p.axis+p.t)-w*sin(p.axis+p.t),dy=q*sin(p.axis+p.t)+w*cos(p.axis+p.t)
 let vx=(dx-p.dx)/dt,vy=(dy-p.dy)/dt;p.dx=dx;p.dy=dy
 if(id===5){
 // Local rail coordinates. Suction supplies normal load even when inverted.
 let angle=loopAngle(p.x)
 p.v-=5.1*sin(angle)*dt
 p.u-=(9.81+max(0,p.y-.8)*56+2*(1-cos(angle))+(angle>0&&angle<TAU?min(18,p.v*p.v/radius):0))*dt
 }else p.u-=9.81*dt;
 p.o*=.999;p.v*=.99985
 let depth=-1,nx,ny,rx,ry
 for(let n of p.nodes){
 let X=n.x*c-n.y*s+dx,Y=n.y*c+n.x*s+dy,x=p.x+X,h=terrain(x,id),gap=p.y+Y-h
 if(gap>n.r*1.75+.03)continue
 let slope=(terrain(x+.003,id)-h)/.003,inv=1/sqrt(1+slope*slope),pen=n.r-gap*inv
 if(pen>depth){depth=pen;nx=-slope*inv;ny=inv;rx=X-nx*n.r;ry=Y-ny*n.r}
 }
 if(depth>0){
 let rn=rx*ny-ry*nx,rt=-rx*nx-ry*ny
 let vn=(p.v+vx)*nx+(p.u+vy)*ny+rn*p.o
 p.contact=p.age;let J=max(0,(min(.65,depth*65)-vn)/(1+rn*rn/p.I))
 let vt=(p.v+vx)*ny-(p.u+vy)*nx+rt*p.o+J*rn*rt/p.I
 let K=limit(-vt/(1+rt*rt/p.I),-p.mu*J,p.mu*J)
 p.v+=nx*J+ny*K;p.u+=ny*J-nx*K;p.o+=(rn*J+rt*K)/p.I
 p.y+=depth*.45*ny;p.x+=depth*.45*nx
 }
 p.x+=dt*p.v;p.y+=dt*p.u;p.t+=p.o*dt;p.score=max(p.score,p.x)
}
function offspring(a,b,rate){return a.map((x,j)=>{let u=(random()<.5?x:b[j])+(random()-random())*rate;return j===9?(u+1)%1:limit(u,0,.99999)})}

(()=>{
const canvas=document.createElement('canvas');canvas.id='water';canvas.setAttribute('aria-hidden','true');document.body.prepend(canvas);
const c=canvas.getContext('2d'),dock=document.querySelector('nav');

function lens(){const active=dock.querySelector('.active');dock.style.setProperty('--lw',(active?.offsetWidth||0)+'px');if(active)dock.style.setProperty('--lx',active.offsetLeft+'px')}
new MutationObserver(lens).observe(dock,{childList:true,attributes:true,attributeFilter:['hidden']});new ResizeObserver(lens).observe(dock);
function size(){canvas.width=Math.min(innerWidth*1.4,680);canvas.height=Math.round(canvas.width*innerHeight/innerWidth);c.setTransform(canvas.width/390,0,0,canvas.height/844,0,0);lens();paint()}
function paint(){
const dark=document.documentElement.dataset.colorMode==='dark',s=0,w=.48,dx=0,dy=0;
c.clearRect(0,0,390,844);c.globalCompositeOperation=dark?'screen':'multiply';
function pool(cx,cy,rx,ry,angle,color,a){
 c.save();c.translate(cx,cy);c.rotate(angle);c.scale(rx,ry);
 const g=c.createRadialGradient(0,0,0,0,0,1);
 for(const [p,v] of [[0,1],[.22,.86],[.5,.45],[.77,.1],[1,0]])g.addColorStop(p,'rgba('+color+','+v+')');
 c.globalAlpha=a*(dark?1:.86);c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
pool(376+dx,96+28*s,208,149,-.56,'230,156,175',.17);
pool(266+22*w,52+dy,164,183,.3,'166,166,229',.10);
pool(-24+dx,214+36*w,177,237,.36,'127,181,217',.21);
pool(25+30*s,128+dy,164,103,-.45,'180,157,225',.105);
pool(395+dx,577+30*s,163,231,.35,'164,156,223',.19);
pool(324+24*w,736+dy,181,132,-.3,'125,185,209',.13);
pool(-38+dx,738+26*w,234,180,-.28,'221,148,178',.16);
pool(120+18*s,858+dy,236,149,.2,'165,161,221',.14);
}
new MutationObserver(paint).observe(document.documentElement,{attributes:true,attributeFilter:['data-color-mode']});addEventListener('resize',size);size();
})();
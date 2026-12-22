// Fixed-step, mass-weighted circle physics for Mochi Merge. Fruit volume scales
// cubically with radius; a tiny fruit barely displaces a much larger one.
const MochiPhysics=(()=>{
 const dt=1/120,radii=[9,13,17,23,29,36,44,52];
 const inv=f=>1/(f.r*f.r*f.r);
 function fruit(x,y,i,vx=0,vy=0){return {x,y,i,r:radii[i],vx,vy}}
 function bounds(f,w,h){
  if(f.x-f.r<8){f.x=8+f.r;if(f.vx<0)f.vx*=-.13}
  if(f.x+f.r>w-8){f.x=w-8-f.r;if(f.vx>0)f.vx*=-.13}
  if(f.y+f.r>h-8){f.y=h-8-f.r;if(f.vy>0)f.vy*=-.06;f.vx*=.88;if(Math.abs(f.vy)<3)f.vy=0}
 }
 function pair(a,b){
  let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
  if(d>=a.r+b.r)return false;
  const nx=d>1e-6?dx/d:1,ny=d>1e-6?dy/d:0;
  const ia=inv(a),ib=inv(b),sum=ia+ib;
  // Only the light body takes most of the penetration correction.
  const correction=Math.max(0,a.r+b.r-d-.035)*.83/sum;
  a.x-=nx*correction*ia;a.y-=ny*correction*ia;b.x+=nx*correction*ib;b.y+=ny*correction*ib;
  const sep=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
  if(sep<0){
   const j=-1.08*sep/sum;
   a.vx-=j*nx*ia;a.vy-=j*ny*ia;b.vx+=j*nx*ib;b.vy+=j*ny*ib;
   // Tangential friction prevents the pile from behaving like slippery marbles.
   const tx=-ny,ty=nx,rel=(b.vx-a.vx)*tx+(b.vy-a.vy)*ty;
   const fj=Math.max(-j*.35,Math.min(j*.35,-rel/sum));
   a.vx-=fj*tx*ia;a.vy-=fj*ty*ia;b.vx+=fj*tx*ib;b.vy+=fj*ty*ib;
  }
  return true;
 }
 function step(fs,w,h,merged){
  for(const f of fs){f.vy=Math.min(380,f.vy+390*dt);f.x+=f.vx*dt;f.y+=f.vy*dt;f.vx*=.998;bounds(f,w,h)}
  // Several relaxation iterations per substep stabilize heavy stacks.
  for(let pass=0;pass<7;pass++){
   let combined=false;
   outer:for(let i=0;i<fs.length;i++)for(let j=i+1;j<fs.length;j++){
    const a=fs[i],b=fs[j];
    if(Math.hypot(b.x-a.x,b.y-a.y)>=a.r+b.r)continue;
    if(a.i===b.i&&a.i<radii.length-1){
     const k=a.i+1,f=fruit((a.x+b.x)/2,(a.y+b.y)/2,k,(a.vx+b.vx)*.32,(a.vy+b.vy)*.32);
     bounds(f,w,h);fs.splice(j,1);fs.splice(i,1,f);merged(k);combined=true;break outer;
    }
    pair(a,b);
   }
   for(const f of fs)bounds(f,w,h);
   if(combined)continue;
  }
 }
 return {dt,radii,fruit,step,pair};
})();
if(typeof module!=="undefined")module.exports=MochiPhysics;

// Minigame input is scoped to the active run. No in-run finish buttons: a level
// clears automatically at its goal or ends on failure.
function startGame(challenge,token){
 const id=challenge.Game, level=challenge.Level, goal=challenge.Goal, assist=challenge.Assist, expedition=challenge.TrailStage>0;
 const def=games.find(g=>g.id===id),dlg=$("#gameDialog");
 let score=0,ended=false,started=false,raf=0,cleanup=[],last=0;
 const run={id,token,expedition,stop:()=>{ended=true;cancelAnimationFrame(raf);cleanup.forEach(f=>f());cleanup=[]}};
 activeGame=run;
 $("#gameTitle").textContent=def.title;
 $("#gameMode").textContent=expedition?"ARCADE TRAIL · STAGE "+challenge.TrailStage:"LEVEL "+level+" / "+maxLevel;
 $("#gameInfo").innerHTML="<p>"+def.tip+"</p><p class='goal-text'>"+goalDescription(id,goal)+" · "+(assist?creature(challenge.Buddy).Name+" boost +"+assist:"No matching buddy boost")+"</p>";
 $("#score").textContent="0 / "+goal;$("#gameExtra").textContent="";$("#gameArea").innerHTML="";$("#gameResult").innerHTML="";
 $("#gameControls").innerHTML="";
 function on(el,event,fn,opt){el.addEventListener(event,fn,opt);cleanup.push(()=>el.removeEventListener(event,fn,opt))}
 function points(n){
  if(ended)return;
  score+=n;$("#score").textContent=score+" / "+goal;
  if(score>=goal)finish("Level cleared!");
 }
 function extra(s){$("#gameExtra").textContent=s}
 async function finish(message="Run complete!"){
  if(ended)return;run.stop();$("#gameControls").innerHTML="";$("#gameResult").textContent="Saving your run…";
  try{
   let v=await api("finish",{Token:token,Score:score});
   if(v.FirstClear)delete selectedLevels[id];
   $("#gameResult").innerHTML='<h2>'+message+'</h2><p>Score '+score+' / '+goal+' · ✦ +'+v.Reward+' Starbits</p><p>'+v.Message+'</p>'+(v.FirstClear&&level<maxLevel?'<p class="clear-next">Level '+(level+1)+' unlocked!</p>':'');
   $("#gameControls").innerHTML='<button class="primary full-action" id="again">'+(expedition?'Return to trail':v.FirstClear&&level<maxLevel?'Next level ▸':'Play again ▸')+'</button><button class="secondary" id="leave">Back</button>';
   $("#again").onclick=()=>{closeGame();if(expedition)show("expedition");else document.querySelector('[data-game="'+id+'"]').click()};
   $("#leave").onclick=closeGame;render();
  }catch(e){$("#gameResult").textContent="Could not save: "+e.message}
 }
 function canvas(w=320,h=240){
  let c=document.createElement("canvas");c.width=w;c.height=h;
  c.style.width="min(100%, "+(54*w/h)+"dvh)";c.style.margin="0 auto";
  $("#gameArea").append(c);let ctx=c.getContext("2d");ctx.imageSmoothingEnabled=false;return {c,ctx,w,h};
 }
 function loop(fn){function frame(t){if(ended)return;let dt=last?Math.min((t-last)/1000,.05):0;last=t;fn(dt,t/1000);if(!ended)raf=requestAnimationFrame(frame)}raf=requestAnimationFrame(frame)}
 function keyboard(fn){on(window,"keydown",e=>{if(!started||ended||e.repeat)return;if(["Space","ArrowLeft","ArrowRight","Digit1","Digit2","Digit3","Digit4"].includes(e.code)){e.preventDefault();fn(e.code)}})}
 function pos(c,e){let r=c.getBoundingClientRect();return {x:(e.clientX-r.left)*c.width/r.width,y:(e.clientY-r.top)*c.height/r.height}}
 function backdrop(c,w,h,colors=["#b4e3f6","#a1c8ed"]){Art.rect(c,0,0,w,h,colors[0]);for(let i=0;i<7;i++){let x=(i*67)%w,y=12+i%3*20;Art.rect(c,x,y+5,34,7,"#fff8ed");Art.rect(c,x+7,y,20,9,"#fff8ed")}Art.rect(c,0,h-13,w,13,colors[1]);Art.rect(c,0,h-15,w,3,"#fff6d7")}
 function setup(fn){
  const host=id==="Decode"?$("#gameControls"):$("#gameArea");
  const overlay=document.createElement("div");overlay.className=id==="Decode"?"decode-start":"start-overlay";
  overlay.innerHTML='<button class="primary" id="startRun">Start ▸</button>';host.append(overlay);
  $("#startRun").onclick=()=>{started=true;overlay.remove();fn()};
 }
 if(id==="Sky"){
  const {c,ctx,w,h}=canvas();let y=112,v=0,pipes=[],timer=0,rescue=(challenge.RescueCount||0)+Math.floor(assist/12),inv=0;
  const gap=Math.max(51,Math.min(125,101-(level-1)*4.5+assist*1.5)),px=68,rad=10,speed=Math.max(60,76+(level-1)*9-assist*.8);
  let g=creature(challenge.Buddy);
  function flap(){if(started&&!ended)v=-132}
  function paint(){backdrop(ctx,w,h);for(const p of pipes){let top=p.y-gap/2,bottom=p.y+gap/2;for(let [yy,hh] of [[0,top],[bottom,h-bottom-13]]){Art.rect(ctx,p.x,yy,27,hh,"#597aa7");Art.rect(ctx,p.x+3,yy,21,hh,"#82c9d7");Art.rect(ctx,p.x+5,yy,4,hh,"#c6edf3")}Art.rect(ctx,p.x-3,top-5,33,5,"#5477a6");Art.rect(ctx,p.x-3,bottom,33,5,"#5477a6")}ctx.save();ctx.translate(px-19,y-19);ctx.scale(.8,.8);if(inv>0)ctx.globalAlpha=.55;Art.paint(ctx,g);ctx.restore()}
  paint();setup(()=>{on(c,"pointerdown",e=>{if(e.isPrimary)flap()});keyboard(k=>{if(k==="Space")flap()});pipes.push({x:190,y:115,passed:false});v=-55;loop(dt=>{v+=300*dt;y+=v*dt;inv=Math.max(0,inv-dt);timer+=dt;if(timer>Math.max(1.15,1.95-level*.045)){timer=0;pipes.push({x:w+5,y:Math.max(gap/2+10,Math.min(h-25-gap/2,68+Math.random()*96)),passed:false})}
   for(const p of pipes){p.x-=speed*dt;if(!p.passed&&p.x+27<px-rad){p.passed=true;points(4);if(ended)return}}
   pipes=pipes.filter(p=>p.x>-40);let hit=y-rad<0||y+rad>h-14||pipes.some(p=>px+rad>p.x&&px-rad<p.x+27&&(y-rad<p.y-gap/2||y+rad>p.y+gap/2));if(hit&&inv===0){if(rescue){rescue--;inv=1.4;y=Math.max(28,Math.min(h-42,y));v=-40;extra("Rescue! "+rescue+" left")}else{paint();finish("Crash landing!");return}}paint()})});
 }
 if(id==="Stack"){
  const {c,ctx,w,h}=canvas();let width=Math.max(38,96-(level-1)*4+assist*.9),blocks=[{x:(w-width)/2,w:width}],moving={x:0,w:width},dir=1,rescue=(challenge.RescueCount||0)+Math.floor(assist/12),palette=["#a58be8","#fdabc9","#ffd47a","#92dfbe","#92cce8"];
  function paint(){backdrop(ctx,w,h,["#ffe0c4","#dca8ac"]);let visible=blocks.slice(-12);visible.forEach((b,i)=>{let yy=h-29-i*16;Art.rect(ctx,b.x,yy,b.w,16,"#76566f");Art.rect(ctx,b.x+2,yy+2,Math.max(1,b.w-4),12,palette[(i+blocks.length-visible.length)%5]);Art.rect(ctx,b.x+4,yy+2,Math.max(1,b.w-8),3,"#fff6da")});let yy=h-29-visible.length*16;Art.rect(ctx,moving.x,yy,moving.w,16,"#76566f");Art.rect(ctx,moving.x+2,yy+2,Math.max(1,moving.w-4),12,palette[blocks.length%5]);Art.rect(ctx,moving.x+4,yy+2,Math.max(1,moving.w-8),3,"#fff6da")}
  function drop(){if(!started||ended)return;let prev=blocks.at(-1),left=Math.max(prev.x,moving.x),right=Math.min(prev.x+prev.w,moving.x+moving.w),over=right-left;if(over<4){if(rescue){rescue--;moving={x:0,w:prev.w};extra("Rescue! "+rescue+" left");return}finish("Tower toppled!");return}
   const perfect=Math.abs(moving.x-prev.x)<4+assist*.4;if(perfect){left=prev.x;over=prev.w;extra("Perfect!")}else extra("Nice stack");blocks.push({x:left,w:over});moving={x:dir>0?0:w-over,w:over};paint();points(perfect?5:3)}
  paint();setup(()=>{on(c,"pointerdown",e=>{if(e.isPrimary)drop()});keyboard(k=>{if(k==="Space")drop()});loop(dt=>{moving.x+=dir*Math.max(75,94+level*12-assist*1.3+score*.65)*dt;if(moving.x<=0){moving.x=0;dir=1}if(moving.x+moving.w>=w){moving.x=w-moving.w;dir=-1}paint()})});
 }
 if(id==="Merge"){
  const {c,ctx,w,h}=canvas(220-Math.min(24,(level-1)*2),260);let fruits=[],next=0,aim=w/2,cool=0,overflow=0,accumulator=0,gesture=null;
  const radii=MochiPhysics.radii,overflowLimit=1.55+assist*.08+(challenge.TimeRelics||0)*1.2;
  function aimAt(x){let r=radii[next];aim=Math.max(r+8,Math.min(w-r-8,x))}
  function drop(){if(!started||ended||cool>0)return;aimAt(aim);fruits.push(MochiPhysics.fruit(aim,27,next));next=Math.floor(Math.random()*3);aimAt(aim);cool=.24}
  function paint(){Art.rect(ctx,0,0,w,h,"#fff0bd");Art.rect(ctx,5,42,w-10,h-49,"#f8db91");Art.rect(ctx,4,42,4,h-42,"#a77c6b");Art.rect(ctx,w-8,42,4,h-42,"#a77c6b");Art.rect(ctx,4,h-8,w-8,8,"#a77c6b");for(let x=8;x<w-8;x+=12)Art.rect(ctx,x,56,6,2,overflow>.3?"#d45a74":"#d98e9b");for(let y=42;y<h-8;y+=8)Art.rect(ctx,aim,y,1,3,"#fff7d699");Art.fruit(ctx,aim,23,radii[next],next);for(let f of fruits)Art.fruit(ctx,f.x,f.y,f.r,f.i)}
  paint();setup(()=>{
   
   on(c,"pointerdown",e=>{if(!e.isPrimary||e.button!==0)return;aimAt(pos(c,e).x);gesture={id:e.pointerId,x:e.clientX,y:e.clientY,at:performance.now(),moved:false};c.setPointerCapture(e.pointerId)});
   on(c,"pointermove",e=>{if(gesture&&gesture.id!==e.pointerId)return;if(!gesture&&e.pointerType!=="mouse")return;aimAt(pos(c,e).x);if(gesture&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>8)gesture.moved=true});
   on(c,"pointerup",e=>{if(!gesture||gesture.id!==e.pointerId)return;aimAt(pos(c,e).x);let tap=!gesture.moved&&performance.now()-gesture.at<260&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)<=8;gesture=null;if(tap)drop()});
   on(c,"pointercancel",()=>gesture=null);on(c,"lostpointercapture",()=>gesture=null);
   keyboard(k=>{if(k==="ArrowLeft")aimAt(aim-12);if(k==="ArrowRight")aimAt(aim+12);if(k==="Space")drop()});
   loop(dt=>{cool=Math.max(0,cool-dt);accumulator+=dt;
    while(accumulator>=MochiPhysics.dt&&!ended){MochiPhysics.step(fruits,w,h,k=>points(3+k*2));accumulator-=MochiPhysics.dt}
    if(ended)return;
    if(fruits.some(f=>f.y-f.r<56&&Math.abs(f.vy)<18))overflow+=dt;else overflow=Math.max(0,overflow-dt*2);
    extra(overflow>.2?"Overflow "+Math.min(100,Math.round(overflow/overflowLimit*100))+"%":fruits.length+" in jar");paint();
    if(overflow>=overflowLimit||fruits.length>65)finish("Mochi overflow!");
   })
  });
 }
 if(id==="Wire"){
  const {c,ctx,w,h}=canvas();let nodes=[],edges=[],drag=-1,elapsed=0,limit=(goal/12)*Math.max(20,40-(level-1)*1.3+assist*1.2+(challenge.TimeRelics||0)*8),stage=0,lock=0;
  function board(){let n=Math.min(12,6+Math.floor((level-1)/2)+stage),pts=Array.from({length:n},(_,i)=>({x:w/2+Math.cos(i*2*Math.PI/n)*103,y:h/2+Math.sin(i*2*Math.PI/n)*83}));edges=Array.from({length:n},(_,i)=>[i,(i+1)%n]);for(let tries=0;tries<20;tries++){nodes=pts.map(p=>({...p}));for(let i=n-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[nodes[i],nodes[j]]=[nodes[j],nodes[i]]}if(crossings()>0)return}nodes=pts.map(p=>({...p}));[nodes[1],nodes[2]]=[nodes[2],nodes[1]]}
  function orient(a,b,c){return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)}
  function cross(a,b,c,d){return orient(a,b,c)*orient(a,b,d)<0&&orient(c,d,a)*orient(c,d,b)<0}
  function crossings(){let count=0;for(let i=0;i<edges.length;i++)for(let j=i+1;j<edges.length;j++){let [a,b]=edges[i],[d,e]=edges[j];if(new Set([a,b,d,e]).size===4&&cross(nodes[a],nodes[b],nodes[d],nodes[e]))count++}return count}
  function paint(){Art.rect(ctx,0,0,w,h,"#d5f1de");for(let x=10;x<w;x+=20)for(let y=10;y<h;y+=20)Art.rect(ctx,x,y,2,2,"#a7d4bb");for(let [a,b] of edges){ctx.strokeStyle="#528f89";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(nodes[a].x,nodes[a].y);ctx.lineTo(nodes[b].x,nodes[b].y);ctx.stroke()}nodes.forEach((n,i)=>{Art.rect(ctx,n.x-10,n.y-10,20,20,"#4d6b82");Art.rect(ctx,n.x-8,n.y-8,16,16,i===drag?"#fff0a5":["#f7a9cc","#b7a7f2","#f9d579"][i%3]);Art.rect(ctx,n.x-5,n.y-5,5,3,"#fff8e7")})}
  board();paint();setup(()=>{on(c,"pointerdown",e=>{if(!e.isPrimary||lock)return;let p=pos(c,e);drag=nodes.findIndex(n=>Math.hypot(n.x-p.x,n.y-p.y)<19);if(drag>=0)c.setPointerCapture(e.pointerId)});on(c,"pointermove",e=>{if(drag<0||!e.isPrimary)return;let p=pos(c,e);nodes[drag]={x:Math.min(w-12,Math.max(12,p.x)),y:Math.min(h-12,Math.max(12,p.y))}});on(c,"pointerup",()=>{if(drag<0)return;drag=-1;let separated=nodes.every((n,i)=>nodes.every((m,j)=>i===j||Math.hypot(n.x-m.x,n.y-m.y)>21));if(separated&&crossings()===0&&lock===0){stage++;lock=.5;paint();points(12)}});on(c,"pointercancel",()=>drag=-1);loop(dt=>{elapsed+=dt;if(lock>0){lock-=dt;if(lock<=0){lock=0;board()}}extra(Math.ceil(Math.max(0,limit-elapsed))+"s · "+crossings()+" crossings");paint();if(elapsed>=limit)finish("Time up!")})});
 }
 if(id==="Decode"){
  let seq=[],idx=0,accept=false,timers=new Set(),flashTimers=[],retries=assist?1+Math.floor(assist/10):0;
  retries+=(challenge.TimeRelics||0);
  const cols=["#f6a5c9","#8ed9ed","#ffdb7d","#a8dfad"],symbols=["♥","◆","✦","●"],target=goal/4;
  $("#gameArea").innerHTML='<div class="memory-status" id="memoryStatus">Watch, then repeat</div><div class="memory-grid">'+cols.map((c,i)=>'<button style="background:'+c+'" data-pad="'+i+'" aria-label="Pad '+(i+1)+'">'+symbols[i]+'</button>').join("")+'</div>';
  const pads=$$("[data-pad]");
  function later(fn,ms){let t=setTimeout(()=>{timers.delete(t);if(!ended)fn()},ms);timers.add(t);return t}
  cleanup.push(()=>timers.forEach(clearTimeout));
  function flash(i){clearTimeout(flashTimers[i]);timers.delete(flashTimers[i]);pads[i].classList.add("lit");flashTimers[i]=later(()=>pads[i].classList.remove("lit"),180)}
  function pattern(add=true){
   accept=false;idx=0;if(add)seq.push(Math.floor(Math.random()*4));
   $("#memoryStatus").textContent="Watch · "+seq.length+" / "+target;
   const beat=Math.max(240,360-level*6)+Math.min(assist,24)*5;
   seq.forEach((n,i)=>later(()=>flash(n),220+i*beat));
   later(()=>{accept=true;$("#memoryStatus").textContent="Your turn! 0 / "+seq.length},220+(seq.length-1)*beat+180);
  }
  function press(i){
   if(!accept||ended)return;
   flash(i);
   if(seq[idx]!==i){accept=false;if(retries>0){retries--;extra(retries+" replays left");$("#memoryStatus").textContent="Buddy saved you! Watch again.";later(()=>pattern(false),420)}else finish("Signal scrambled!");return}
   idx++;$("#memoryStatus").textContent="Your turn! "+idx+" / "+seq.length;
   if(idx===seq.length){accept=false;$("#memoryStatus").textContent="Perfect pattern!";points(4);if(!ended)later(()=>pattern(),300)}
  }
  setup(()=>{
   extra(retries+" replays · target "+target);
   pads.forEach((b,i)=>{
    // One immediate input per pointer press, with keyboard/accessibility clicks
    // handled separately. No animation, delay or debounce gates fast taps.
    on(b,"pointerdown",e=>{if(e.button===0){e.preventDefault();press(i)}});
    on(b,"click",e=>{if(e.detail===0)press(i)});
   });
   keyboard(k=>{if(k.startsWith("Digit"))press(Number(k.at(-1))-1)});pattern();
  });
 }
 dlg.showModal();
}
function closeGame(){
 if(activeGame){if(!$("#gameResult").textContent.includes("Saving")){
  if(!$("#gameResult").textContent){if(activeGame.expedition&&!confirm("Leave this stage and end the trail? Your loot is kept."))return;api("abandon",{Token:activeGame.token}).then(()=>render()).catch(e=>toast(e.message));}
  activeGame.stop();activeGame=null;$("#gameDialog").close();
 }else toast("Saving your run, one moment…")}
}
$("#closeGame").onclick=closeGame;$("#gameDialog").addEventListener("cancel",e=>{e.preventDefault();closeGame()});

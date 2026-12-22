// Original, low-resolution pixel illustrations. No external images or fonts.
const Art=(()=>{
 const ink="#453250",white="#fff9e9";
 function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
 function poly(c,pts,col){c.fillStyle=col;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()}
 function star(c,x,y,col,s=1){rect(c,x-s,y-3*s,2*s,6*s,col);rect(c,x-3*s,y-s,6*s,2*s,col);rect(c,x-s,y-s,2*s,2*s,"#fffbed")}
 function sprite(canvas,cr,locked=false){const c=canvas.getContext("2d");c.imageSmoothingEnabled=false;c.clearRect(0,0,canvas.width,canvas.height);c.save();c.scale(canvas.width/48,canvas.height/48);paint(c,locked?{...cr,Tier:0}:cr,locked);if(locked){c.globalCompositeOperation="source-in";c.fillStyle="#746687";c.fillRect(0,0,48,48)}c.restore()}
 function paint(c,cr,locked=false){
 const b=cr.Color||"#f8b75e",a=cr.Accent||"#fff2cc",t=cr.Tier||0,k=cr.Species||"cat";
 const r=(x,y,w,h,col)=>rect(c,x,y,w,h,col),p=(points,col)=>poly(c,points,col);
 if(t>=3){r(14,4,20,2,a);r(8,8,5,2,a);r(35,8,5,2,a);r(5,17,2,14,a);r(41,17,2,14,a);r(8,36,5,2,a);r(35,36,5,2,a);star(c,7,11,a);star(c,41,29,a);star(c,34,5,"#fff4a1");}
 if(t>=4){p([[2,27],[6,22],[13,19],[16,21],[7,28],[13,32],[34,32],[43,25],[40,21],[45,22],[47,27],[43,33],[34,36],[13,36],[5,32]],"#fff095");r(3,40,42,1,"#fff6b7")}
 if(t>=5){star(c,6,34,"#b3faff");star(c,41,10,"#ffb8ff");star(c,22,4,"#fff9a7");r(4,6,2,2,"#fcf3ff");r(43,39,2,2,"#fff");r(14,44,2,2,"#a5f8e9")}
 r(13,42,22,2,"#483b7040");
 // Rear appendages vary by species.
 if(k==="fox"){p([[28,24],[37,22],[42,17],[47,19],[47,32],[42,39],[31,39]],ink);p([[32,26],[39,24],[43,20],[45,21],[45,31],[40,37],[32,37]],b);r(41,22,4,6,a)}
 if(k==="cat"){r(35,28,5,4,ink);r(39,19,6,12,ink);r(41,21,2,8,b);r(35,30,5,2,b)}
 if(k==="dragon"||k==="bat"){for(const side of [0,1]){c.save();if(side){c.translate(48,0);c.scale(-1,1)}p([[12,19],[4,14],[2,21],[0,28],[6,26],[9,32],[15,27]],ink);p([[11,21],[5,17],[3,24],[7,23],[10,28],[13,25]],a);c.restore()}}
 if(k==="axolotl"){for(const side of [0,1]){c.save();if(side){c.translate(48,0);c.scale(-1,1)}for(let i=0;i<3;i++){r(3+i,12+i*7,8,4,ink);r(4+i,13+i*7,7,2,a);r(2+i,10+i*7,3,6,a)}c.restore()}}
 // Ears, antennae, horns and leaves.
 if(["cat","fox","bat","dragon"].includes(k)){for(let s=0;s<2;s++){c.save();if(s){c.translate(48,0);c.scale(-1,1)}p([[9,20],[9,6],[13,6],[20,15],[20,20]],ink);p([[11,17],[11,9],[13,9],[18,16],[18,18]],b);p([[12,12],[16,16],[12,16]],a);c.restore()}}
 if(k==="bun"){for(let s=0;s<2;s++){c.save();if(s){c.translate(48,0);c.scale(-1,1)}r(10,3,9,18,ink);r(12,2,5,2,ink);r(12,5,5,14,b);r(13,6,3,9,a);c.restore()}}
 if(k==="bear"||k==="lion"){r(7,8,10,10,ink);r(31,8,10,10,ink);r(9,10,6,6,b);r(33,10,6,6,b);r(11,12,3,3,a);r(34,12,3,3,a)}
 if(k==="frog"){r(8,10,12,12,ink);r(28,10,12,12,ink);r(10,12,8,9,b);r(30,12,8,9,b)}
 if(k==="plant"){r(23,6,3,11,ink);p([[23,9],[13,9],[10,2],[18,2],[23,6]],ink);p([[22,7],[14,7],[12,3],[18,3]],"#70bc65");p([[25,9],[28,3],[37,2],[37,8],[30,12],[25,12]],ink);p([[27,8],[30,5],[35,4],[35,7],[30,10]],"#92db74")}
 if(k==="bot"){r(23,5,2,9,ink);r(20,3,8,5,ink);r(22,4,4,3,a);r(4,20,6,11,ink);r(38,20,6,11,ink);r(5,22,4,7,a);r(39,22,4,7,a)}
 if(k==="lion"){p([[11,12],[17,8],[31,8],[38,12],[43,21],[43,33],[36,40],[12,40],[5,33],[5,21]],"#a65d36");r(8,20,32,14,"#e99543")}
 // Head & body: squared pixel silhouette with short paws.
 p([[15,13],[33,13],[33,15],[38,15],[38,19],[41,19],[41,34],[38,34],[38,39],[33,39],[33,42],[27,42],[27,39],[21,39],[21,42],[15,42],[15,39],[10,39],[10,35],[7,35],[7,20],[10,20],[10,15],[15,15]],ink);
 p([[15,15],[33,15],[33,17],[36,17],[36,21],[39,21],[39,33],[36,33],[36,37],[31,37],[31,40],[29,40],[29,37],[19,37],[19,40],[17,40],[17,37],[12,37],[12,33],[9,33],[9,21],[12,21],[12,17],[15,17]],b);
 r(12,18,4,2,a);r(11,20,2,5,a);r(17,33,14,4,a);r(20,31,8,2,a);
 if(k==="bot"){r(12,20,24,12,ink);r(14,22,20,8,"#554b79");r(16,24,5,4,a);r(27,24,5,4,a);r(21,33,6,2,a)}
 else{const y=k==="frog"?20:24;r(15,y,5,6,ink);r(28,y,5,6,ink);r(15,y,2,2,white);r(28,y,2,2,white);r(11,y+6,5,2,"#e982a5");r(32,y+6,5,2,"#e982a5");r(23,y+6,2,2,ink);r(21,y+8,6,1,ink);if(k==="cat"||k==="fox"){r(22,17,4,4,a);r(20,21,8,1,a)}if(k==="dragon"){r(16,17,3,2,a);r(29,17,3,2,a)}}
 if(t>=2){r(22,11,4,2,ink);r(20,13,8,4,ink);r(22,13,4,4,a);r(23,13,2,2,white)}
 if(t>=4){r(15,7,18,3,ink);r(16,2,3,5,"#ffe77f");r(23,0,3,7,"#ffe77f");r(30,2,3,5,"#ffe77f");r(16,6,17,2,"#ffb64f")}
 }
 const mascot={Species:"cat",Color:"#f8b75e",Accent:"#fff2cc",Tier:0};
 function egg(canvas){let c=canvas.getContext("2d");c.clearRect(0,0,64,64);rect(c,13,54,38,3,"#b47aa560");poly(c,[[26,6],[38,6],[45,12],[50,23],[55,34],[55,46],[49,54],[41,58],[23,58],[14,54],[9,46],[9,34],[14,23],[19,12]],"#7552a5");poly(c,[[26,9],[38,9],[43,14],[48,24],[52,35],[52,45],[47,51],[40,55],[24,55],[16,51],[12,45],[12,35],[16,24],[21,14]],"#fdf1cf");rect(c,19,20,6,13,"#fffdf0");rect(c,16,28,4,10,"#fffdf0");poly(c,[[15,39],[21,32],[27,38],[32,31],[38,38],[45,31],[51,37],[51,46],[46,51],[39,54],[24,54],[16,50]],"#e9a8e9");star(c,32,24,"#f0b4e6",2);star(c,7,18,"#fff9a8");star(c,56,13,"#fff9a8");star(c,57,47,"#fff9a8")}
 function clouds(c,w,h){for(let i=0;i<5;i++){let x=(i*43+5)%w,y=8+(i*17)%32;rect(c,x,y+5,25,6,"#fff9f4");rect(c,x+5,y+2,16,8,"#fff9f4");rect(c,x+10,y,8,6,"#fff9f4")}}
 function hill(c,x,y,w,h,col){poly(c,[[x,y],[x+8,y-h/2],[x+20,y-h],[x+w-20,y-h],[x+w-8,y-h/2],[x+w,y]],col)}
 function scene(canvas,type){let c=canvas.getContext("2d"),w=canvas.width,h=canvas.height;let colors={Sky:["#9ee3f6","#71c7e5"],Stack:["#ffd6ac","#f4af92"],Merge:["#f8df9a","#e7b652"],Wire:["#c1ead5","#86cba7"],Decode:["#ccc2fa","#a99ae4"],Garden:["#d7efb7","#a5d49c"],"hero-mobile":["#d9c4ff","#cab0f6"],hero:["#d9c4ff","#cab0f6"]}[type]||["#d9c4ff","#cab0f6"];rect(c,0,0,w,h,colors[0]);for(let i=0;i<7;i++)rect(c,0,Math.floor(i*h/7),w,Math.ceil(h/7),i%2?colors[0]:colors[0]);clouds(c,w,h);hill(c,-20,h,100,35,colors[1]);hill(c,55,h+2,115,27,colors[1]);rect(c,0,h-10,w,10,colors[1]);for(let i=0;i<14;i++){rect(c,(i*31)%w,h-5-(i%3),3,2,"#fff5d9")}
 if(type==="hero-mobile"){star(c,8,24,"#fff0a5",1);star(c,71,14,"#fff0a5",1);star(c,65,76,"#fff0a5",1);c.save();c.translate(0,14);c.scale(1.65,1.65);paint(c,mascot);c.restore();return}
 if(type==="hero"){for(let i=0;i<6;i++)star(c,(i*37+6)%w,8+(i*21)%(h-22),"#fff1b5");const crits=[{Species:"bun",Color:"#f5a7d8",Accent:"#fff4ce",Tier:1},{Species:"cat",Color:"#f8b75e",Accent:"#fff2cc",Tier:0},{Species:"dragon",Color:"#9be3c1",Accent:"#ffefa5",Tier:3}];[[3,35,1.2],[45,18,1.65],[108,38,1.1]].forEach(([x,y,s],i)=>{c.save();c.translate(x,y);c.scale(s,s);paint(c,crits[i]);c.restore()});return}
 if(type==="Sky"){for(const x of [86,140]){rect(c,x,0,16,22,"#518ab8");rect(c,x+2,0,12,20,"#77bddc");rect(c,x-3,18,22,6,"#5589b5");rect(c,x,63,16,32,"#518ab8");rect(c,x-3,61,22,6,"#5589b5")}c.save();c.translate(28,21);c.scale(.92,.92);paint(c,{...mascot,Species:"bat",Color:"#f5abce"});c.restore();star(c,72,44,"#fff0a0")}
 if(type==="Stack"){let cols=["#bd9cf2","#f6a3bd","#fbd271","#95d8bb"];for(let i=0;i<4;i++){let x=43+i*3,y=h-22-i*13,ww=78-i*9;rect(c,x,y,ww,12,"#6f4f7b");rect(c,x+2,y+2,ww-4,8,cols[i]);rect(c,x+5,y+2,ww-10,2,"#fff4dc")}c.save();c.translate(71,3);c.scale(.7,.7);paint(c,{...mascot,Species:"bun",Color:"#dfb8ee"});c.restore()}
 if(type==="Merge"){for(let i=0;i<5;i++){let x=25+(i*34)%w,y=48+(i%2)*18,r=10+i%3*4;fruit(c,x,y,r,i)}fruit(c,88,15,10,0)}
 if(type==="Wire"){let a=[[18,21],[65,12],[42,66],[110,26],[145,69]],e=[[0,3],[1,4],[0,4],[1,2],[2,3]];c.lineWidth=3;for(let [i,j] of e){c.strokeStyle="#499d90";c.beginPath();c.moveTo(...a[i]);c.lineTo(...a[j]);c.stroke()}for(let i=0;i<a.length;i++){let [x,y]=a[i];rect(c,x-6,y-6,12,12,"#466c79");rect(c,x-4,y-4,8,8,["#ffd66e","#fa9bbd","#aeb3f6"][i%3]);rect(c,x-3,y-3,3,2,"#fff6dc")}}
 if(type==="Garden"){for(let i=0;i<6;i++){let x=8+i*28,y=h-12-(i%2)*3;rect(c,x,y-12,2,13,"#5eaa6e");rect(c,x-3,y-12,7,5,["#f6a5c9","#ffdc81","#a99beb"][i%3]);rect(c,x-1,y-14,3,9,"#fff3c0")}c.save();c.translate(60,14);c.scale(1.3,1.3);paint(c,{Species:"plant",Color:"#83d9ab",Accent:"#f8e5a6",Tier:1});c.restore();star(c,119,22,"#fff4a4",2)}
 if(type==="Decode"){let cols=["#ff98c0","#81dbec","#f9d274","#8bd7ad"];for(let i=0;i<4;i++){let x=43+(i%2)*40,y=9+Math.floor(i/2)*33;rect(c,x,y,35,28,"#62518d");rect(c,x+2,y+2,31,24,cols[i]);rect(c,x+4,y+4,27,3,"#fff8df");star(c,x+17,y+14,"#fff6e7",1.5)}}
 }
 function fruit(c,x,y,r,i){let cols=["#ffb1c1","#f0addd","#f8cc80","#9bdba0","#79d8e6","#aa9cf6","#f69db7","#ffcf63"],co=cols[i%cols.length];c.fillStyle="#674a71";c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.fillStyle=co;c.beginPath();c.arc(x,y,r-1.8,0,Math.PI*2);c.fill();rect(c,x-r*.4,y-r*.55,r*.3,2,"#fff8db");rect(c,x-r*.35,y-1,2,3,ink);rect(c,x+r*.25,y-1,2,3,ink);rect(c,x-1,y+3,2,1,ink);rect(c,x-1,y-r-3,2,4,"#5e9c66");rect(c,x+1,y-r-3,4,2,"#91cb77")}
 return {sprite,paint,egg,scene,fruit,star,rect,mascot}
})();

(()=>{
const root=$('onlineTable'),key=read('mnKey',null)||crypto.randomUUID();write('mnKey',key);
let room=null,selectedId=null,busy=false,offset=0,muted=false,sortRank=false,lastMsg=0,notice='',until=0;
const safe=escapeHtml,button=(id,label,main=false)=>'<button class="btn '+(main?'primary':'ghost')+'" id="'+id+'">'+label+'</button>';
const bind=(id,fn)=>{if($(id))$(id).onclick=fn};
function info(msg){notice=msg;until=Date.now()+3500;if($('netInfo'))$('netInfo').textContent=msg;if($('netError'))$('netError').textContent=msg}
function home(){
 room=null;root.hidden=true;root.innerHTML='';$('lobby').hidden=false;closeModal();history.replaceState(null,'',location.pathname);write('mnRoom','')
}
function entry(code=''){
 modal('Play with friends · साथीहरूसँग खेल्नुहोस्',`<p>Invite 2–5 players to a private table. Anyone with the code can join before the deal. Use a nickname, not personal details.</p><label>Nickname<input id="nickname" maxlength="16" placeholder="Your name" value="${safe(read('mnName',''))}"></label><label>Room code<input id="joinCode" maxlength="8" placeholder="For an invitation only" value="${safe(code)}"></label><p id="netError" role="alert"></p><p>20 seconds per action · 3 misses end the round. Each guest starts with 500 practice coins per room. 1 point = 1 coin. Rooms become inaccessible after 24 hours without moves or messages. Expired data is removed when another room is created. Online play needs internet.</p>`,[{text:'Create room',primary:!code,click:()=>send('create')},{text:'Join room',primary:!!code,click:()=>send('join')}]);
}
async function send(op,extra={}){
 if(busy&&op==='poll')return;
 if(busy){if(op!=='poll'&&room){const previous=room;setTimeout(()=>{if(previous===room)send(op,extra);else info('Table changed. Try again.')},100)}return}
 if(!room&&!['join','create'].includes(op))return;
 busy=true;
 const g=room?.game,code=room?.code||$('joinCode')?.value.trim().toUpperCase(),name=$('nickname')?.value.trim();
 try{
 const res=await fetch('/room',{method:'POST',headers:{'content-type':'application/json'},signal:AbortSignal.timeout(9000),body:JSON.stringify({op,key,code,name,rev:room?.rev,turn:g?.turn,round:g?.round,phase:g?.phase,...extra})});
 const data=await res.json();
 if(data.error){if(room&&[403,404].includes(res.status)){home();entry()}info(data.error);return}
 if(data.left){home();return}
 offset=data.now-Date.now();if(!data.seats)return;
 if(!room){closeModal();$('lobby').hidden=true;root.hidden=false;write('mnName',name);write('mnRoom',data.code);history.replaceState(null,'','#room='+data.code)}
 if(g?.turn!==data.game?.turn||g?.round!==data.game?.round)selectedId=null;
 const prev=room;room=data;
 if(data.game?.result&&!g?.result)v10Tone(data.game.result.winner===data.me?'win':'finish');
 else if(data.game?.players.some((p,i)=>p.groups.filter(k=>k.initial).length>(g?.players[i]?.groups.filter(k=>k.initial).length||0)))v10Tone('opening');
 else if(data.game?.phase!==g?.phase)v10Tone(data.game?.phase==='discard'?'draw':'discard');
 if(prev&&data.chat.at(-1)?.at!==prev.chat.at(-1)?.at&&!muted&&data.chat.length)info(data.chat.at(-1).name+' · '+data.chat.at(-1).msg);
 paint();if(!$('overlay').hidden&&$('netChat'))messages();
 if(op==='chat'&&$('netText'))$('netText').value='';
 }catch(e){info('Connection interrupted. Check internet and reconnect.')}finally{busy=false}
}
function messages(){const el=$('netChat');el.innerHTML=room.chat.map(c=>'<p><b>'+safe(c.name)+'</b> '+safe(c.msg)+'</p>').join('')||'<p>Say नमस्ते to the table.</p>';el.scrollTop=el.scrollHeight}
function chat(){
 modal('Table chat',`<div id="netChat"></div><form id="netForm"><input id="netText" maxlength="120" placeholder="Write in नेपाली or English" required><button class="btn primary">Send</button></form><div id="netQuick">${['नमस्ते 🙏','राम्रो खेल!','👏','Good luck!','Play again?'].map(m=>'<button class="btn ghost">'+m+'</button>').join('')}</div><p id="netError"></p><small>Share only with trusted friends. Your turn timer keeps running.</small>`,[{text:muted?'Unmute':'Mute alerts',click:()=>{muted=!muted;closeModal()}},{text:'Done',primary:true,click:closeModal}]);
 messages();$('netForm').onsubmit=e=>{e.preventDefault();send('chat',{msg:$('netText').value})};$('netQuick').onclick=e=>{if(e.target.tagName==='BUTTON')send('chat',{msg:e.target.textContent})}
}
async function invite(){
 const url=location.origin+'/#room='+room.code;
 try{if(navigator.share)await navigator.share({title:'Marriage Nepal',text:'Join my table · '+room.code,url});else{await navigator.clipboard.writeText(url);info('Invitation copied')}}catch(e){if(e.name!=='AbortError')info('Share code '+room.code)}
}
function review(i){
 const p=room.game.players[i],r=room.game.result?.rows[i];
 modal(room.seats[i].name+(r?' · '+plus(r.score)+' pts':''),'<div class="group-preview">'+groupedHTML(p.groups)+'</div>'+(p.hand?.length?'<div class="result-cards">'+p.hand.map(miniCard).join('')+'</div>':'')+(r?'<p>Maal '+r.recognized+' · Net '+plus(r.net)+' · Game '+plus(r.game)+'</p>':'<p>Only exposed groups are visible.</p>'))
}
function paint(){
 const {seats,me,game:g,aborted,code}=room,done=g?.result,active=g&&!done&&!aborted,mine=active&&me===g.active,draw=mine&&g.phase==='draw';
 const seat=i=>{const p=seats[i],r=done?.rows[i],q=g?.players[i];return `<button class="netSeat ${active&&g.active===i?'on':''}" data-seat="${i}"><span>${portrait(i)}</span><b>${done?.winner===i?'♛ ':''}${safe(p.name)}${i===me?' · You':''}</b><small>${p.coins} coins${r?' · Maal '+r.recognized:q?' · '+q.groups.length+' shown':i===0?' · Host':''}</small>${r?'<strong class="'+scoreClass(r.score)+'">'+plus(r.score)+' pts</strong>':''}</button>`};
 let html='<header>'+button('netExit','‹ Leave')+'<b>'+code+'</b>'+button('netInvite','Invite')+button('netTalk','Chat')+'</header>';
 const order=seats.map((_,j)=>(j+me+1)%seats.length);
 html+='<div class="netSeats">'+order.filter(i=>!active||i!==me).map(seat).join('')+'</div>';
 if(!active){
 html+='<div class="netCenter"><h2>'+(aborted?safe(aborted):done?(done.winner==null?'Round ended':safe(seats[done.winner].name)+' won!'):'Share your table')+'</h2>';
 if(done)html+='<p>Tiplu '+(g.tiplu?shortFace(g.tiplu):'—')+' · Total Maal '+done.totalMaal+' · Tap a player to see cards</p>';
 else html+='<p>'+seats.length+' / 5 players · '+(me===0?'Invite friends before dealing.':'Waiting for the host to deal.')+'</p>';
 html+=(me===0&&seats.length>=2?button('netStart',g?'Next round':'Deal cards',true):'')+'</div>';
 }else{
 html+='<div class="netCenter"><b id="netClock"></b><div class="netPiles"><button id="netStock" '+(!draw?'disabled':'')+'>♠<small>Draw · '+g.stock+'</small></button><button id="netTake" '+(!draw||!g.canTake?'disabled':'')+'>'+(g.top?miniCard(g.top):'—')+'</button>'+(g.tiplu?'<span>Tiplu '+shortFace(g.tiplu)+'</span>':'')+'</div></div>';
 }
 html+='<div id="netInfo" role="status"></div>';
 if(g&&!aborted){
 const hand=done?g.players[me].groups.flatMap(displayGroup).concat(g.hand):sortCards([...g.hand],sortRank?'rank':'suit');
 html+='<div class="netHand" style="--count:'+Math.max(1,hand.length)+'">'+hand.map(c=>'<button data-id="'+c.id+'" class="'+(c.id===selectedId?'picked':c.id===g.drawn?'fresh':'')+'">'+miniCard(c)+'</button>').join('')+'</div>';
 if(active)html+='<footer>'+button('netMine','You · '+seats[me].coins+' coins · '+g.players[me].groups.length+' shown')+button('netSort','Sort')+(g.sequence?button('netSeq','Show 3',true):'')+(g.duplee?button('netDub','Duplee',true):'')+(mine&&!draw?button('netWin','Win')+button('netThrow','Discard',true):'')+'</footer>';
 }
 root.innerHTML=html;
 bind('netExit',()=>modal('Leave table?', '<p>Leaving during play cancels this round for everyone. Reload the app to reconnect instead.</p>',[{text:'Stay',click:closeModal},{text:'Leave',click:()=>{closeModal();send('leave')}}]));
 bind('netInvite',invite);bind('netTalk',chat);bind('netMine',()=>review(me));bind('netSort',()=>{sortRank=!sortRank;paint()});
 for(const [id,op] of Object.entries({netStart:'start',netStock:'stock',netTake:'discard',netSeq:'sequence',netDub:'duplee',netWin:'win'}))bind(id,()=>send(op));
 bind('netThrow',()=>selectedId===null?info('Choose a card first'):send('throw',{id:selectedId}));
 root.querySelectorAll('[data-seat]').forEach(b=>b.onclick=()=>{if(g)review(+b.dataset.seat)});
 root.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{if(done)return review(me);selectedId=+b.dataset.id;paint()});
 tick()
}
function tick(){
 if(!room)return;
 if($('netClock')){const g=room.game,i=g.active;$('netClock').textContent=(i===room.me?'Your turn':room.seats[i].name)+' · '+(g.phase==='draw'?'Draw':'Discard')+' · '+Math.max(0,Math.ceil((room.until-Date.now()-offset)/1000))+'s · '+room.misses[i]+'/3 misses'}
 if($('netInfo'))$('netInfo').textContent=until>Date.now()?notice:'';
}
setInterval(tick,300);setInterval(()=>{if(room&&!document.hidden&&!busy)send('poll')},1600);
bind('onlineBtn',()=>entry(read('mnRoom','')));
bind('friendsRoom',()=>entry(read('mnRoom','')));
const code=new URLSearchParams(location.hash.slice(1)).get('room');if(code)entry(code);
window.addEventListener('hashchange',()=>{if(!room&&$('game').hidden)entry(new URLSearchParams(location.hash.slice(1)).get('room')||'')});
})();

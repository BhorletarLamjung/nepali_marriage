const json=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'no-store'}});
const fail=(error,status=400)=>json({error},status);
const random=()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296;
const makeCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b%32]).join('');
const clean=(s,n)=>typeof s==='string'?s.normalize().replace(/[\p{Cc}\p{Cf}<>]/gu,'').trim().slice(0,n):'';
function deal(r,now){
 const s=r.game=Marriage.createRound({players:r.seats.length,drawSeconds:20},(r.game?.round||0)+1,r.game?.totals||[],random);
 r.misses=r.seats.map(()=>0);r.until=now+20000;r.aborted='';Marriage.autoExposeOpening(s,s.active);
}
function moved(r,now){
 const s=r.game;r.until=now+20000;
 if(!s.result){Marriage.autoExposeOpening(s,s.active);return}
 s.result.rows.forEach((row,i)=>row.coinBalance=(r.seats[i].coins+=row.score));r.until=0;
}
function timeout(r,now){
 const s=r.game,i=s.active;
 if(++r.misses[i]>=3){r.aborted=r.seats[i].name+' missed three actions. Round cancelled.';r.until=0;return}
 if(s.phase==='draw')Marriage.draw(s,i,'stock',random);
 else {const c=s.players[i].hand.find(c=>c.id===s.drawn&&Marriage.canDiscard(s,i,c.id))||s.players[i].hand.find(c=>Marriage.canDiscard(s,i,c.id));if(c)Marriage.discard(s,i,c.id)}
 moved(r,now)
}
function view(r,i,rev,now){
 const s=r.game,p=s?.players[i],done=!!s?.result;
 return {code:r.code,rev,now,me:i,until:r.until,aborted:r.aborted,misses:r.misses,seats:r.seats.map(({name,coins})=>({name,coins})),chat:r.chat,
 game:s&&{round:s.round,phase:s.phase,active:s.active,turn:s.turn,stock:s.stock.length,top:s.discard.at(-1),tiplu:p.seen||done?s.tiplu:null,
 hand:p.hand,drawn:s.active===i?s.drawn:null,players:s.players.map(q=>({groups:q.groups,seen:q.seen,hand:done?q.hand:undefined})),result:s.result,
 sequence:!done&&s.active===i&&Marriage.canSequence(p,s.rules),duplee:!done&&s.active===i&&Marriage.canDuplee(p,s.rules),
 canTake:Marriage.allowedDiscardDraw(s,i),blocked:s.source==='discard'&&s.active===i?s.drawn:null}}
}
async function api(req,db){
 if(req.method!=='POST'||req.headers.get('content-type')!=='application/json'||(req.headers.get('origin')&&req.headers.get('origin')!==new URL(req.url).origin))return fail('Invalid request');
 let a;try{let body=await req.text();if(body.length>1200)return fail('Too long');a=JSON.parse(body)}catch{return fail('Invalid request')}
 if(typeof a?.key!=='string'||!/^[-a-f0-9]{36}$/.test(a.key))return fail('Refresh to reconnect.');
 const now=Date.now(),name=clean(a.name,16),op=a.op,cut=now-86400000;
 if(op==='create'){
 if(!name)return fail('Enter a nickname.');
 const code=makeCode(),r={code,seats:[{name,key:a.key,coins:500}],chat:[],game:null,until:0};
 await db.prepare('DELETE FROM rooms WHERE updated < ?').bind(cut).run();
 await db.prepare('INSERT INTO rooms VALUES (?,1,?,?)').bind(code,now,JSON.stringify(r)).run();
 return json(view(r,0,1,now))
 }
 if(typeof a.code!=='string'||!/^[A-Z2-9]{8}$/.test(a.code))return fail('Check the eight-character code.');
 for(let retry=0;retry<4;retry++){
 const row=await db.prepare('SELECT * FROM rooms WHERE code=?').bind(a.code).first();
 if(!row||row.updated<cut)return fail('Room expired or code incorrect.',404);
 const r=JSON.parse(row.data),s=r.game;let i=r.seats.findIndex(p=>p.key===a.key),changed=false;
 if(i<0){
 if(op!=='join'||!name)return fail('Join with your nickname.',403);
 if(s||r.seats.length>=5)return fail('Table full or game in progress.');
 if(r.seats.some(p=>p.name.toLowerCase()===name.toLowerCase()))return fail('Choose a different nickname.');
 i=r.seats.push({key:a.key,name,coins:500})-1;changed=true
 }else if(op!=='leave'&&op!=='chat'&&r.until&&now>=r.until){timeout(r,now);changed=true}
 else if(op==='start'){
 if(i!==0||r.seats.length<2||(s&&!s.result&&!r.aborted))return fail('Waiting for the host and at least two players.');
 deal(r,now);changed=true
 }else if(op==='chat'){
 const msg=clean(a.msg,120);if(!msg||now-(r.seats[i].sent||0)<1000)return fail('Wait a second before sending.');
 r.seats[i].sent=now;r.chat.push({name:r.seats[i].name,msg,at:now});r.chat=r.chat.slice(-25);changed=true
 }else if(op==='leave'){
 if(!s||s.result||r.aborted){r.seats.splice(i,1);r.game=null;r.aborted='';r.until=0}
 else {r.seats.splice(i,1);r.game=null;r.aborted='A player left. Start a new round.';r.until=0}
 changed=true
 }else if(!['poll','join'].includes(op)){
 if(!s||r.aborted||s.result||s.active!==i||s.round!==a.round||s.turn!==a.turn||s.phase!==a.phase)return fail('Turn changed. Refreshing…',409);
 let ok=false;
 if(op==='stock'||op==='discard')ok=Marriage.draw(s,i,op,random);
 if(op==='throw'&&Number.isInteger(a.id))ok=Marriage.discard(s,i,a.id);
 if(op==='sequence'||op==='duplee')ok=Marriage.show(s,i,op,random);
 if(op==='win')ok=Marriage.declare(s,i);
 if(!ok&&!s.result)return fail('That move is unavailable. Check your cards.');
 if(op!=='sequence'&&op!=='duplee')moved(r,now);
 changed=true
 }
 if(changed){
 const result=r.seats.length?await db.prepare('UPDATE rooms SET data=?,rev=rev+1,updated=? WHERE code=? AND rev=?').bind(JSON.stringify(r),now,a.code,row.rev).run():await db.prepare('DELETE FROM rooms WHERE code=? AND rev=?').bind(a.code,row.rev).run();
 if(!result.meta.changes)continue;
 if(op==='leave'&&r.seats.every(p=>p.key!==a.key))return json({left:true})
 }
 if(!changed&&a.rev===row.rev&&op==='poll')return json({now,rev:row.rev});
 return json(view(r,i,row.rev+Number(changed),now))
 }
 return fail('Table busy. Try again.',409)
}
export default {async fetch(req,env){
 const path=new URL(req.url).pathname;
 if(path==='/room')return api(req,env.DB);
 const file=assets[path==='/'?'/index.html':path];if(!file)return new Response('Not found',{status:404});
 return new Response(file[1].startsWith('image/')?Uint8Array.from(atob(file[0]),c=>c.charCodeAt(0)):file[0],{headers:{'content-type':file[1],'cache-control':'no-cache','x-content-type-options':'nosniff'}})
}}

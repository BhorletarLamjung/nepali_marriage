import worker from './dist/server/index.js';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const d=new DatabaseSync(':memory:');d.exec(readFileSync('drizzle/0000_rooms.sql','utf8'));
const DB={prepare:sql=>({bind:(...a)=>({run:()=>({meta:d.prepare(sql).run(...a)}),first:()=>d.prepare(sql).get(...a)})})};
const keys=Array.from({length:6},()=>crypto.randomUUID());
let code,now=Date.now();Date.now=()=>now;
async function send(i,op,extra={},expected=200){
 const req=new Request('https://test.test/room',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({key:keys[i],op,code,name:'Guest '+i,...extra})});
 const res=await worker.fetch(req,{DB});const data=await res.json();assert.equal(res.status,expected,JSON.stringify(data).slice(0,120));return data
}
for(const p of ['/','/sw.js','/manifest.webmanifest','/icon-192.png','/icon-512.png','/Marriage-Nepal-10.23-Offline.html']){
 const res=await worker.fetch(new Request('https://test.test'+p),{DB});assert.equal(res.status,200);
 if(p==='/'){const html=await res.text();for(const id of ['onlineBtn','installApp','onlineTable'])assert(html.includes('id="'+id+'"'));assert.equal(html.match(/<script>/g).length,3)}
}
for(let n=2;n<=5;n++){
 code=(await send(0,'create')).code;
 for(let j=1;j<n;j++)await send(j,'join');
 await send(1,'start',{},400);
 let r=await send(0,'start');assert.equal(r.game.active,0);assert.equal(r.game.hand.length+r.game.players[0].groups.length*3,21);
 const a=await send(1,'poll');assert(!a.game.players[0].hand&&!a.game.tiplu&&!a.seats[0].key);assert.equal(typeof a.game.stock,'number');assert(!a.game.hand.some(c=>r.game.hand.some(k=>k.id===c.id)));
 await send(5,'join',{},400);await send(1,'stock',{round:1,turn:1,phase:'draw'},409);
 await send(1,'chat',{msg:'नमस्ते 🙏'});assert.equal((await send(0,'poll')).chat[0].msg,'नमस्ते 🙏');
 r=await send(0,'stock',{round:1,turn:1,phase:'draw'});assert.equal(r.game.phase,'discard');assert.equal((await send(0,'join')).game.drawn,r.game.drawn);
 r=await send(0,'throw',{round:1,turn:1,phase:'discard',id:r.game.drawn});assert.equal(r.game.active,n-1);
 for(let j=0;j<2*n+1;j++){now+=20001;r=await send(0,'poll');if(r.aborted)break}
 assert(r.aborted);await send(1,'leave');console.log(n,'players passed')
}

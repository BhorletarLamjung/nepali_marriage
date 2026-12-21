import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
const get=f=>read('app/'+f,'utf8');
let html=get('practice.html');
const engine=html.split('<script>')[1].split('if(typeof module')[0].replaceAll('Math.random','random');
html=html.replaceAll('10.22','10.23').replace('</head>',get('meta.html')+'<style>'+get('online.css')+'</style></head>').replace('<section id="game"','<section id="onlineTable" hidden></section><section id="game"')
.replace('class="mode disabled" id="onlineBtn"','class="mode" id="friendsRoom"').replace('Coming later · online','Create or join a room')
.replace('Play a complete match against computer opponents.','Play with friends anywhere in the world or practise offline.').replace('<button class="btn primary" id="playBtn">Start a match','<button class="btn primary" id="onlineBtn">Play online</button><button class="btn ghost" id="installApp">Install app</button><button class="btn ghost" id="playBtn">Solo practice')
.replace('function currentMaal(){return own()', 'function currentMaal(){if(!state)return null;return own()')
.replace('<span>Offline practice</span>','<span id="offlineFlag">Practice · V10.23</span>')
.replace('id="downloadBtn">Download HTML','id="downloadBtn">Download solo game')
.replace('function download(){','function download(){const link=document.createElement("a");link.href="/Marriage-Nepal-10.23-Offline.html";link.download="Marriage-Nepal-10.23-Offline.html";link.click()}function legacyDownload(){')
.replace('</body>','<script>\n'+get('online.js')+'\n</script><script>\n'+get('install.js').replace('document.getElementById("offlineFlag").textContent','if(document.getElementById("offlineFlag"))document.getElementById("offlineFlag").textContent')+'\n</script></body>');
for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(m[1]);
const assets={'/index.html':[html,'text/html;charset=utf-8'],'/Marriage-Nepal-10.23-Offline.html':[get('practice.html'),'text/html;charset=utf-8'],'/manifest.webmanifest':[get('manifest.webmanifest'),'application/manifest+json'],'/sw.js':[get('sw.js'),'application/javascript']};
for(const n of [180,192,512])assets['/icon-'+n+'.png']=[read('app/icon-'+n+'.png').toString('base64'),'image/png'];
mkdirSync('dist/server',{recursive:true});mkdirSync('dist/.openai',{recursive:true});write('dist/.openai/hosting.json',read('.openai/hosting.json'));write('dist/server/index.js',engine+'\nconst assets='+JSON.stringify(assets)+';\n'+read('server.mjs','utf8'));

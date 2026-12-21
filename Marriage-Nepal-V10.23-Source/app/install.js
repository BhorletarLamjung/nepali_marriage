(()=>{
let promptEvent=null,ready=false;
const button=document.getElementById("installApp");
const installed=()=>window.matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
function label(){button.textContent=installed()?(ready?"Offline ready":"App info"):"Install app"}
label();
window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();promptEvent=event;label()});
window.addEventListener("appinstalled",()=>{promptEvent=null;button.textContent="Installed"});
const showHelp=()=>{
const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
const apple="<p><b>iPhone or iPad</b><br>Open this page in Safari. Tap Share, choose Add to Home Screen, then tap Add. If you see Open as Web App, leave it on.</p>";
const android="<p><b>Android</b><br>Open this page in Chrome. Tap ⋮ and choose Add to Home screen or Install app.</p>";
modal("Marriage Nepal",'<div class="install-info">'+(installed()?"<p>You’re using the installed app.</p>":((ios?apple+android:android+apple)+"<p><b>Computer</b><br>Look for Install in the browser menu or address bar.</p>"))+'<p id="cacheState">'+(ready?"Ready for offline practice.":"Keep the game online until it shows Offline ready. You can also save the HTML copy for offline practice in a compatible browser.")+'</p><p>Progress stays in this browser on this device.</p></div>',[{text:"Download HTML",click:download},{text:"Done",primary:true,click:closeModal}])
};
button.onclick=async()=>{if(!promptEvent)return showHelp();const event=promptEvent;promptEvent=null;try{await event.prompt();await event.userChoice}catch{showHelp()}};
if("serviceWorker" in navigator&&location.protocol!=="file:"){
navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).then(()=>navigator.serviceWorker.ready).then(()=>{
 ready=true;label();const msg=document.getElementById("cacheState");if(msg)msg.textContent="Ready for offline practice.";
 document.getElementById("offlineFlag").textContent="Offline ready"
}).catch(()=>{document.getElementById("offlineFlag").textContent="Browser play"})
}
})();

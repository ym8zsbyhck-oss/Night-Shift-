(() => {
'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const el={menu:$('#menu'),game:$('#game'),overlay:$('#overlay'),how:$('#how'),newGame:$('#newGame'),continueGame:$('#continueGame'),continueNight:$('#continueNight'),howBtn:$('#howBtn'),howClose:$('#howClose'),office:$('#office'),cameraView:$('#cameraView'),camBg:$('#camBg'),camTitle:$('#camTitle'),camClock:$('#camClock'),signal:$('#signalText'),camDistance:$('#camDistance'),enemyLayer:$('#enemyLayer'),cameraToggle:$('#cameraToggle'),cameraClose:$('#cameraClose'),leftDoor:$('#leftDoor'),rightDoor:$('#rightDoor'),leftLight:$('#leftLight'),rightLight:$('#rightLight'),ventBtn:$('#ventBtn'),leftDoorPanel:$('#leftDoorPanel'),rightDoorPanel:$('#rightDoorPanel'),leftThreat:$('#leftThreat'),rightThreat:$('#rightThreat'),ventThreat:$('#ventThreat'),nightLabel:$('#nightLabel'),timeLabel:$('#timeLabel'),powerLabel:$('#powerLabel'),message:$('#message'),jumpscare:$('#jumpscare'),jumpEnemy:$('#jumpEnemy'),overlaySmall:$('#overlaySmall'),overlayTitle:$('#overlayTitle'),overlayText:$('#overlayText'),overlayButton:$('#overlayButton'),overlayMenu:$('#overlayMenu')};

const cams={
 CAM01:{name:'MAIN HALL',img:'cam01.jpg',distance:'MID'},
 CAM02:{name:'STORAGE',img:'cam02.jpg',distance:'MID'},
 CAM03:{name:'MAINTENANCE',img:'cam03.jpg',distance:'FAR'},
 CAM04:{name:'WEST CORRIDOR',img:'cam04.jpg',distance:'NEAR'},
 CAM05:{name:'EAST CORRIDOR',img:'cam05.jpg',distance:'NEAR'},
 CAM06:{name:'BACKSTAGE',img:'cam06.jpg',distance:'FAR'},
 CAM07:{name:'KITCHEN',img:'cam07.jpg',distance:'MID'},
 CAM08:{name:'VENT ACCESS',img:'cam08.jpg',distance:'NEAR'}
};
const enemyDefs={
 janitor:{name:'JANITOR',sprite:'janitor.png',start:'CAM06',activeFrom:1,route:{CAM06:['CAM01'],CAM01:['CAM04','CAM02'],CAM02:['CAM04'],CAM04:['LEFT_DOOR']},retreat:'CAM01'},
 smile:{name:'SMILE',sprite:'smile.png',start:'CAM06',activeFrom:2,route:{CAM06:['CAM01'],CAM01:['CAM05','CAM07'],CAM07:['CAM05'],CAM05:['RIGHT_DOOR']},retreat:'CAM01'},
 crawler:{name:'CRAWLER',sprite:'crawler.png',start:'CAM06',activeFrom:3,route:{CAM06:['CAM03'],CAM03:['CAM08'],CAM08:['VENT']},retreat:'CAM03'},
 guard:{name:'WATCHMAN',sprite:'guard.png',start:'CAM06',activeFrom:4,route:{CAM06:['CAM02','CAM07'],CAM02:['CAM04'],CAM07:['CAM05'],CAM04:['LEFT_DOOR'],CAM05:['RIGHT_DOOR']},retreat:'CAM06'}
};
const positions={
 CAM01:{janitor:[15,11,.66,-4],smile:[51,16,.69,4],crawler:[44,60,.46,0],guard:[66,9,.68,0]},
 CAM02:{janitor:[55,11,.66,2],smile:[14,18,.68,-5],crawler:[62,61,.43,0],guard:[23,8,.70,0]},
 CAM03:{janitor:[62,10,.60,0],smile:[12,18,.60,4],crawler:[46,63,.54,-2],guard:[67,7,.68,0]},
 CAM04:{janitor:[47,5,.82,3],smile:[17,17,.64,-5],crawler:[58,60,.48,0],guard:[61,8,.70,0]},
 CAM05:{janitor:[10,10,.67,-3],smile:[48,8,.82,4],crawler:[24,62,.46,0],guard:[56,7,.72,0]},
 CAM06:{janitor:[6,10,.63,-4],smile:[35,13,.66,3],crawler:[43,66,.46,0],guard:[66,7,.66,0]},
 CAM07:{janitor:[55,8,.66,0],smile:[24,14,.72,-2],crawler:[56,61,.46,0],guard:[62,8,.72,0]},
 CAM08:{janitor:[62,7,.60,0],smile:[8,16,.63,3],crawler:[49,58,.60,0],guard:[64,8,.62,0]}
};
let st=null,tickTimer=null,aiTimer=null,audioCtx=null,humOsc=null,humGain=null,msgTimer=null,ambienceTimer=null;
const rand=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.floor(Math.random()*a.length)];

function loadSave(){try{return JSON.parse(localStorage.getItem('nightshift_v2')||localStorage.getItem('nightshift_v1')||'{}')}catch{return {}}}
function saveProgress(n){localStorage.setItem('nightshift_v2',JSON.stringify({night:Math.max(1,Math.min(5,n)),updated:Date.now()}));refreshContinue()}
function refreshContinue(){const s=loadSave(),n=s.night||1;el.continueNight.textContent=`— НОЧЬ ${n}`}
function vibrate(ms){try{navigator.vibrate?.(ms)}catch{}}
function initAudio(){if(audioCtx)return;audioCtx=new (window.AudioContext||window.webkitAudioContext)();humOsc=audioCtx.createOscillator();humGain=audioCtx.createGain();humOsc.type='sawtooth';humOsc.frequency.value=57;humGain.gain.value=.014;humOsc.connect(humGain).connect(audioCtx.destination);humOsc.start()}
function tone(freq=180,dur=.08,type='square',vol=.05){if(!audioCtx)return;const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(vol,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+dur);o.connect(g).connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+dur)}
function noiseBurst(dur=.25,vol=.16){if(!audioCtx)return;const len=Math.floor(audioCtx.sampleRate*dur),b=audioCtx.createBuffer(1,len,audioCtx.sampleRate),d=b.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);const s=audioCtx.createBufferSource(),g=audioCtx.createGain();s.buffer=b;g.gain.value=vol;s.connect(g).connect(audioCtx.destination);s.start()}
function showMsg(t,ms=1300){clearTimeout(msgTimer);el.message.textContent=t;el.message.classList.add('show');msgTimer=setTimeout(()=>el.message.classList.remove('show'),ms)}
function setScreen(name){el.menu.classList.toggle('active',name==='menu');el.game.classList.toggle('active',name==='game')}
function getGameHour(){if(!st)return 0;return Math.min(6,Math.floor(st.elapsed/(st.nightMs/6)))}
function resetState(night){
 st={night,power:100,nightMs:120000,startAt:performance.now(),elapsed:0,cameraOpen:false,selectedCam:'CAM01',leftDoor:false,rightDoor:false,leftLight:false,rightLight:false,ventClosed:false,dead:false,won:false,powerOut:false,lastTick:performance.now(),nextFalseCue:performance.now()+rand(6500,12000),enemies:{}};
 Object.entries(enemyDefs).forEach(([id,d])=>{st.enemies[id]={id,loc:d.start,active:night>=d.activeFrom,nextMove:performance.now()+rand(3800,7600),attackAt:0,blockedUntil:0}})
}
function startNight(night){initAudio();stopLoops();resetState(night);setScreen('game');el.overlay.classList.add('hidden');el.cameraView.classList.add('hidden');el.jumpscare.classList.add('hidden');el.office.style.filter='';el.nightLabel.textContent=`NIGHT ${night}`;applyControls();renderOfficeThreats();renderCamera();showMsg(night===1?'Камеры сверху дальше. CAM 04 / 05 — почти у офиса.':`Ночь ${night}. Не доверяй тишине.`,2600);tickTimer=setInterval(tick,100);aiTimer=setInterval(aiStep,360)}
function stopLoops(){clearInterval(tickTimer);clearInterval(aiTimer);clearTimeout(ambienceTimer);tickTimer=aiTimer=ambienceTimer=null}
function tick(){if(!st||st.dead||st.won)return;const now=performance.now(),dt=Math.min(.25,(now-st.lastTick)/1000);st.lastTick=now;st.elapsed=now-st.startAt;
 const base=.36;let extra=0;extra+=st.cameraOpen?.24:0;extra+=st.leftDoor?.72:0;extra+=st.rightDoor?.72:0;extra+=(st.leftLight||st.rightLight)?.82:0;extra+=st.ventClosed?.62:0;const drain=(base+extra)*(1+(st.night-1)*.045);st.power=Math.max(0,st.power-drain*dt);
 const usage=1+(st.cameraOpen?1:0)+(st.leftDoor?1:0)+(st.rightDoor?1:0)+((st.leftLight||st.rightLight)?1:0)+(st.ventClosed?1:0);
 if(st.power<=0&&!st.powerOut)powerOut();updateHUD(Math.min(5,usage));if(st.elapsed>=st.nightMs&&!st.powerOut)winNight();if(st.cameraOpen){renderCamera();updateCamClock()}
 if(now>=st.nextFalseCue&&!st.powerOut){falseCue();st.nextFalseCue=now+rand(7000,14500)}
}
function updateHUD(usage){el.powerLabel.textContent=`${Math.ceil(st.power)}%`;const hour=getGameHour();el.timeLabel.textContent=hour===0?'12 AM':`${hour} AM`;$$('.usage i').forEach((x,i)=>{x.className=i<usage?'on':'';if(i===4&&i<usage)x.classList.add('danger')})}
function falseCue(){if(!audioCtx||!st||st.dead||st.won)return;const r=Math.random();if(r<.35){tone(62,0.12,'triangle',.025);setTimeout(()=>tone(54,.16,'triangle',.022),220)}else if(r<.7){noiseBurst(.07,.025);vibrate(12)}else{tone(145,.025,'square',.015)}if(st.cameraOpen&&Math.random()<.28)cameraInterference()}
function powerOut(){st.powerOut=true;st.leftDoor=st.rightDoor=st.leftLight=st.rightLight=st.ventClosed=false;closeCamera(true);applyControls();noiseBurst(.35,.12);showMsg('POWER OUT',1800);el.office.style.filter='brightness(.20)';setTimeout(()=>{if(st&&!st.dead&&!st.won)kill('guard')},rand(5500,9500))}
function aiStep(){if(!st||st.dead||st.won||st.powerOut)return;const now=performance.now();for(const [id,e] of Object.entries(st.enemies)){if(!e.active||now<e.nextMove||now<e.blockedUntil)continue;const d=enemyDefs[id];const hour=getGameHour();const aggress=.23+st.night*.07+hour*.018+(id==='guard'?.04:0);e.nextMove=now+Math.max(1450,rand(2300,5000)-st.night*170-hour*90);if(Math.random()>aggress)continue;if(e.loc.endsWith('_DOOR')||e.loc==='VENT'){resolveThreat(id,e,d);continue}const choices=d.route[e.loc];if(!choices)continue;const old=e.loc;e.loc=pick(choices);tone(60+Math.random()*22,.10,'triangle',.032);if(e.loc.endsWith('_DOOR')||e.loc==='VENT')e.attackAt=now+rand(1500,2800);if(st.cameraOpen&&(old===st.selectedCam||e.loc===st.selectedCam))cameraInterference();if(st.cameraOpen)renderCamera();renderOfficeThreats()}}
function resolveThreat(id,e,d){const now=performance.now();if(now<e.attackAt)return;let blocked=false;if(e.loc==='LEFT_DOOR')blocked=st.leftDoor;else if(e.loc==='RIGHT_DOOR')blocked=st.rightDoor;else if(e.loc==='VENT')blocked=st.ventClosed;if(blocked){noiseBurst(.09,.065);tone(88,.18,'square',.045);vibrate(18);e.loc=d.retreat;e.blockedUntil=now+rand(3300,5700);e.nextMove=e.blockedUntil+rand(800,1600);renderOfficeThreats();if(st.cameraOpen)cameraInterference()}else kill(id)}
function renderOfficeThreats(){if(!st)return;[el.leftThreat,el.rightThreat,el.ventThreat].forEach(x=>{x.classList.remove('visible');x.innerHTML=''}) ;for(const [id,e] of Object.entries(st.enemies)){let host=null;if(e.loc==='LEFT_DOOR')host=el.leftThreat;if(e.loc==='RIGHT_DOOR')host=el.rightThreat;if(e.loc==='VENT')host=el.ventThreat;if(host){const img=new Image();img.src=enemyDefs[id].sprite;img.draggable=false;host.append(img);host.classList.add('visible')}}}
function applyControls(){if(!st)return;const l=el.office.querySelector('.doorway.left'),r=el.office.querySelector('.doorway.right');l.classList.toggle('closed',st.leftDoor);r.classList.toggle('closed',st.rightDoor);l.classList.toggle('lit',st.leftLight);r.classList.toggle('lit',st.rightLight);el.leftDoor.classList.toggle('active',st.leftDoor);el.rightDoor.classList.toggle('active',st.rightDoor);el.leftLight.classList.toggle('active',st.leftLight);el.rightLight.classList.toggle('active',st.rightLight);el.ventBtn.classList.toggle('active',st.ventClosed);el.ventBtn.querySelector('span').textContent=st.ventClosed?'CLOSED':'OPEN'}
function cameraInterference(){el.cameraView.classList.remove('disturb');void el.cameraView.offsetWidth;el.cameraView.classList.add('disturb');setTimeout(()=>el.cameraView.classList.remove('disturb'),240);noiseBurst(.09,.045)}
function setCam(cam){if(!st||!cams[cam]||cam===st.selectedCam)return;st.selectedCam=cam;el.cameraView.classList.add('switching');setTimeout(()=>el.cameraView.classList.remove('switching'),135);noiseBurst(.065,.04);tone(410,.025,'square',.018);renderCamera()}
function renderCamera(){if(!st)return;const c=cams[st.selectedCam];el.camBg.src=c.img;el.camTitle.textContent=`${st.selectedCam.replace('CAM','CAM ')} — ${c.name}`;el.camDistance.textContent=`DISTANCE — ${c.distance}`;el.camDistance.dataset.distance=c.distance.toLowerCase();$$('#camMap button').forEach(b=>b.classList.toggle('selected',b.dataset.cam===st.selectedCam));el.enemyLayer.innerHTML='';for(const [id,e] of Object.entries(st.enemies)){if(!e.active||e.loc!==st.selectedCam)continue;const p=(positions[st.selectedCam]||{})[id]||[40,15,.7,0];const img=document.createElement('img');img.src=enemyDefs[id].sprite;img.className='cam-enemy';img.alt='';img.draggable=false;img.style.left=p[0]+'%';img.style.top=p[1]+'%';img.style.height=(p[2]*100)+'%';img.style.transform=`rotate(${p[3]}deg)`;el.enemyLayer.append(img)}el.signal.textContent=Math.floor(rand(86,99))+'%'}
function updateCamClock(){if(!st)return;const totalGameSeconds=(st.elapsed/st.nightMs)*6*3600;const hourIndex=Math.min(5,Math.floor(totalGameSeconds/3600));const rem=totalGameSeconds-hourIndex*3600;const mm=Math.floor(rem/60),ss=Math.floor(rem%60);const hh=hourIndex===0?12:hourIndex;el.camClock.textContent=`${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}:${String(ss).padStart(2,'0')} AM`}
function openCamera(){if(!st||st.dead||st.powerOut)return;st.cameraOpen=true;st.leftLight=st.rightLight=false;applyControls();el.cameraView.classList.remove('hidden');renderCamera();updateCamClock();cameraInterference();tone(520,.045,'square',.022)}
function closeCamera(force=false){if(!st)return;st.cameraOpen=false;el.cameraView.classList.add('hidden');if(!force){noiseBurst(.055,.04);tone(320,.035,'square',.017)}}
function kill(id){if(!st||st.dead||st.won)return;st.dead=true;closeCamera(true);stopLoops();el.office.style.filter='';const d=enemyDefs[id]||enemyDefs.guard;el.jumpEnemy.src=d.sprite;el.jumpscare.classList.remove('hidden');noiseBurst(.72,.42);tone(49,.7,'sawtooth',.17);vibrate([90,40,160,35,260]);setTimeout(()=>{el.jumpscare.classList.add('hidden');showOverlay('SHIFT FAILED','GAME OVER',`${d.name} добрался до офиса.`,'ПОВТОРИТЬ НОЧЬ',()=>startNight(st.night))},980)}
function winNight(){if(!st||st.won||st.dead)return;st.won=true;stopLoops();closeCamera(true);tone(740,.2,'sine',.07);setTimeout(()=>tone(930,.33,'sine',.07),170);const next=Math.min(5,st.night+1);saveProgress(next);if(st.night<5)showOverlay('06:00 AM',`NIGHT ${st.night} COMPLETE`,`Ночь ${st.night} пережита.`,'СЛЕДУЮЩАЯ НОЧЬ',()=>startNight(st.night+1));else showOverlay('06:00 AM','ALL FIVE NIGHTS COMPLETE','Ты пережил все пять ночей.','СЫГРАТЬ НОЧЬ 5 ЕЩЁ',()=>startNight(5))}
function showOverlay(small,title,text,btn,action){el.overlaySmall.textContent=small;el.overlayTitle.textContent=title;el.overlayText.textContent=text;el.overlayButton.textContent=btn;el.overlayButton.onclick=()=>{el.overlay.classList.add('hidden');action?.()};el.overlay.classList.remove('hidden')}
function backMenu(){stopLoops();el.overlay.classList.add('hidden');el.how.classList.add('hidden');el.office.style.filter='';setScreen('menu');refreshContinue()}

el.newGame.addEventListener('click',()=>{saveProgress(1);startNight(1)});el.continueGame.addEventListener('click',()=>startNight(loadSave().night||1));el.howBtn.addEventListener('click',()=>el.how.classList.remove('hidden'));el.howClose.addEventListener('click',()=>el.how.classList.add('hidden'));el.overlayMenu.addEventListener('click',backMenu);el.cameraToggle.addEventListener('click',openCamera);el.cameraClose.addEventListener('click',()=>closeCamera());
el.leftDoor.addEventListener('click',()=>{if(!st||st.powerOut)return;st.leftDoor=!st.leftDoor;applyControls();tone(st.leftDoor?105:155,.11,'square',.045)});el.rightDoor.addEventListener('click',()=>{if(!st||st.powerOut)return;st.rightDoor=!st.rightDoor;applyControls();tone(st.rightDoor?105:155,.11,'square',.045)});
function light(side,on){if(!st||st.powerOut||st.cameraOpen)return;if(side==='left')st.leftLight=on;else st.rightLight=on;applyControls();if(on)tone(235,.025,'square',.017)}
[['left',el.leftLight],['right',el.rightLight]].forEach(([side,b])=>{b.addEventListener('pointerdown',e=>{e.preventDefault();light(side,true)});b.addEventListener('pointerup',()=>light(side,false));b.addEventListener('pointercancel',()=>light(side,false));b.addEventListener('pointerleave',()=>light(side,false))});
el.ventBtn.addEventListener('click',()=>{if(!st||st.powerOut)return;st.ventClosed=!st.ventClosed;applyControls();tone(st.ventClosed?86:140,.09,'square',.04)});$$('#camMap button').forEach(b=>b.addEventListener('click',()=>setCam(b.dataset.cam)));
let sy=null;document.addEventListener('touchstart',e=>{if(e.touches.length===1)sy=e.touches[0].clientY},{passive:true});document.addEventListener('touchend',e=>{if(sy==null||!st)return;const dy=e.changedTouches[0].clientY-sy;sy=null;if(dy<-70&&!st.cameraOpen)openCamera();else if(dy>70&&st.cameraOpen)closeCamera()},{passive:true});
// iOS/Safari: prevent text selection, long-press image menu, drag/copy/context menu.
['contextmenu','copy','cut','dragstart','selectstart'].forEach(type=>document.addEventListener(type,e=>e.preventDefault(),{capture:true}));
window.addEventListener('beforeunload',()=>{if(st&&!st.dead&&!st.won)saveProgress(st.night)});if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));refreshContinue();
})();

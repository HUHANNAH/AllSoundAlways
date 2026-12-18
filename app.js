'use strict'
const $=s=>document.getElementById(s),body=document.body, R=Rhythm, audio=$('audio'),screenOnly=location.hash==='#display'
const paths={mic:'M8 6a4 4 0 0 1 8 0v6a4 4 0 0 1-8 0z M4 11a8 8 0 0 0 16 0M12 19v3',listen:'M3 16v-4a9 9 0 0 1 18 0v4M3 14h4v7H5a2 2 0 0 1-2-2zM21 14h-4v7h2a2 2 0 0 0 2-2z',music:'M9 17V5l12-3v13M9 17a3.5 3 0 1 1-7 0a3.5 3 0 1 1 7 0M21 15a3.5 3 0 1 1-7 0a3.5 3 0 1 1 7 0',moon:'M21 14a9 9 0 0 1-11-11 9.4 9.4 0 1 0 11 11z',help:'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3l-1 1v1M12 17h.1',gear:'M4 7h7m4 0h5M4 17h3m4 0h9M15 7a2 2 0 1 1-4 0a2 2 0 1 1 4 0M11 17a2 2 0 1 1-4 0a2 2 0 1 1 4 0',cast:'M3 10V4h18v15h-6M3 14a7 7 0 0 1 7 7M3 18a3 3 0 0 1 3 3',full:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',reset:'M4 11a8.5 8.5 0 1 1 2 7M4 5v6h6',eye:'M2 12Q12-4 22 12Q12 28 2 12M15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',info:'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M12 11v6M12 7h.1',next:'M9 5l7 7-7 7',tap:'M8 13V6a2 2 0 0 1 4 0v5l7 1v5l-3 5H9l-6-9q1-3 5 0M5 5a5 5 0 0 1 10 0',expand:'M14 3h7v7m0-7-7 7M10 21H3v-7m0 7 7-7',shrink:'M21 3l-7 7m0-7v7h7M3 21l7-7m-7 0h7v7',x:'M5 5l14 14M5 19 19 5',play:'M6 4L20 12 6 20Z',pause:'M8 5v14M16 5v14'}
function icon(name){return '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="'+(name==='pause'?4:1.8)+'" stroke-linecap="round" stroke-linejoin="round" fill="'+(name==='play'?'currentColor':'none')+'"><path d="'+paths[name]+'"/></svg>'}
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)))
let mode=0,q={bpm:80,meter:4,i:4,o:8},level=2,custom=false,track=0,song=-1,voice=0
let running=false,started=false,free=false,base=0,at=0,pending=null,loops=0,lastPhase,notifyTimer,display,taps=[],completed=false,epoch=0,ac,gain
let prefs={text:true,still:matchMedia('(prefers-reduced-motion: reduce)').matches,projection:false}
const now=()=>performance.now()/1000,internal=()=>mode>=2,night=()=>mode===3,limit=()=>night()?Number($('timer').value)*60:180
const pos=()=>internal()?loops*180+audio.currentTime:base+(running?now()-at:0)
const format=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(Math.floor(n%60)).padStart(2,'0')
const mark=(id,j)=>Array.from($(id).children).forEach((b,k)=>{b.classList.toggle('on',j===k);b.setAttribute('aria-pressed',j===k)})
const say=s=>{clearTimeout(notifyTimer);$('toast').textContent=s;notifyTimer=setTimeout(()=>$('toast').textContent='',2700)}
const txt=(el,v)=>{if(el.textContent!==v)el.textContent=v}
const change=(id,f)=>Array.from($(id).children).forEach((b,i)=>b.onclick=()=>f(i))
const draft=()=>pending?.q||q
function setVolume(){
 const fade=night()?Math.max(0,Math.min(1,(limit()-pos())/20)):1,v=Number($('volume').value)/100*fade
 if(gain)gain.gain.value=v;else audio.volume=v
}
function controls(){
 $('play').innerHTML=icon(running?'pause':'play')+(running?'暂停':completed?'再来一次':started?'继续':free?(internal()?'开始播放':'开始计时'):night()?'开始放松':internal()?'开始练习':'开始引导')
 $('guide').title=free?'恢复引导':'自由呼吸';$('guide').setAttribute('aria-label',$('guide').title)
 $('guide').style.opacity=free?.6:1
 body.classList.toggle('running',running)
 $('status').textContent=running?free?'自由呼吸':'进行中':completed?'已结束':started?'已暂停':'准备就绪'
 $('tip').textContent=free?'随心呼吸，点击右侧眼睛恢复引导':night()?'放松肩膀，让呼吸自然发生':mode===0?'光球变大时吸气，变小时轻轻唱出':mode===2&&voice===1?'舒适地发「呜」音，随时可以停下':'光球变大时吸气，变小时慢慢呼气'
 mark('voice',free?2:voice)
}
function update(){
 const p=draft(),b=60/p.bpm,own=internal(),tr=R.tracks[track]
 mark('nav',mode);mark('levels',custom?3:level)
 body.classList.toggle('dark',night())
 $('heading').textContent=night()?'睡前陪伴':own?'选择练习音乐':'节律设置'
 $('internal').hidden=!own;$('external').hidden=$('levels').hidden=$('restore').hidden=own
 $('train').hidden=night();$('sleep').hidden=!night()
 $('pick').innerHTML=icon('music')+'<span>'+(song<0?'选择常唱歌曲':R.songs[song].name)+'<small>仅载入节拍，请自行播放'+(mode?'音乐':'伴奏')+'</small></span>'+icon('next')
 $('bpm').value=p.bpm;$('meter').value=p.meter
 $('list').innerHTML=R.tracks.map((a,j)=>(night()?j===3:j<3)?'<button class="choose '+(track===j?'chosen':'')+'" data-track="'+j+'">'+icon(night()?'moon':'music')+'<span>'+a.name+' · '+a.level+'<small>'+a.bpm+' BPM　'+a.meter+'/4 拍　吸 '+a.i+' 拍 / 呼 '+a.o+' 拍</small></span>'+(track===j?'✓':'3:00')+'</button>':'').join('')
 $('list').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(+b.dataset.track!==track)loadTrack(+b.dataset.track)})
 $('rate').textContent='约 '+(p.bpm/(p.i+p.o)).toFixed(1)+' 次 / 分'
 $('breath').innerHTML=['i','o'].map((k,j)=>'<div class="row"><span>'+icon(j?'shrink':'expand')+(j?'呼气':'吸气')+'</span>'+(own?p[k]+' 拍':'<div class="step"><button data-step="'+k+',-1" aria-label="减少'+(j?'呼':'吸')+'气拍数">−</button><b style="flex:1;text-align:center">'+p[k]+' 拍</b><button data-step="'+k+',1" aria-label="增加'+(j?'呼':'吸')+'气拍数">＋</button></div>')+'<strong>'+(p[k]*b).toFixed(2)+' 秒</strong></div>').join('')
 $('metrics').innerHTML=['每拍','每小节','完整周期'].map((x,j)=>'<div>'+x+'<b>'+([1,p.meter,p.i+p.o][j]*b).toFixed(2)+' 秒</b></div>').join('')
 $('hint').textContent=pending?'新节律将在下次吸气时生效。':own?'节律已与音乐对齐。跟不上时可改为自由呼吸。':(Math.min(p.i,p.o)*b<1||Math.max(p.i,p.o)*b>7)?'所选时长可能较难跟随，请按舒适程度调整。':mode?'伴随外放音乐练习，可随时切换到自由呼吸。':'换气请以实际乐句为准。提示与歌词冲突时，可先自由呼吸。'
 $('source').textContent=own?'声伴原创器乐 · 本地播放':'外放模式 · 不录音、不播放歌曲'
 controls()
}
function config(p){
 if(running){pending={q:p,when:pending?.when??pos()+R.frame(q,pos()).end}}
 else{q=p;pending=null;base=0;started=completed=false}
 update()
}
function recommend(vals={}){
 const {bpm,meter}={...draft(),...vals};custom=false;config(R.suggest(bpm,meter,level))
}
function pause(){
 epoch++;if(!internal())base=pos();running=false;audio.pause();controls()
}
function stop(done=false){
 pause();started=false;completed=done;base=loops=0;lastPhase=null
 if(audio.src)audio.currentTime=0
 if(pending){q=pending.q;pending=null;update()}
 controls()
}
function play(){
 if(running)return pause()
 at=now();started=running=true;completed=false;controls()
 if(internal()){
  let token=++epoch
  if(!ac&&(location.protocol!=='file:'||audio.src.startsWith('blob:'))&&window.AudioContext){
   try{ac=new AudioContext();gain=ac.createGain();ac.createMediaElementSource(audio).connect(gain).connect(ac.destination);audio.volume=1}catch(e){gain=null}
  }
  if(ac&&ac.state==='suspended')ac.resume()
  setVolume()
  audio.play().catch(()=>{if(token===epoch){stop();say('播放失败，请检查 music 文件夹或重新点击播放')}})
 }
}
audio.onended=()=>{if(night()&&running&&180*(loops+1)<limit()){loops++;audio.currentTime=0;running=false;play()}else stop(true)}
function loadTrack(j){
 stop();track=j;q={...R.tracks[j]};audio.src=window.sounds?.[q.file]||'music/'+q.file+'.mp3';audio.load();update()
}
let saved
change('nav',j=>{
 if(mode===j)return
 stop();if(!internal())saved={...q}
 mode=j;free=false;voice=0;taps=[]
 if(internal())loadTrack(night()?3:0)
 else{q={...saved};level=j?1:0;recommend()}
})
change('levels',j=>{if(j===3){custom=true;update();say('用下方加减按钮调整拍数')}else{level=j;recommend()}})
change('voice',j=>{free=j===2;if(!free)voice=j;controls()})
$('volume').oninput=setVolume;$('timer').onchange=()=>{stop();say('定时已更新，请重新开始')}
if(!navigator.vibrate)$('haptic').textContent='此浏览器不支持轻振，保留音乐提示。'
$('play').onclick=play;$('reset').onclick=()=>stop()
$('guide').onclick=()=>{free=!free;controls();say(free?'自由呼吸 · 再点一次恢复提示':'已恢复引导')}
$('restore').onclick=()=>{if(custom)level=mode?1:0;recommend()}
function tempo(n){song=-1;recommend({bpm:Math.min(180,Math.max(40,Math.round(n||draft().bpm)))})}
$('bpm').onchange=e=>tempo(+e.target.value)
$('meter').onchange=e=>{song=-1;recommend({meter:+e.target.value})}
body.addEventListener('click',e=>{
 const step=e.target.closest('[data-step]');if(!step)return
 const [key,dir]=step.dataset.step.split(','),p={...draft()}
 if(key==='bpm')return tempo(p.bpm+Number(dir))
 custom=true;p[key]=Math.min(key==='i'?16:24,Math.max(1,p[key]+Number(dir)));config(p)
})
$('tap').onclick=()=>{
 const t=now();if(t-taps.at(-1)>2)taps=[]
 taps.push(t);if(taps.length>7)taps.shift()
 if(taps.length<4)return say('随音乐再点 '+(4-taps.length)+' 下')
 const n=Math.round(60*(taps.length-1)/(t-taps[0]))
 if(n<40||n>180)return say('超出 40–180 BPM，请重新跟拍')
 tempo(n);say('实测 '+n+' BPM · 已应用')
}
$('align').onclick=()=>{stop();play();say('已从吸气第 1 拍开始')}
function shift(n){
 if(!started)return say('开始后可校准时间差')
 if(pending)pending.when+=n
 base+=n;say(n>0?'提示已提前 0.1 秒':'提示已延后 0.1 秒')
}
$('earlier').onclick=()=>shift(.1);$('later').onclick=()=>shift(-.1)
function dialog(title,html){$('title').textContent=title;$('content').innerHTML=html;$('dialog').showModal()}
$('close').onclick=()=>$('dialog').close()
$('pick').onclick=()=>{
 dialog('常唱歌曲','<small>仅载入基本速度与拍号。乐句及变拍位置尚未标注。</small>'+R.songs.map(s=>'<button data-song="'+s.id+'">'+s.name+'<small>'+s.bpm+' BPM　'+s.meter+'/4</small></button>').join(''))
 $('content').querySelectorAll('button').forEach(b=>b.onclick=()=>{song=+b.dataset.song;const {bpm,meter}=R.songs[song];stop();level=mode?1:0;recommend({bpm,meter});$('dialog').close()})
}
$('help').onclick=()=>dialog('使用指南','<b>跟着唱 / 静静听</b><p>请在其他设备播放音乐。选歌载入基础参数，或连续点四次「跟拍测速」。听到强拍时点「首拍对齐」，光球会重新开始吸气。减号让提示提前，加号让提示延后。</p><b>节律练习</b><p>从《晨光》开始，先听一个周期。呼气时可在舒适音高轻发「呜」，无需唱到最后。眼睛按钮可暂停提示，音乐会继续。</p><b>睡前与展示</b><p>睡前请保持页面在前台。右上角可全屏，也可在独立窗口只看光球。双击独立窗口切换全屏。</p><b>先照顾自己的感受</b><p>光球不测量实际呼吸。无需憋气或用力。头晕、胸闷、气促加重时停止，若持续或严重请就医。呼吸系统疾病患者请遵循专业指导。</p>')
$('prefs').onclick=()=>{
 dialog('显示设置',['显示吸呼文字','减弱动态效果','独立大屏显示文字'].map((s,j)=>'<label><input type="checkbox" '+(Object.values(prefs)[j]?'checked':'')+'> '+s+'</label>').join('')+'<small>设置作用于本次打开的页面。系统会保留光球大小变化。</small>')
 $('content').querySelectorAll('input').forEach((b,j)=>b.onchange=()=>prefs[Object.keys(prefs)[j]]=b.checked)
}
function immerse(on){
 $('full').title=on?'退出全屏':'全屏引导';$('full').setAttribute('aria-label',$('full').title);$('full').innerHTML=icon(on?'x':'full')
 body.classList.toggle('immersive',on);body.classList.toggle('clean',on);$('leave').hidden=!on
 if(on)document.documentElement.requestFullscreen?.().catch(()=>{})
 else if(document.fullscreenElement)document.exitFullscreen()
}
$('full').onclick=()=>immerse(!body.classList.contains('immersive'));$('leave').onclick=()=>immerse(false)
$('stage').onclick=e=>{if(body.classList.contains('immersive')&&!e.target.closest('button'))body.classList.toggle('clean')}
document.onfullscreenchange=()=>{if(!document.fullscreenElement&&!screenOnly)immerse(false)}
document.onkeydown=e=>{if(e.key==='Escape'&&!screenOnly)immerse(false);if(e.code==='Space'&&!screenOnly&&!$('dialog').open&&!e.target.closest('button,input,select')){e.preventDefault();play()}}
$('project').onclick=()=>{if(display&&!display.closed)return display.focus();display=window.open(location.href.split('#')[0]+'#display','_blank','popup,width=1000,height=660');if(!display)say('独立窗口被拦截，请允许弹窗或使用全屏')}
let prev=0,previousState
// Keep the second window in sync when the main tab is covered.
setInterval(()=>{if(!screenOnly&&running&&document.hidden)paint(performance.now(),true)},250)
function paint(t,background=false){
 if(!background)requestAnimationFrame(paint)
 if(t-prev<30)return;prev=t
 let s
 if(screenOnly){
  if(!previousState||!window.opener||window.opener.closed){$('word').textContent='等待连接';$('count').textContent='';drawOrb(.72,0,true,true,false,false);return}
  s={...previousState}
  if(s.running){
   const elapsed=s.sec+(Date.now()-s.stamp)/1000,a=R.frame(s.q,elapsed)
   s.time=elapsed;s.scale=a.scale;s.word=a.inhale?'吸气':s.mode===0?'轻轻唱':s.mode===2&&s.voice?'呜 —':'呼气';s.count=a.left.toFixed(1)+' 秒'
  }
 }else{
  let sec=pos()
  if(pending&&sec>=pending.when){q=pending.q;base=sec=sec-pending.when;at=now();pending=null;update()}
  if(night()&&running){setVolume();if(sec>=limit()){stop(true);sec=0}}
  let a=R.frame(q,sec)
  if(lastPhase!==a.inhale&&night()&&running&&$('vibe').checked&&!free)navigator.vibrate?.(a.inhale?65:[38,75,38])
  lastPhase=running?a.inhale:null
  const dots=document.querySelector('.dots')
  if(dots.childElementCount!==q.meter)dots.innerHTML='<i></i>'.repeat(q.meter)
  dots.hidden=free||night()
  Array.from(dots.children).forEach((d,j)=>d.classList.toggle('lit',j===a.dot))
  const heading=internal()?q.name+'　'+format(completed?0:Math.ceil(Math.max(0,limit()-sec)))+' 剩余':(R.songs[song]?.name||'自由节律')+'　'+q.bpm+' BPM　'+q.meter+'/4 拍'
  txt($('now'),heading)
  s={stamp:Date.now(),q,running,mode,voice,sec,scale:started?a.scale:.8,time:started?sec:0,night:night(),free,prefs,word:completed?'已结束':a.inhale?'吸气':mode===0?'轻轻唱':mode===2&&voice?'呜 —':'呼气',count:completed?'':a.left.toFixed(1)+' 秒'}
  if(display&&!display.closed)display.postMessage({type:'shengban',s},location.protocol==='file:'?'*':location.origin)
 }
 $('word').parentElement.hidden=s.free||!(screenOnly?s.prefs.projection:s.prefs.text)
 txt($('word'),s.word);txt($('count'),s.count)
 drawOrb(s.scale,s.time,screenOnly||body.classList.contains('clean'),s.prefs.still,s.night,s.free)
}
if(screenOnly){
 body.className='screen';document.ondblclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
 window.onmessage=e=>{if(e.source===window.opener&&e.data?.type==='shengban')previousState=e.data.s}
}else update()
requestAnimationFrame(paint)

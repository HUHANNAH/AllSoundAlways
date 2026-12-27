'use strict'
const $=s=>document.getElementById(s),body=document.body, R=Rhythm, audio=$('audio'),screenOnly=location.hash==='#display'
const paths={mic:'M8 6a4 4 0 0 1 8 0v6a4 4 0 0 1-8 0z M4 11a8 8 0 0 0 16 0M12 19v3',listen:'M3 16v-4a9 9 0 0 1 18 0v4M3 14h4v7H5a2 2 0 0 1-2-2zM21 14h-4v7h2a2 2 0 0 0 2-2z',music:'M9 17V5l12-3v13M9 17a3.5 3 0 1 1-7 0a3.5 3 0 1 1 7 0M21 15a3.5 3 0 1 1-7 0a3.5 3 0 1 1 7 0',moon:'M21 14a9 9 0 0 1-11-11 9.4 9.4 0 1 0 11 11z',help:'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3l-1 1v1M12 17h.1',gear:'M4 7h7m4 0h5M4 17h3m4 0h9M15 7a2 2 0 1 1-4 0a2 2 0 1 1 4 0M11 17a2 2 0 1 1-4 0a2 2 0 1 1 4 0',cast:'M3 10V4h18v15h-6M3 14a7 7 0 0 1 7 7M3 18a3 3 0 0 1 3 3',full:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',reset:'M4 11a8.5 8.5 0 1 1 2 7M4 5v6h6',eye:'M2 12Q12-4 22 12Q12 28 2 12M15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',info:'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M12 11v6M12 7h.1',next:'M9 5l7 7-7 7',tap:'M8 13V6a2 2 0 0 1 4 0v5l7 1v5l-3 5H9l-6-9q1-3 5 0M5 5a5 5 0 0 1 10 0',expand:'M14 3h7v7m0-7-7 7M10 21H3v-7m0 7 7-7',shrink:'M21 3l-7 7m0-7v7h7M3 21l7-7m-7 0h7v7',x:'M5 5l14 14M5 19 19 5',play:'M6 4L20 12 6 20Z',pause:'M8 5v14M16 5v14'}
function icon(name){return '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="'+(name==='pause'?4:1.8)+'" stroke-linecap="round" stroke-linejoin="round" fill="'+(name==='play'?'currentColor':'none')+'"><path d="'+paths[name]+'"/></svg>'}
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)))
let mode=0,q={bpm:80,meter:4,i:4,o:8},level=2,measured=false,track=0,song=-1,voice=0
let running=false,started=false,free=false,base=0,at=0,pending=null,loops=0,lastPhase,notifyTimer,display,taps=[],completed=false,epoch=0,ac,gain
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
let prefs={text:true,still:reducedMotion.matches,projection:false}
reducedMotion.addEventListener?.('change',e=>{
 prefs.still=e.matches
 if($('dialog').open&&$('title').textContent==='显示设置')$('content').querySelectorAll('input')[1].checked=e.matches
})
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
 const own=internal()
 mark('nav',mode);mark('levels',level)
 body.classList.toggle('dark',night())
 $('heading').textContent=night()?'睡前放松':own?'选择练习音乐':'跟随音乐'
 $('internal').hidden=!own;$('external').hidden=own
 $('train').hidden=night();$('sleep').hidden=!night()
 $('pick').innerHTML=icon('music')+'<span>'+(R.songs[song]?.name||'选择常唱歌曲')+'</span>'+icon('next')
 $('list').innerHTML=R.tracks.map((a,j)=>(night()?j===3:j<3)?'<button class="choose '+(track===j?'chosen':'')+'" aria-pressed="'+(track===j)+'" data-track="'+j+'">'+icon(night()?'moon':'music')+'<span>'+a.name+'</span><small>'+a.level+'</small>'+(track===j?'✓':'')+'</button>':'').join('')
 $('list').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(+b.dataset.track!==track)loadTrack(+b.dataset.track)})
 $('source').textContent=own?'声息原创器乐 · 本地播放':'外放模式 · 无需麦克风'
 controls()
}
function config(p){
 if(running){pending={q:p,when:pending?.when??pos()+R.frame(q,pos()).end}}
 else{q=p;pending=null;base=0;started=completed=false}
 update()
}
function recommend(vals={}){
 const {bpm,meter}={...draft(),...vals};config(R.suggest(bpm,meter,level))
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
change('levels',j=>{if(j===level)return;level=j;recommend();if(running)say('下次吸气时切换')})
change('voice',j=>{free=j===2;if(!free)voice=j;controls()})
$('volume').oninput=setVolume;$('timer').onchange=()=>{stop();say('定时已更新，请重新开始')}
if(!navigator.vibrate)$('haptic').textContent='此浏览器不支持轻振，保留音乐提示。'
$('play').onclick=play;$('reset').onclick=()=>stop()
$('guide').onclick=()=>{free=!free;controls();say(free?'自由呼吸 · 再点一次恢复提示':'已恢复引导')}
$('tap').onclick=()=>{
 const t=now();if(t-taps.at(-1)>2)taps=[]
 taps.push(t);if(taps.length>7)taps.shift()
 if(taps.length<4)return say('随音乐再点 '+(4-taps.length)+' 下')
 const n=Math.round(60*(taps.length-1)/(t-taps[0]))
 if(n<40||n>180){taps=[];return say('请跟着音乐均匀点按，再试一次')}
 song=-1;measured=true;recommend({bpm:n,meter:4})
 say(running?'已跟上音乐，下次吸气时切换':'已跟上音乐')
}
$('align').onclick=()=>{stop();play();say('已重新对齐')}
function dialog(title,html){$('title').textContent=title;$('content').innerHTML=html;$('dialog').showModal()}
$('close').onclick=()=>$('dialog').close()
$('pick').onclick=()=>{
 dialog('常唱歌曲','<small>选歌后，请在其他设备播放音乐。</small>'+R.songs.map(s=>'<button data-song="'+s.id+'">'+s.name+(song===s.id?'✓':icon('next'))+'</button>').join(''))
 $('content').querySelectorAll('button').forEach(b=>b.onclick=()=>{taps=[];measured=false;song=+b.dataset.song;const {bpm,meter}=R.songs[song];stop();level=mode?1:0;recommend({bpm,meter});$('dialog').close()})
}
$('help').onclick=()=>dialog('使用指南','<b>跟着唱 / 静静听</b><p>请另行播放音乐。选择常唱歌曲，或随音乐连续点四下「跟拍测速」。听到重音时点「首拍对齐」，光球会重新开始吸气。换气以舒适为准。</p><b>节律练习</b><p>从《晨光》开始，先听一个周期。呼气时可在舒适音高轻发「呜」，无需唱到最后。眼睛按钮可暂停提示，音乐会继续。</p><b>睡前与展示</b><p>睡前请保持页面在前台。右上角可全屏，也可在独立窗口只看光球。双击独立窗口切换全屏。</p><b>先照顾自己的感受</b><p>光球不测量实际呼吸。无需憋气或用力。头晕、胸闷、气促加重时停止，若持续或严重请就医。呼吸系统疾病患者请遵循专业指导。</p>')
$('prefs').onclick=()=>{
 dialog('显示设置',['显示吸呼文字','关闭背景动效','独立大屏显示文字'].map((s,j)=>'<label><input type="checkbox" '+(Object.values(prefs)[j]?'checked':'')+'> '+s+'</label>').join('')+'<small>设置作用于本次打开的页面。系统会保留光球大小变化。</small>')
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
document.onkeydown=e=>{if($('lesson').open)return;if(e.key==='Escape'&&!screenOnly)immerse(false);if(e.code==='Space'&&!screenOnly&&!$('dialog').open&&!e.target.closest('button,input,select')){e.preventDefault();play()}}
$('project').onclick=()=>{if(display&&!display.closed)return display.focus();display=window.open(location.href.split('#')[0]+'#display','_blank','popup,width=1000,height=660');if(!display)say('独立窗口被拦截，请允许弹窗或使用全屏')}
let prev=0,previousState
// Keep the second window in sync when the main tab is covered.
setInterval(()=>{if(!screenOnly&&running&&document.hidden)paint(performance.now(),true)},250)
function paint(t,background=false){
 if(!background)requestAnimationFrame(paint)
 if(t-prev<30)return;prev=t
 let s
 if(screenOnly){
  if(!previousState||!window.opener||window.opener.closed){$('word').textContent='等待连接';drawOrb(.72,true,true,0,false,false);return}
  s={...previousState};body.classList.toggle('dark',s.night)
  if(s.running){
   const elapsed=s.sec+(Date.now()-s.stamp)/1000,a=R.frame(s.q,elapsed)
   s.time=elapsed;s.scale=a.scale;s.word=a.inhale?'吸气':s.mode===0?'轻轻唱':s.mode===2&&s.voice?'呜 —':'呼气'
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
  const heading=internal()?q.name+'　'+format(completed?0:Math.ceil(Math.max(0,limit()-sec)))+' 剩余':(R.songs[song]?.name||(measured?'跟拍节律':''))
  txt($('now'),heading)
  s={stamp:Date.now(),q,running,idle:!started&&!completed,mode,voice,sec,scale:started?a.scale:.8,time:started?sec:0,night:night(),free,prefs,word:completed?'已结束':a.inhale?'吸气':mode===0?'轻轻唱':mode===2&&voice?'呜 —':'呼气'}
  if(display&&!display.closed)display.postMessage({type:'shengban',s},location.protocol==='file:'?'*':location.origin)
 }
 $('word').parentElement.hidden=s.free||!(screenOnly?s.prefs.projection:s.prefs.text)
 txt($('word'),s.word)
 drawOrb(s.scale,screenOnly||body.classList.contains('clean'),s.prefs.still||reducedMotion.matches,s.mode,s.free,s.running||s.idle)
}
if(screenOnly){
 body.className='screen';document.ondblclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
 window.onmessage=e=>{if(e.source===window.opener&&e.data?.type==='shengban')previousState=e.data.s}
}else update()
requestAnimationFrame(paint)

// The lesson is independent of the exercise clock. Closing never starts audio.
const lessonPages=[
 ['坐稳，放松肩膀。','背部靠稳，双脚平放，\n全身肌肉放松。'],
 ['一只手，轻放腹部。','把一只手轻轻放在\n肋骨下方、肚脐上方。'],
 ['轻轻吸气，\n感受腹部将手带起。','用鼻子吸气，腹部自然鼓起\n一点，肩膀保持放松。'],
 ['轻轻呼气，\n感受手与腹部慢慢回落。','用鼻子或嘴呼出气，让腹部\n自然回落，注意腹部放松。']
]
let lessonPage=0
function showLesson(i){
 lessonPage=i
 const [title,detail]=lessonPages[i]
 $('lessonTitle').textContent='第'+'一二三四'[i]+'步：\n'+title
 if(i===3){
  const tail=document.createElement('span')
  tail.textContent='慢慢回落。'
  $('lessonTitle').textContent=$('lessonTitle').textContent.slice(0,-tail.textContent.length)
  $('lessonTitle').append(tail)
 }
 $('lessonDetail').textContent=detail
 Array.from($('lessonArt').children).forEach((item,n)=>item.hidden=n!==i)
 const bar=$('lessonSteps')
 bar.setAttribute('aria-valuenow',i+1)
 Array.from(bar.children).forEach((item,n)=>item.classList.toggle('current',i===n))
 $('lessonBack').disabled=i===0
 $('lessonNext').textContent=i===3?'完成':'下一步'
 $('lesson').scrollTop=0
 if(!i&&$('lesson').open)$('lessonNext').focus()
}
$('learn').onclick=()=>{
 if(running)pause()
 showLesson(0)
 $('lesson').showModal()
}
$('lessonExit').onclick=()=>$('lesson').close()
$('lessonBack').onclick=()=>{if(lessonPage>0)showLesson(lessonPage-1)}
$('lessonNext').onclick=()=>lessonPage===3?$('lesson').close():showLesson(lessonPage+1)
$('lesson').onkeydown=e=>{
 if(e.key==='ArrowLeft'&&lessonPage>0)showLesson(lessonPage-1)
 if(e.key==='ArrowRight'&&lessonPage<3)showLesson(lessonPage+1)
}

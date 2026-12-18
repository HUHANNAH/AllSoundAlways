// Quarter notes are beats. null = unanalysed, never infer phrase or meter changes.
const Rhythm=(()=>{
 const songs=[['潇洒走一回',121,4],['走进新时代',96,4],['往事只能回味',132,4],['迟到',152,4],['恋曲1990',108,4],['迟来的爱',80,4],['糊涂的爱',75,4],['绣红旗',88,4],['弹起我心爱的土琵琶',60,4],['英雄赞歌',86,4],['南泥湾',80,2]].map(([name,bpm,meter],id)=>({id,name,bpm,meter,unit:4,source:'用户提供',mixed:null,meterChanges:null,tempoChanges:null,version:null,phrases:null,breaths:null}))
 const tracks=[['dawn','晨光','入门',72,3,3,3],['wind','微风','进阶',80,4,3,5],['cloud','云舒','延展',80,4,4,8],['moon','月色','睡前',72,3,3,3]].map(([file,name,level,bpm,meter,i,o])=>({file,name,level,bpm,meter,i,o,duration:180,offset:0}))
 const goals=[[2,3],[3,4],[3,6]]
 function suggest(bpm,meter,level){
  const beat=60/bpm,[a,b]=goals[level]
  let lowest=Infinity,result
  for(let i=1;i<=16;i++)for(let o=i;o<=24;o++){
   const cost=(i*beat-a)**2+(o*beat-b)**2+((i+o)%meter?.10:0)+(i%meter?.025:0)
   if(cost<lowest){lowest=cost;result={bpm,meter,i,o}}
  }return result
 }
 function frame({bpm,meter,i,o},seconds){
  const beat=60/bpm, k=seconds/beat,cycle=i+o, pos=((k%cycle)+cycle)%cycle, inhale=pos<i
  const p=inhale?pos/i:(pos-i)/o,s=p*p*(3-2*p)
  return {beat,bar:meter*beat,rate:bpm/cycle,dot:(Math.floor(k)%meter+meter)%meter,inhale,scale:inhale?s:1-s,left:(inhale?i-pos:cycle-pos)*beat,end:(cycle-pos)*beat}
 }
 return {songs,tracks,goals,suggest,frame}
})()
if(typeof module!='undefined')module.exports=Rhythm

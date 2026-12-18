const drawOrb=(()=>{
 const canvas=document.querySelector('canvas'),g=canvas.getContext('2d'),tau=Math.PI*2
 let w,h,ratio
 function resize(){ratio=Math.min(2,devicePixelRatio||1);w=canvas.clientWidth;h=canvas.clientHeight;canvas.width=w*ratio;canvas.height=h*ratio}
 new ResizeObserver(resize).observe(canvas);resize()
 function circle(r,fill,stroke,width=1){g.beginPath();g.arc(0,0,r,0,tau);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}}
 return function(scale,time,clean,still,night,free){
  if(!w||!h)return
  const t=still?0:time,m=Math.min(w,h*(clean?1.2:1)),r=m*(clean?.31:.237)*(free?.77:still?.84+.13*scale:.68+.32*scale)
  g.setTransform(ratio,0,0,ratio,0,0);g.clearRect(0,0,w,h);g.translate(w/2,h*(clean?.5:.43));g.globalAlpha=night?.64:1
  const halo=g.createRadialGradient(0,0,r*.65,0,0,r*1.75)
  halo.addColorStop(0,'#fff9a9');halo.addColorStop(.45,'#ffac3870');halo.addColorStop(1,'#ffd06800')
  circle(r*1.75,halo);circle(r*1.21,null,'#fffad594',1.25);circle(r*1.11,'#ffefac45','#fffce7ce',2)
  g.save()
  for(let j=0;j<8;j++){
   g.beginPath()
   for(let n=0;n<=102;n++){
    let a=n*tau/102,R=r*(1.055+.048*Math.sin(a*4+t*.47+j*.51)+.055*Math.cos(a*3-t*.61+j*.35))
    g.lineTo(R*Math.cos(a),R*Math.sin(a))
   }
   g.strokeStyle='#fff7d292';g.lineWidth=1;g.stroke()
  }
  circle(r,null,'#fffecc',3);g.clip()
  let ball=g.createRadialGradient(-.24*r,-.37*r,0,0,0,r)
  ;['#fffbd1','#fff2a9','#ffd664','#ffb348','#f57b27'].forEach((c,j)=>ball.addColorStop([0,.35,.68,.88,1][j],c))
  circle(r,ball)
  for(let j=0;j<27;j++){
   let u=j/26;g.beginPath()
   for(let a=-1.05;a<=1.06;a+=.025){
    let y=.15+u*.79+.19*Math.sin(3.7*a+t*.66+u*4)-.26*a*a+.065*Math.sin(6*a-t*.49)
    g.lineTo(r*a,r*y)
   }
   g.strokeStyle=j%5===0?'#fff5ae9f':'#fff0ad66';g.lineWidth=j%5===0?1.7:.65;g.stroke()
  }
  g.restore()
  for(let j=1;j<=93;j++){
   const a=j*2.4+t*.042*((j%3)-1),R=r*(.83+((j*157)%59)/61*.75),z=(1+Math.sin(t*1.4+j*22))*.46+.15
   g.save();g.translate(R*Math.sin(a),R*Math.cos(a));circle((j%5*.39+.75)*z,'#fffde6');g.restore()
  }
  for(let j=0;j<3;j++){
   let a=t*.12+2.1*j+.9
   g.save();g.translate(1.21*r*Math.cos(a),1.21*r*Math.sin(a));circle(4,'#fffef2');circle(8,'#fffde633');g.restore()
  }
 }
})()

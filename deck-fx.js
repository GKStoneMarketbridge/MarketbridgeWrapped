/* Shared card animations. Used by the host deck and by the phone follow-along view. No deck content lives here. */
var timers=[];
function clearTimers(){timers.forEach(function(t){clearInterval(t);clearTimeout(t)});timers=[]}
function setHint(t){var h=document.getElementById("hint"); if(h) h.textContent=t}

function countUp(root,sel=".count",delay=250,dur0=900){
  root.querySelectorAll(sel).forEach(el=>{
    const to=+el.dataset.to, suf=el.dataset.suffix||"", dec=+(el.dataset.dec||0);
    const fmt=v=>v.toLocaleString("en-GB",{minimumFractionDigits:dec,maximumFractionDigits:dec})+suf;
    if(matchMedia("(prefers-reduced-motion:reduce)").matches){el.textContent=fmt(to);return}
    const t0=performance.now()+delay, dur=dur0;
    const step=now=>{
      const p=Math.min(Math.max((now-t0)/dur,0),1), e=1-Math.pow(1-p,3);
      el.textContent=fmt(dec?+(to*e).toFixed(dec):Math.round(to*e));
      if(p<1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

function teeter(el){
  const bar=el.querySelector(".tbar"), a=bar.querySelector(".a"), fin=+bar.dataset.l;
  if(el._tt) clearTimeout(el._tt); if(el._ta) el._ta.cancel();
  el.classList.remove("rev");
  el.querySelectorAll(".rc").forEach(x=>x.textContent="?");
  a.style.width="50%";
  const reduce=matchMedia("(prefers-reduced-motion:reduce)").matches;
  const reveal=()=>{el.classList.add("rev");el.querySelectorAll(".rc").forEach(x=>{x.textContent="0";x.classList.remove("pop");void x.offsetWidth;x.classList.add("pop")});countUp(el,".rc",0,800)};
  if(reduce){a.style.width=fin+"%";reveal();return}
  const e="cubic-bezier(.45,0,.35,1)";
  const w=[50,14,84,28,70,fin+(fin>50?-5:5),fin];
  el._ta=a.animate(w.map(v=>({width:v+"%",easing:e})),{duration:2000,delay:250,fill:"forwards"});
  el._ta.onfinish=()=>{a.style.width=fin+"%"};
  el._tt=setTimeout(reveal,2350);
}

function finaleReset(el){
  el.classList.remove("bgm","wordson","wfade","wback","dotting","pop","done");
  const g=el.querySelector(".tiles"); g.style.height="";
  g.querySelectorAll(".tile").forEach(t=>{
    t.getAnimations({subtree:true}).forEach(a=>{ if(a.constructor.name!=="CSSAnimation"&&a.constructor.name!=="CSSTransition") a.cancel() });
    ["position","left","top","width","height","minHeight","transform","transition","background","borderRadius","willChange"].forEach(p=>t.style[p]="");
    const lb=t.querySelector(".lab"); if(lb){["position","left","top","width","maxHeight","margin"].forEach(p=>lb.style[p]="")}
    if(!t.querySelector(".disc")){const d=document.createElement("i");d.className="disc";t.appendChild(d)}
  });
}

function finaleEnter(el){
  finaleReset(el); el._phase="grid";
  const inner=el.querySelector(".inner").getBoundingClientRect(), sl=el.getBoundingClientRect();
  el.style.setProperty("--cx",(sl.left+sl.width/2-inner.left)+"px");
  el.style.setProperty("--cy",(sl.top+sl.height/2-inner.top)+"px");
  setHint("Tap when you're ready");
}

function finaleSkip(el){if(window.onFinalePhase)onFinalePhase("done");clearTimers();el.querySelectorAll(".tile").forEach(t=>t.getAnimations({subtree:true}).forEach(a=>a.cancel()));el._phase="done";el.classList.add("done")}

function finaleRun(el){
  if(matchMedia("(prefers-reduced-motion:reduce)").matches){finaleSkip(el);return}
  el._phase="run"; setHint(""); if(window.onFinalePhase)onFinalePhase("run");
  const at=(ms,f)=>timers.push(setTimeout(f,ms));
  el.classList.add("bgm");
  at(800,()=>el.classList.add("wordson"));
  at(3900,()=>{el.classList.add("wfade");el.classList.remove("bgm")});
  at(4800,()=>finaleDots(el));
  at(8200,()=>el.classList.add("pop"));
  at(9400,()=>{el._phase="done"; setHint("Tap to continue")});
}

function finaleDots(el){
  const g=el.querySelector(".tiles"), sl=el.getBoundingClientRect(), gr=g.getBoundingClientRect();
  const cx=sl.left+sl.width/2, cy=sl.top+sl.height/2;
  const ts=[...g.querySelectorAll(".tile")];
  const info=ts.map(t=>({tr:t.getBoundingClientRect(), nr:t.querySelector(".num").getBoundingClientRect(), lr:t.querySelector(".lab").getBoundingClientRect()}));
  g.style.height=gr.height+"px";
  ts.forEach((t,i)=>{ const {tr,lr}=info[i], lab=t.querySelector(".lab");
    t.style.height=tr.height+"px"; t.style.minHeight=tr.height+"px";
    // pin the label where it is, then let it shrink back and fade
    lab.style.position="absolute"; lab.style.left=(lr.left-tr.left)+"px"; lab.style.top=(lr.top-tr.top)+"px";
    lab.style.width=lr.width+"px"; lab.style.maxHeight="none"; lab.style.margin="0";
    lab.animate([{opacity:1,transform:"scale(1)"},{opacity:0,transform:"scale(.55)"}],{duration:450,easing:"cubic-bezier(.4,0,.6,1)",fill:"both"});
  });
  el.classList.add("dotting");   // label is out of the flow now, so each number sits in the middle of its box
  const TRAVEL=1800, WAIT=1500;
  ts.forEach((t,i)=>{
    const num=t.querySelector(".num"), n1=num.getBoundingClientRect(), n0=info[i].nr;
    const dy=(n0.top+n0.height/2)-(n1.top+n1.height/2);
    num.animate([{transform:"translateY("+dy+"px)"},{transform:"translateY(0px)"}],{duration:750,easing:"cubic-bezier(.45,0,.2,1)",fill:"backwards"});
    const r=info[i].tr, dx=cx-(r.left+r.width/2), dyy=cy-(r.top+r.height/2);
    const opt={duration:TRAVEL,delay:WAIT+i*16,fill:"both"};
    t.style.willChange="transform";
    t.animate([{transform:"translate(0px,0px)"},{transform:"translate("+dx+"px,"+dyy+"px)"}],{...opt,easing:"cubic-bezier(.55,0,.2,1)"});
    const dc=t.querySelector(".disc"), own=getComputedStyle(dc).backgroundColor;
    dc.animate([{backgroundColor:own},{backgroundColor:own,offset:.9},{backgroundColor:t.dataset.b}],opt);
  });
}

function spinReel(el){
  el.querySelectorAll(".rc").forEach(x=>x.textContent="0");el.classList.remove("landed");
  const reel=el.querySelector(".reel"), n=+reel.dataset.n;
  const end="translateY(-"+((n-1)/n*100)+"%)";
  el.classList.remove("landed");
  reel.style.transition="none"; reel.style.transform="translateY(0)"; void reel.offsetWidth;
  if(matchMedia("(prefers-reduced-motion:reduce)").matches){reel.style.transform=end;el.classList.add("landed");el.querySelectorAll(".rc").forEach(x=>x.textContent=x.dataset.to);return}
  timers.push(setTimeout(()=>{reel.style.transition="transform 1.9s cubic-bezier(.12,.7,.15,1)";reel.style.transform=end},500));
  timers.push(setTimeout(()=>{el.classList.add("landed");countUp(el,".rc",80,1200)},2300));
}

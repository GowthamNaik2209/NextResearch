import { InlineScript } from "@/components/InlineScript";

// The opening screen: the first time the home page is loaded in a browser session, a full green screen
// types out the headline, then settles into the page (the typed line glides onto the real <h1> while
// the screen clears). A click, tap, key press or scroll settles it at once; left alone it settles a
// moment after the typing ends.
//
// The page underneath is the normal server HTML: this adds one empty, hidden box. Everything else is
// done by the script below, which runs while the HTML is parsed (so the screen is there at the first
// paint) and is skipped for a reader who asks for less motion, for a link to a part of the page
// (#how, ?report=; campaign tags alone do not count) and on every later load in the session. It never moves focus, holds scrolling only
// while it is on screen, and takes itself away after ten seconds whatever happens.

/** Marks the hero's parts that rise into place as the opening settles; `--op-d` staggers them. */
export const OPENING_RISE = "op-r";

const CSS = `
#opening{display:none}
html[data-opening] #opening{display:block;position:fixed;inset:0;z-index:100;overflow:hidden;cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent;transition:background-color .7s ease}
html[data-opening="in"] #opening{background-color:transparent}
html[data-opening] main h1{opacity:0}
html[data-opening] .op-r{opacity:0;transform:translateY(16px)}
html[data-opening="in"] .op-r{opacity:1;transform:none;transition:opacity .6s ease var(--op-d,.15s),transform .6s cubic-bezier(.2,.7,.2,1) var(--op-d,.15s)}
#opening .op-t{position:absolute;margin:0;max-width:none;white-space:pre;transform-origin:0 0;will-change:transform}
html[data-opening="in"] #opening .op-t{transition:transform .9s cubic-bezier(.3,.7,.1,1)}
#opening .op-c{position:relative}
#opening .op-c::after{content:"";position:absolute;left:.07em;top:.16em;width:.06em;height:.78em;background:var(--gold);animation:op-blink 1s steps(1) infinite}
#opening .op-hint{position:absolute;left:0;right:0;bottom:calc(54px + env(safe-area-inset-bottom,0px));margin:0;text-align:center;font-size:1rem;color:var(--on-deep-soft);opacity:0;transition:opacity .6s}
@keyframes op-blink{50%{opacity:0}}
`;

// h: the page's <h1>; t: the typed copy of it, laid out exactly as the <h1> is (same classes, same box,
// its lines broken where the <h1>'s are) and moved to the middle of the screen with a transform, so
// settling is that transform going away.
const SCRIPT = `(function(){
var d=document,r=d.documentElement,K="nr-opening",o=d.getElementById("opening"),h,t,a,b,c,hint,text,n=0,done=0,T=[],S;
try{if(!o||sessionStorage.getItem(K)||location.hash||!/^\\??((utm_\\w+|fbclid|gclid|igshid)=[^&]*&?)*$/.test(location.search)||matchMedia("(prefers-reduced-motion: reduce)").matches)return;sessionStorage.setItem(K,"1")}catch(e){return}
function later(f,ms){var i=setTimeout(f,ms);T.push(i);return i}
function end(){if(done>1)return;done=2;T.forEach(clearTimeout);r.removeAttribute("data-opening");o.textContent="";
removeEventListener("keydown",key,true);removeEventListener("wheel",wheel,true);removeEventListener("scroll",end);removeEventListener("resize",size)}
function lines(){var m=h.firstChild,w=h.textContent||"",s=w.split(""),g,i,p=null,y;
if(m&&m.nodeType===3&&m.length===w.length){g=d.createRange();for(i=0;i<w.length;i++){if(w.charAt(i)===" ")continue;g.setStart(m,i);g.setEnd(m,i+1);y=g.getBoundingClientRect();
if(p!==null&&y.top>p+y.height/2&&w.charAt(i-1)===" ")s[i-1]="\\n";p=y.top}}
text=s.join("");a.textContent=text.slice(0,n);b.textContent=text.slice(n)}
function place(){if(!t)return;lines();var q=h.getBoundingClientRect();
t.style.left=q.left+"px";t.style.top=q.top+"px";t.style.width=q.width+"px";t.style.transform="none";
var g=d.createRange();g.selectNodeContents(t);var x=g.getBoundingClientRect(),W=r.clientWidth,H=innerHeight;
if(!x.width||!x.height)return;
var s=Math.max(1,Math.min(2,(W-40)/x.width,H*.5/x.height));
t.style.transform="translate("+(W/2-q.left-s*(x.left-q.left+x.width/2))+"px,"+(H*.46-q.top-s*(x.top-q.top+x.height/2))+"px) scale("+s+")"}
function size(){if(!done)place()}
function enter(){if(done)return;done=1;T.forEach(clearTimeout);
try{if(!t){end();return}
n=text.length;c.remove();hint.style.opacity="0";
place();t.getBoundingClientRect();r.setAttribute("data-opening","in");t.style.transform="none";later(end,1000)}catch(e){end()}}
function key(e){if(/^( |Spacebar|PageDown|PageUp|ArrowDown|ArrowUp|Home|End)$/.test(e.key)&&!/^(INPUT|TEXTAREA|SELECT)$/.test((e.target||{}).tagName||""))e.preventDefault();enter()}
function wheel(e){e.preventDefault();enter()}
function type(){if(done)return;n++;a.textContent=text.slice(0,n);b.textContent=text.slice(n);
if(n<text.length)later(type,65);else{hint.style.opacity="1";later(enter,1600)}}
function start(){if(done)return;h=d.querySelector("main h1");if(!h){requestAnimationFrame(start);return}
clearTimeout(S);setTimeout(end,10000);text=h.textContent||"";t=d.createElement("p");t.className=h.className+" op-t";
a=d.createElement("span");c=d.createElement("span");c.className="op-c";b=d.createElement("span");b.style.visibility="hidden";b.textContent=text;
t.append(a,c,b);hint=d.createElement("p");hint.className="op-hint";hint.textContent=(matchMedia("(pointer: coarse)").matches?"Tap":"Click")+" anywhere to enter";
o.append(t,hint);place();if(d.fonts&&d.fonts.ready)d.fonts.ready.then(function(){if(!done)place()});later(type,600)}
try{r.setAttribute("data-opening","type");S=setTimeout(end,10000);
o.addEventListener("pointerdown",enter);o.addEventListener("touchmove",function(e){e.preventDefault()},{passive:false});
addEventListener("keydown",key,true);addEventListener("wheel",wheel,{capture:true,passive:false});addEventListener("scroll",end);addEventListener("resize",size);
start()}catch(e){end()}
})()`;

export function Opening() {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      {/* Filled and emptied by the script alone, so React leaves what is inside it be. */}
      <div id="opening" aria-hidden className="on-deep" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: "" }} />
      <InlineScript html={SCRIPT} />
    </>
  );
}

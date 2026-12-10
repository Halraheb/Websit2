// رسوم المجسمات ثلاثية الأبعاد لأسئلة الهندسة (SVG، بلا مكتبات).
// إسقاط متعامد بزاويتي دوران وميل: الأوجه المرئية مظللة حسب اتجاه الضوء، والأحرف المخفية متقطعة،
// والأبعاد مكتوبة على الأحرف. الألوان من متغيرات --fig-* في quiz.css فتتبع الوضعين الفاتح والداكن.
//
// figureSVG(fig) يعيد نص SVG. أنواع fig.t:
//   box     {a,b,c}            متوازي مستطيلات/مكعب: a الطول، b العمق، c الارتفاع · diag:true قطر فراغي · face:"top" تظليل وجه
//   prism   {a,b,h}            منشور ثلاثي قائم قاعدته مثلث قائم ضلعاه a و b، وطوله h
//   pyramid {a,h}              هرم رباعي قاعدته مربع طول ضلعه a وارتفاعه h · slant:true الارتفاع الجانبي
//   cyl     {r,h}              أسطوانة
//   cone    {r,h}              مخروط · slant:true الراسم
//   sphere  {r}                كرة · hemi:true نصف كرة
//   cubes   {g:[[...],...]}    مكعبات متراصة: g[صف][عمود] = عدد المكعبات فوق تلك الخانة (الصف الأول هو الأمامي)
// الحقول المشتركة: L {اسم البعد: "نص"} لكتابة الأبعاد، yaw و pitch بالدرجات، cap تعليق تحت الشكل.

const FIG=(()=>{
  const D=Math.PI/180, N=24*4;  // عدد نقاط الدائرة
  const digits=s=>String(s).replace(/[0-9]/g,d=>"٠١٢٣٤٥٦٧٨٩"[d]).replace(/(?<=[٠-٩])\.(?=[٠-٩])/g,"٫");
  const escF=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  let uid=0;

  // الكاميرا: yaw حول المحور الرأسي z، ثم pitch (النظر من أعلى). العمق الأكبر = أقرب للناظر.
  function camera(yaw,pitch){
    const cy=Math.cos(yaw*D), sy=Math.sin(yaw*D), cp=Math.cos(pitch*D), sp=Math.sin(pitch*D);
    const rot=([x,y,z])=>[x*cy-y*sy, x*sy+y*cy, z];
    const view=[0,-cp,sp];                       // اتجاه الناظر بعد الدوران
    const light=norm([-0.55,-0.75,0.9]);          // ضوء من أعلى اليسار والأمام
    return {
      p:(v)=>{const [x,y,z]=rot(v);return [x, -(z*cp+y*sp)];},      // إحداثيات الشاشة (y للأسفل)
      depth:(v)=>{const [,y,z]=rot(v);return -y*cp+z*sp;},
      faces:(n)=>dot(rot(n),view)>1e-6,
      shade:(n)=>Math.max(0,dot(rot(n),light)),
    };
  }
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  function norm(v){const l=Math.hypot(...v)||1;return v.map(x=>x/l);}
  const mid=(a,b)=>a.map((x,i)=>(x+b[i])/2);

  // مشهد ثنائي الأبعاد: عناصر مرسومة بالترتيب، تُحوَّل للإطار في النهاية.
  function Scene(cam){
    const items=[], labels=[], pts=[];
    const P=v=>{const q=cam.p(v);pts.push(q);return q;};
    return {cam,items,labels,pts,P,
      add(kind,pp,attrs){items.push({kind,pp,attrs});},
      label(v,text,opt={}){labels.push({q:cam.p(v),text,...opt});},
      label2(q,text,opt={}){labels.push({q,text,...opt});},
    };
  }
  // درجة الإضاءة (0..1) إلى لون الوجه: مزج بين لون الظل ولون الضوء.
  const tone=i=>`color-mix(in srgb,var(--fig-hi) ${Math.round(18+i*82)}%,var(--fig-lo))`;

  // ---------- متعددات الأوجه ----------
  // V: الرؤوس، F: الأوجه (فهارس). يرسم الأحرف المخفية متقطعة، ثم الأوجه المرئية مظللة.
  function poly(sc,V,F,opt={}){
    const c=V.reduce((a,v)=>a.map((x,i)=>x+v[i]/V.length),[0,0,0]);
    const info=F.map(f=>{
      let n=norm(cross(sub(V[f[1]],V[f[0]]),sub(V[f[2]],V[f[0]])));
      const fc=f.reduce((a,k)=>a.map((x,i)=>x+V[k][i]/f.length),[0,0,0]);
      if(dot(n,sub(fc,c))<0)n=n.map(x=>-x);
      return {f,n,vis:sc.cam.faces(n)};
    });
    const edges=new Map();
    info.forEach(({f,vis})=>f.forEach((k,i)=>{const j=f[(i+1)%f.length], key=k<j?k+"-"+j:j+"-"+k;
      edges.set(key,(edges.get(key)||false)||vis);}));
    info.filter(x=>x.vis).forEach(({f,n})=>{
      const hl=opt.hl&&opt.hl(n);
      sc.add("poly",f.map(k=>sc.P(V[k])),{fill:hl?"var(--fig-accent-soft)":tone(sc.cam.shade(n)),cls:"e"});
    });
    edges.forEach((vis,key)=>{if(vis)return;const [a,b]=key.split("-").map(Number);
      sc.add("line",[sc.P(V[a]),sc.P(V[b])],{cls:"h"});});
    return info;
  }

  function box(sc,{a,b,c,L={},diag,face}){
    const V=[[0,0,0],[a,0,0],[a,b,0],[0,b,0],[0,0,c],[a,0,c],[a,b,c],[0,b,c]];
    const F=[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]];
    poly(sc,V,F,{hl:face==="top"?n=>n[2]>0.9:face==="front"?n=>n[1]<-0.9:null});
    if(diag){sc.add("line",[sc.P(V[3]),sc.P(V[5])],{cls:"acc"});
      sc.add("dot",[sc.P(V[3])]);sc.add("dot",[sc.P(V[5])]);
      if(L.d)sc.label(mid(V[3],V[5]),L.d,{acc:1,dy:-12});}
    if(L.a)sc.label([a/2,0,0],L.a);
    if(L.b)sc.label([a,b/2,0],L.b);
    if(L.c)sc.label([0,0,c/2],L.c,{side:"l"});
    if(L.f)sc.label(face==="front"?[a/2,0,c/2]:[a/2,b/2,c],L.f,{inside:1,acc:1});
  }

  function prism(sc,{a,b,h,L={}}){
    // المثلث القائم في المستوى الأمامي (الزاوية القائمة عند الأصل)، والمنشور يمتد للخلف بطول h.
    const V=[[0,0,0],[a,0,0],[0,0,b],[0,h,0],[a,h,0],[0,h,b]];
    poly(sc,V,[[0,1,2],[3,4,5],[0,1,4,3],[1,2,5,4],[2,0,3,5]]);
    const s=Math.min(a,b)*.14, q=[[s,0,0],[s,0,s],[0,0,s]].map(sc.P);
    sc.add("path",q,{cls:"thin"});
    if(L.a)sc.label([a/2,0,0],L.a);
    if(L.b)sc.label([0,0,b/2],L.b);
    if(L.h)sc.label([a,h/2,0],L.h);
  }

  function pyramid(sc,{a,h,L={},slant}){
    const t=[a/2,a/2,h], V=[[0,0,0],[a,0,0],[a,a,0],[0,a,0],t];
    poly(sc,V,[[0,1,2,3],[0,1,4],[1,2,4],[2,3,4],[3,0,4]]);
    const o=[a/2,a/2,0];
    sc.add("line",[sc.P(t),sc.P(o)],{cls:"acc dash"});sc.add("dot",[sc.P(o)]);
    rightMark(sc,o,[1,0,0],[0,0,1],a*.07);
    if(L.h)sc.label(mid(t,o),L.h,{acc:1,side:"r"});
    if(slant){const m=[a/2,0,0];sc.add("line",[sc.P(t),sc.P(m)],{cls:"acc"});rightMark(sc,m,[1,0,0],norm(sub(t,m)),a*.07);
      if(L.l)sc.label(mid(t,m),L.l,{acc:1,side:"l"});}
    if(L.a)sc.label([a/2,0,0],L.a,{dy:slant?14:0});
  }
  // علامة الزاوية القائمة عند p بين الاتجاهين u و w.
  function rightMark(sc,p,u,w,s){
    const A=p.map((x,i)=>x+u[i]*s), C=p.map((x,i)=>x+w[i]*s), B=p.map((x,i)=>x+(u[i]+w[i])*s);
    sc.add("path",[A,B,C].map(sc.P),{cls:"thin"});
  }

  // ---------- المجسمات الدائرية ----------
  const circle=(z,r)=>Array.from({length:N},(_,i)=>[r*Math.cos(i/N*2*Math.PI),r*Math.sin(i/N*2*Math.PI),z]);
  // القوس من الفهرس i إلى j في الاتجاه dir (+1 أو −1)، شاملاً الطرفين.
  function walk(ring,i,j,dir){const out=[];for(let k=i;;k=(k+dir+N)%N){out.push(ring[k]);if(k===j)break;}return out;}
  // يقسم الدائرة عند الفهرسين i و j إلى قوس أمامي (يمر بأقرب نقطة للناظر) وقوس خلفي.
  function split(sc,ring,i,j){
    const near=ring.reduce((m,v,k)=>sc.cam.depth(v)>sc.cam.depth(ring[m])?k:m,0);
    const A=walk(ring,i,j,1), B=walk(ring,i,j,-1);
    return A.includes(ring[near])?{front:A,back:B}:{front:B,back:A};
  }
  // أقصى يسار ويمين الدائرة على الشاشة (حافتا الأسطوانة).
  const extremes=(sc,ring)=>{const q=ring.map(sc.cam.p);let l=0,r=0;q.forEach((p,i)=>{if(p[0]<q[l][0])l=i;if(p[0]>q[r][0])r=i;});return [l,r];};

  function cyl(sc,{r,h,L={}}){
    const g=grad(sc,"lin"), bot=circle(0,r), top=circle(h,r), [l,rr]=extremes(sc,bot);
    const B=split(sc,bot,l,rr), T=split(sc,top,l,rr);
    const fwd=arc=>sc.cam.p(arc[0])[0]<=sc.cam.p(arc[arc.length-1])[0]?arc:arc.slice().reverse();
    const body=[...fwd(B.front),...fwd(T.back).reverse()].map(sc.P);
    sc.add("poly",body,{fill:`url(#${g})`,cls:"nojoin"});
    sc.add("poly",top.map(sc.P),{fill:tone(.92),cls:"e"});
    sc.add("line",[sc.P(top[l]),sc.P(bot[l])],{cls:"e"});sc.add("line",[sc.P(top[rr]),sc.P(bot[rr])],{cls:"e"});
    sc.add("path",B.front.map(sc.P),{cls:"e"});
    sc.add("path",B.back.map(sc.P),{cls:"h"});
    radius(sc,[0,0,h],r,L.r);
    if(L.h)sc.label2(mid(sc.cam.p(top[rr]),sc.cam.p(bot[rr])),L.h,{side:"r"});
  }

  function cone(sc,{r,h,L={},slant}){
    const g=grad(sc,"lin"), base=circle(0,r), apex=[0,0,h], A=sc.P(apex);
    // نقطتا التماس من الرأس: أكبر وأصغر زاوية للخط من الرأس إلى نقاط القاعدة
    const q=base.map(sc.cam.p), ang=q.map(p=>Math.atan2(p[0]-A[0],p[1]-A[1]));
    let l=0,rr=0;ang.forEach((x,i)=>{if(x<ang[l])l=i;if(x>ang[rr])rr=i;});
    const S=split(sc,base,l,rr);
    sc.add("poly",[A,...S.front.map(sc.P)],{fill:`url(#${g})`,cls:"e"});
    sc.add("path",S.back.map(sc.P),{cls:"h"});
    const o=[0,0,0];
    sc.add("line",[A,sc.P(o)],{cls:"acc dash"});
    rightMark(sc,o,RD,[0,0,1],r*.13);
    if(L.h)sc.label([0,0,h*.55],L.h,{acc:1,side:"l"});
    radius(sc,o,r,L.r);
    if(slant&&L.l){const t=sc.cam.p(base[rr]);sc.label2(mid(sc.cam.p(apex),t),L.l,{side:"r"});}
  }

  function sphere(sc,{r,L={},hemi}){
    const g=grad(sc,"rad"), c=sc.P([0,0,0]), eq=circle(0,r), [l,rr]=extremes(sc,eq), E=split(sc,eq,l,rr);
    sc.pts.push([c[0]-r,c[1]-r],[c[0]+r,c[1]+(hemi?r*.4:r)]);
    if(hemi){
      // نصف كرة قائمة على وجهها المستوي: القبة العلوية + القوس الأمامي للقاعدة
      const dome=Array.from({length:N/2+1},(_,i)=>{const t=Math.PI*i/(N/2);return [c[0]-r*Math.cos(t),c[1]-r*Math.sin(t)];});
      const front=E.front.map(sc.P); if(front[0][0]<front[front.length-1][0])front.reverse();
      sc.add("poly",[...dome,...front],{fill:`url(#${g})`,cls:"e"});
      sc.add("path",E.back.map(sc.P),{cls:"h"});
    }else{
      sc.add("circle",[c],{r,fill:`url(#${g})`,cls:"e"});
      sc.add("path",E.back.map(sc.P),{cls:"h"});
      sc.add("path",E.front.map(sc.P),{cls:"thin"});
    }
    radius(sc,[0,0,0],r,L.r);
  }
  // نصف القطر: من المركز إلى نقطة ظاهرة على المحيط، مع نقطة المركز والتسمية.
  const RD=[Math.cos(-25*D),Math.sin(-25*D),0];
  function radius(sc,c,r,text){
    const e=c.map((x,i)=>x+RD[i]*r);
    sc.add("line",[sc.P(c),sc.P(e)],{cls:"acc"});sc.add("dot",[sc.P(c)]);
    if(text)sc.label(mid(c,e),text,{acc:1,dy:-12,nopush:1});
  }

  function cubes(sc,{g}){
    // كل مكعب يُرسم بأوجهه الظاهرة فقط، من الأبعد إلى الأقرب (رسم الرسام).
    const list=[];
    g.forEach((row,y)=>row.forEach((n,x)=>{for(let z=0;z<n;z++)list.push([x,y,z]);}));
    list.sort((p,q)=>sc.cam.depth(p.map(v=>v+.5))-sc.cam.depth(q.map(v=>v+.5)));
    const F=[[[0,0,0],[1,0,0],[1,0,1],[0,0,1],[0,-1,0]],[[1,0,0],[1,1,0],[1,1,1],[1,0,1],[1,0,0]],[[0,1,0],[0,0,0],[0,0,1],[0,1,1],[-1,0,0]],
             [[0,0,1],[1,0,1],[1,1,1],[0,1,1],[0,0,1]],[[1,1,0],[0,1,0],[0,1,1],[1,1,1],[0,1,0]]];
    list.forEach(([x,y,z])=>F.forEach(f=>{const n=f[4];if(!sc.cam.faces(n))return;
      sc.add("poly",f.slice(0,4).map(v=>sc.P([x+v[0],y+v[1],z+v[2]])),{fill:tone(sc.cam.shade(n)),cls:"e"});}));
  }

  function grad(sc,kind){
    const id="fg"+(++uid);
    sc.defs=(sc.defs||"")+(kind==="lin"
      ?`<linearGradient id="${id}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" style="stop-color:${tone(.55)}"/><stop offset=".35" style="stop-color:${tone(1)}"/><stop offset="1" style="stop-color:${tone(.12)}"/></linearGradient>`
      :`<radialGradient id="${id}" cx=".36" cy=".32" r=".75"><stop offset="0" style="stop-color:${tone(1)}"/><stop offset=".55" style="stop-color:${tone(.6)}"/><stop offset="1" style="stop-color:${tone(.08)}"/></radialGradient>`);
    return id;
  }

  const DRAW={box,prism,pyramid,cyl,cone,sphere,cubes};
  const VIEW={box:[-32,24],prism:[-24,16],pyramid:[-28,20],cyl:[0,22],cone:[0,20],sphere:[0,18],cubes:[-35,30]};

  function figureSVG(fig){
    const [y0,p0]=VIEW[fig.t]||[-30,22];
    const sc=Scene(camera(fig.yaw??y0,fig.pitch??p0));
    DRAW[fig.t](sc,fig);
    // ملاءمة: تكبير الشكل ليملأ إطاراً ثابتاً، مع هامش للتسميات
    const xs=sc.pts.map(p=>p[0]), ys=sc.pts.map(p=>p[1]);
    const minX=Math.min(...xs), maxX=Math.max(...xs), minY=Math.min(...ys), maxY=Math.max(...ys);
    // ارتفاع الإطار يتبع نسبة الشكل (بين 190 و 300) حتى لا يصغر الشكل الطويل أو العريض
    const pad=40, W=340, H=Math.round(Math.min(300,Math.max(190,(W-2*pad)*(maxY-minY)/((maxX-minX)||1)+2*pad)));
    const k=Math.min((W-2*pad)/((maxX-minX)||1),(H-2*pad)/((maxY-minY)||1));
    const ox=(W-(maxX-minX)*k)/2-minX*k, oy=(H-(maxY-minY)*k)/2-minY*k;
    const T=p=>[+(p[0]*k+ox).toFixed(1),+(p[1]*k+oy).toFixed(1)], cx=W/2, cyy=H/2;
    const pts=pp=>pp.map(T).map(p=>p.join(",")).join(" ");
    const body=sc.items.map(({kind,pp,attrs:a={}})=>{
      const cls=`class="${a.cls||""}"`;
      if(kind==="poly")return `<polygon ${cls} points="${pts(pp)}" style="fill:${a.fill}"/>`;
      if(kind==="path")return `<polyline ${cls} points="${pts(pp)}"/>`;
      if(kind==="line")return `<line ${cls} x1="${T(pp[0])[0]}" y1="${T(pp[0])[1]}" x2="${T(pp[1])[0]}" y2="${T(pp[1])[1]}"/>`;
      if(kind==="dot")return `<circle class="cdot" cx="${T(pp[0])[0]}" cy="${T(pp[0])[1]}" r="2.6"/>`;
      if(kind==="circle")return `<circle ${cls} cx="${T(pp[0])[0]}" cy="${T(pp[0])[1]}" r="${(a.r*k).toFixed(1)}" style="fill:${a.fill}"/>`;
    }).join("");
    const labels=sc.labels.map(l=>{
      let [x,y]=T(l.q);
      if(l.side==="r")x+=10;else if(l.side==="l")x-=10;
      else if(!l.inside&&!l.nopush){const dx=x-cx, dy=y-cyy, d=Math.hypot(dx,dy)||1;x+=dx/d*16;y+=dy/d*16;}
      y+=(l.dy||0);
      // النص عربي (اتجاه من اليمين): بداية السطر على اليمين
      const anchor=l.side==="r"?"end":l.side==="l"?"start":"middle";
      return `<text class="lb${l.acc?" acc":""}" direction="rtl" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" dominant-baseline="middle">${escF(digits(l.text))}</text>`;
    }).join("");
    return `<figure class="qfig"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${escF(fig.alt||"شكل توضيحي")}" direction="ltr">
      <defs>${sc.defs||""}</defs><g class="fig">${body}</g><g class="fig-lb">${labels}</g></svg>${fig.cap?`<figcaption>${escF(digits(fig.cap))}</figcaption>`:""}</figure>`;
  }
  return {figureSVG};
})();
const figureSVG=FIG.figureSVG;

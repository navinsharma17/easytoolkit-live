/* Easytoolkit calculator runtime. Reads window.ETK_CALCS (registry) and the slug in <body data-calc>. */
(function(){
var RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
var $=function(s,r){return (r||document).querySelector(s)};
var CUR=localStorage.getItem('etk-cur')||'USD';
var CURS=[['USD','$ US Dollar'],['EUR','€ Euro'],['GBP','£ British Pound'],['INR','₹ Indian Rupee'],['SAR','﷼ Saudi Riyal'],['AED','AED Dirham'],['CAD','C$ Canadian Dollar'],['AUD','A$ Australian Dollar'],['PKR','Rs Pakistani Rupee'],['BDT','৳ Bangladeshi Taka'],['NGN','₦ Nigerian Naira'],['ZAR','R South African Rand'],['JPY','¥ Japanese Yen'],['SGD','S$ Singapore Dollar']];
function sym(){try{return new Intl.NumberFormat('en',{style:'currency',currency:CUR,currencyDisplay:'narrowSymbol'}).formatToParts(0).find(function(p){return p.type==='currency'}).value}catch(e){return '$'}}
var F={
 money:function(n,dp){if(!isFinite(n))return '—';var d=dp==null?(Math.abs(n)>=1e6?0:2):dp;try{return new Intl.NumberFormat('en',{style:'currency',currency:CUR,currencyDisplay:'narrowSymbol',minimumFractionDigits:d,maximumFractionDigits:d}).format(n)}catch(e){return '$'+n.toFixed(d)}},
 pct:function(n,dp){return isFinite(n)?(n).toFixed(dp==null?2:dp)+'%':'—'},
 num:function(n,dp){return isFinite(n)?new Intl.NumberFormat('en',{maximumFractionDigits:dp==null?2:dp}).format(n):'—'},
 ym:function(m){m=Math.round(m);var y=Math.floor(m/12),r=m%12;return (y?y+' yr'+(y>1?'s':''):'')+(y&&r?' ':'')+(r||!y?r+' mo':'')},
 cur:function(){return CUR}
};
window.ETK_F=F;
function parse(s){if(typeof s==='number')return s;s=String(s).replace(/[^0-9.\-]/g,'');var n=parseFloat(s);return isNaN(n)?NaN:n}
var slug=document.body.dataset.calc, C=(window.ETK_CALCS||[]).find(function(c){return c.slug===slug});
if(!C)return;
if(C.currency)CUR=C.currency; // tools tied to one country always show its money
var root=$('#calc'), vals={}, els={};
C.fields.forEach(function(f){vals[f.id]=f.def});
try{var h=location.hash.slice(1);if(h){var o=JSON.parse(decodeURIComponent(h));for(var k in o)if(k in vals)vals[k]=o[k];history.replaceState(null,'',location.pathname+location.search);var linked=true}}catch(e){} // numbers from a link are used, then the address is tidied
else_load();function else_load(){try{if(!linked){var s=JSON.parse(localStorage.getItem('etk-v-'+slug)||'null');if(s)for(var k in s)if(k in vals)vals[k]=s[k]}}catch(e){}}

function el(t,a,h){var e=document.createElement(t);if(a)for(var k in a)e.setAttribute(k,a[k]);if(h!=null)e.innerHTML=h;return e}
function build(){
 var form=$('#form');form.innerHTML='';
 var cs=el('div',{class:'f'});cs.innerHTML='<label for="cur">Currency</label><div class="in"><select id="cur">'+CURS.map(function(c){return '<option value="'+c[0]+'"'+(c[0]===CUR?' selected':'')+'>'+c[0]+' '+c[1]+'</option>'}).join('')+'</select></div>';
 if(C.money!==false&&!C.currency)form.appendChild(cs);
 var pair=null;
 C.fields.forEach(function(f){
  var w=el('div',{class:'f','data-f':f.id});
  var id='f-'+f.id,inner='',unit='';
  var lab='<label for="'+id+'"><span>'+f.label+'</span></label>';
  if(f.type==='select'){inner='<select id="'+id+'">'+f.opts.map(function(o){return '<option value="'+o[0]+'"'+(String(o[0])===String(vals[f.id])?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select>'}
  else if(f.type==='area'){inner='<textarea id="'+id+'" rows="4" spellcheck="false">'+String(vals[f.id]).replace(/</g,'&lt;')+'</textarea>'}
  else if(f.type==='text'){inner='<input id="'+id+'" type="text" autocomplete="off" spellcheck="false" value="'+String(vals[f.id]).replace(/"/g,'&quot;')+'"'+(f.ph?' placeholder="'+f.ph+'"':'')+'>'}
  else if(f.type==='date'||f.type==='time'||f.type==='datetime'){inner='<input id="'+id+'" type="'+(f.type==='datetime'?'datetime-local':f.type)+'" value="'+vals[f.id]+'">'}
  else{
   var pre=f.type==='money'?'<span class="u l" data-sym>'+sym()+'</span>':'';
   var post=f.type==='pct'?'<span class="u">%</span>':(f.unit?'<span class="u">'+f.unit+'</span>':'');
   inner=pre+'<input id="'+id+'" inputmode="decimal" autocomplete="off" value="'+fmtIn(f,vals[f.id])+'">'+post;
  }
  w.innerHTML=lab+'<div class="in">'+inner+'</div>'+(f.slider?'<input type="range" aria-label="'+f.label+' slider" min="'+f.min+'" max="'+f.max+'" step="'+(f.step||1)+'" value="'+vals[f.id]+'">':'')+(f.hint?'<div class="hint">'+f.hint+'</div>':'')+'<div class="hint em" style="color:var(--red);display:none"></div>';
  els[f.id]=w;
  if(f.half){if(pair){pair.appendChild(w);form.appendChild(pair);pair=null}else{pair=el('div',{class:'row2'});pair.appendChild(w)}}
  else{if(pair){form.appendChild(pair);pair=null}form.appendChild(w)}
 });
 if(pair)form.appendChild(pair);
 if(C.keypad){var pd=el('div',{class:'pad'},C.keypad.map(function(r){return r.map(function(k){var a=typeof k==='string'?[k,k]:k;return '<button type="button" class="k'+(a[2]?' '+a[2]:'')+'" data-k="'+String(a[1]).replace(/"/g,'&quot;')+'">'+a[0]+'</button>'}).join('')}).join(''));pd.style.gridTemplateColumns='repeat('+C.keypad[0].length+',1fr)';form.appendChild(pd)}
 var b=el('div',{class:'btns'},''+(C.reroll?'<button class="kbtn eq" id="b-roll" type="button">'+(C.reroll===true?'Generate again':C.reroll)+'</button>':'')+'<button class="kbtn" id="b-reset" type="button">Reset</button><button class="kbtn" id="b-link" type="button">Copy link</button><button class="kbtn" id="b-print" type="button">Print</button>');
 form.appendChild(b);
}
function fmtIn(f,v){if(f.type==='money'||f.type==='num'||f.type==='pct'||f.type==='int'){return (v===''||v==null||isNaN(v))?'':new Intl.NumberFormat('en',{maximumFractionDigits:f.type==='pct'?4:(f.dp!=null?f.dp:2),useGrouping:f.type==='money'}).format(v)}return v}
function read(){
 var ok=true;
 C.fields.forEach(function(f){
  var w=els[f.id],i=$('#f-'+f.id),em=$('.em',w);
  if(f.show){w.style.display=f.show(vals)?'':'none'}
  if(f.type==='select'||f.type==='area'||f.type==='date'||f.type==='text'||f.type==='time'||f.type==='datetime'){vals[f.id]=i.value;return}
  var n=parse(i.value);vals[f.id]=n;var msg='';
  if(f.show&&!f.show(vals)){w.classList.remove('bad');em.style.display='none';return}
  if(isNaN(n)){msg=f.opt?'':'Enter a number'}
  else if(f.min!=null&&n<f.min&&!f.softMin){msg='Must be at least '+f.min}
  else if(f.max!=null&&n>f.max&&!f.softMax){msg='Must be at most '+f.max}
  if(f.opt&&isNaN(n)){vals[f.id]=0;msg=''}
  w.classList.toggle('bad',!!msg);em.textContent=msg;em.style.display=msg?'block':'none';if(msg)ok=false;
 });
 return ok;
}
var mbar=el('a',{class:'mbar',href:'#out'},'<div><span></span><b></b></div><em>See result</em>');(document.getElementById('main')||document.body).appendChild(mbar);
if('IntersectionObserver' in window)new IntersectionObserver(function(en){mbar.classList.toggle('on',!en[0].isIntersecting&&scrollY<document.body.scrollHeight)},{threshold:0.05}).observe($('#out'));
var R=$('#out'),raf=0,lastMain='';
function render(){
 var ok=read();
 try{localStorage.setItem('etk-v-'+slug,JSON.stringify(vals))}catch(e){}
 if(!ok){R.innerHTML='<div class="err" role="alert">Fix the highlighted fields to see your result.</div>';return}
 var r;try{r=C.compute(vals,F)}catch(e){console.error(e);r={error:'Something went wrong with these numbers. Please check them.'}}
 if(r.error){R.innerHTML='<div class="err" role="alert">'+r.error+'</div>';return}
 var h='';
 if(r.main)h+='<div class="hero-r" aria-live="polite"><div class="l">'+r.main.label+'</div><div class="v" id="mainv">'+r.main.value+'</div>'+(r.main.sub?'<div class="s">'+r.main.sub+'</div>':'')+'</div>';
 if(r.stats&&r.stats.length)h+='<div class="stats">'+r.stats.map(function(s){return '<div class="stat"><div class="l">'+s[0]+'</div><div class="v">'+s[1]+'</div></div>'}).join('')+'</div>';
 if(r.chart)h+=chart(r.chart);
 if(r.note)h+='<div class="note">'+r.note+'</div>';
 (r.tables||(r.table?[r.table]:[])).forEach(function(t,ti){h+=table(t,ti)});
 R.innerHTML=h;
 if(r.main&&!RM&&lastMain!==r.main.value){var m=$('#mainv');m.animate([{opacity:.4,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:220,easing:'ease-out'})}
 if(r.main)lastMain=r.main.value;
 window.__etkLast=r;
 if(r.main&&mbar){mbar.querySelector('b').textContent=r.main.value;mbar.querySelector('span').textContent=r.main.label}
}
var COL=['#0B6B4A','#FFC629','#3E7CB1','#D9694F','#8A7BC8','#8DB39B'];
function chart(c){
 if(c.type==='donut'){
  var parts=c.parts.filter(function(p){return p[1]>0}),tot=parts.reduce(function(a,p){return a+p[1]},0);if(!tot)return '';
  var r=52,L=2*Math.PI*r,off=0,s='<svg viewBox="0 0 140 140" width="170" height="170" role="img" aria-label="'+(c.label||'Breakdown')+'"><g transform="rotate(-90 70 70)">';
  parts.forEach(function(p,i){var len=p[1]/tot*L;s+='<circle cx="70" cy="70" r="'+r+'" fill="none" stroke="'+COL[i%COL.length]+'" stroke-width="20" stroke-dasharray="'+len+' '+(L-len)+'" stroke-dashoffset="'+(-off)+'"/>';off+=len});
  s+='</g><text x="70" y="68" text-anchor="middle" font-family="Inter,sans-serif" font-weight="700" font-size="15" fill="#16241D">'+(c.center||'')+'</text><text x="70" y="84" text-anchor="middle" font-size="10" fill="#526058">'+(c.centerSub||'')+'</text></svg>';
  return '<div class="chart">'+s+'<div class="legend">'+parts.map(function(p,i){return '<div><i style="background:'+COL[i%COL.length]+'"></i>'+p[0]+': <b>'+F.money(p[1])+'</b> <span style="color:#526058">('+(p[1]/tot*100).toFixed(1)+'%)</span></div>'}).join('')+'</div></div>';
 }
 if(c.type==='line'){
  var W=520,H=210,pl=48,pb=26,pt=8,pr=8,all=[].concat.apply([],c.series.map(function(s){return s.pts})),xs=all.map(function(p){return p[0]}),ys=all.map(function(p){return p[1]});
  var x0=Math.min.apply(0,xs),x1=Math.max.apply(0,xs),y0=Math.min(0,Math.min.apply(0,ys)),y1=Math.max.apply(0,ys)||1;
  var X=function(x){return pl+(x-x0)/((x1-x0)||1)*(W-pl-pr)},Y=function(y){return H-pb-(y-y0)/((y1-y0)||1)*(H-pb-pt)};
  var s='<svg viewBox="0 0 '+W+' '+H+'" width="100%" role="img" aria-label="'+(c.label||'Chart')+'">';
  for(var i=0;i<=4;i++){var yv=y0+(y1-y0)*i/4,yy=Y(yv);s+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+yy+'" y2="'+yy+'" stroke="#DCE4DA"/><text x="'+(pl-6)+'" y="'+(yy+4)+'" text-anchor="end" font-size="10" fill="#526058">'+short(yv)+'</text>'}
  for(var j=0;j<=4;j++){var xv=x0+(x1-x0)*j/4;s+='<text x="'+X(xv)+'" y="'+(H-8)+'" text-anchor="middle" font-size="10" fill="#526058">'+Math.round(xv*10)/10+'</text>'}
  c.series.forEach(function(se,k){var d=se.pts.map(function(p,i){return (i?'L':'M')+X(p[0]).toFixed(1)+' '+Y(p[1]).toFixed(1)}).join('');
   if(se.area)s+='<path d="'+d+'L'+X(se.pts[se.pts.length-1][0])+' '+Y(0)+'L'+X(se.pts[0][0])+' '+Y(0)+'Z" fill="'+COL[k%COL.length]+'" opacity=".12"/>';
   s+='<path d="'+d+'" fill="none" stroke="'+COL[k%COL.length]+'" stroke-width="2.5" stroke-linejoin="round"/>'});
  s+='</svg>';
  return '<div class="chart" style="display:block">'+s+'<div class="legend" style="display:flex;gap:16px;flex-wrap:wrap">'+c.series.map(function(se,k){return '<span><i style="background:'+COL[k%COL.length]+'"></i>'+se.name+'</span>'}).join('')+(c.xLabel?'<span style="color:#526058">'+c.xLabel+'</span>':'')+'</div></div>';
 }
 return '';
}
function short(n){var a=Math.abs(n);return (n<0?'-':'')+(a>=1e9?(a/1e9).toFixed(1)+'B':a>=1e6?(a/1e6).toFixed(1)+'M':a>=1e3?(a/1e3).toFixed(a>=1e4?0:1)+'K':a.toFixed(0))}
function table(t,ti){
 var ex=t.rows.length>12;
 return '<div class="tt"><h3>'+t.title+'</h3><button class="kbtn" data-csv="'+ti+'" type="button">Download CSV</button></div><div class="tw" tabindex="0" role="region" aria-label="Table"><table><thead><tr>'+t.cols.map(function(c){return '<th scope="col">'+c+'</th>'}).join('')+'</tr></thead><tbody>'+t.rows.map(function(r){return '<tr>'+r.map(function(c){return '<td>'+c+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div>';
}
function sched(){cancelAnimationFrame(raf);raf=requestAnimationFrame(render)}
function start(){build();render();$('.desk').style.minHeight='0'}
if(C.needsRates){
 R.innerHTML='<div class="note">Loading live exchange rates…</div>';
 var setRates=function(rates,date){F.rates=rates;F.ratesDate=date;var dn;try{dn=new Intl.DisplayNames(['en'],{type:'currency'})}catch(e){}
  var codes=Object.keys(rates).sort();C.fields.forEach(function(f){if(f.opts==='RATES')f.opts=codes.map(function(c){var n='';try{n=dn?dn.of(c):''}catch(e){}return [c,c+(n&&n!==c?' — '+n:'')]})});start()};
 var cached=null;try{cached=JSON.parse(localStorage.getItem('etk-rates')||'null')}catch(e){}
 if(cached&&Date.now()-cached.t<6*36e5){setRates(cached.rates,cached.date)}
 else{
  fetch('https://open.er-api.com/v6/latest/USD').then(function(r){return r.json()}).then(function(d){if(!d.rates)throw 0;var dt=(d.time_last_update_utc||'').slice(0,16);try{localStorage.setItem('etk-rates',JSON.stringify({t:Date.now(),rates:d.rates,date:dt}))}catch(e){}setRates(d.rates,dt)})
  .catch(function(){return fetch('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json').then(function(r){return r.json()}).then(function(d){var o={};for(var k in d.usd)o[k.toUpperCase()]=d.usd[k];try{localStorage.setItem('etk-rates',JSON.stringify({t:Date.now(),rates:o,date:d.date}))}catch(e){}setRates(o,d.date)})})
  .catch(function(){if(cached)setRates(cached.rates,cached.date+' (offline copy)');else R.innerHTML='<div class="err" role="alert">Could not load live rates. Check your connection and refresh the page.</div>'});
 }
}else start();
var form=$('#form');
form.addEventListener('input',function(e){
 var t=e.target;
 if(t.type==='range'){var id=t.closest('[data-f]').dataset.f,f=C.fields.find(function(x){return x.id===id});$('#f-'+id).value=fmtIn(f,+t.value)}
 else if(t.id&&t.id.indexOf('f-')===0){var w=t.closest('[data-f]'),rg=$('input[type=range]',w);if(rg){var n=parse(t.value);if(!isNaN(n))rg.value=n}}
 sched();
});
form.addEventListener('change',function(e){
 if(e.target.id==='cur'){CUR=e.target.value;localStorage.setItem('etk-cur',CUR);document.querySelectorAll('[data-sym]').forEach(function(s){s.textContent=sym()});render();return}
 var t=e.target;if(t.id&&t.id.indexOf('f-')===0){var id=t.id.slice(2),f=C.fields.find(function(x){return x.id===id});if(f&&(f.type==='money'||f.type==='num'||f.type==='pct'||f.type==='int')){var n=parse(t.value);if(!isNaN(n))t.value=fmtIn(f,n)}}
});
document.addEventListener('click',function(e){
 var b=e.target.closest('button');if(!b)return;
 if(b.dataset.k!=null){var inp=$('#f-'+(C.keypadField||C.fields[0].id)),k=b.dataset.k,s0=inp.selectionStart==null?inp.value.length:inp.selectionStart,en=inp.selectionEnd==null?s0:inp.selectionEnd;if(k==='@C'){inp.value='';s0=0}else if(k==='@B'){if(s0===en&&s0>0){inp.value=inp.value.slice(0,s0-1)+inp.value.slice(en);s0--}else{inp.value=inp.value.slice(0,s0)+inp.value.slice(en)}}else{inp.value=inp.value.slice(0,s0)+k+inp.value.slice(en);s0+=k.length}try{inp.setSelectionRange(s0,s0)}catch(x){}inp.dispatchEvent(new Event('input',{bubbles:true}));return}
 if(b.id==='b-roll'){vals.__r=(vals.__r||0)+1;render()}
 else if(b.id==='b-reset'){C.fields.forEach(function(f){vals[f.id]=f.def});localStorage.removeItem('etk-v-'+slug);history.replaceState(null,'',location.pathname);build();render()}
 else if(b.id==='b-print')print();
 else if(b.id==='b-link'){var o={};C.fields.forEach(function(f){o[f.id]=vals[f.id]});var u=location.origin+location.pathname+'#'+encodeURIComponent(JSON.stringify(o));(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(function(){b.textContent='Link copied ✓'},function(){history.replaceState(null,'',u);b.textContent='Link in address bar'});setTimeout(function(){b.textContent='Copy link'},1800)}
 else if(b.dataset.csv!=null){var r=window.__etkLast,t=(r.tables||[r.table])[+b.dataset.csv];var strip=function(s){return '"'+String(s).replace(/<[^>]+>/g,'').replace(/"/g,'""')+'"'};var csv=[t.cols].concat(t.rows).map(function(x){return x.map(strip).join(',')}).join('\n');var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=slug+'.csv';document.body.appendChild(a);a.click();a.remove()}
});
})();

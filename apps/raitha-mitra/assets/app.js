
'use strict';
const api='https://mandi-api.onrender.com/v1/';
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const kn=()=>$('lang').value==='kn',t=(a,b)=>kn()?a:b,lang=()=>kn()?'kn-IN':'en-IN';
const fmt=n=>n.toLocaleString('en-IN',{maximumFractionDigits:2}),rs=n=>'₹'+fmt(n),num=n=>Number(n.toFixed(5));
const day=()=>new Date(Date.now()+19800000).toISOString().slice(0,10),date=s=>new Date(s+'T00:00:00Z').toLocaleDateString(lang(),{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'});
const title=c=>kn()&&Object.hasOwn(dict,c)?dict[c]:c,all=new Set(Object.keys(dict)),list=()=>[...all].sort((a,b)=>a.localeCompare(b)),label=c=>kn()&&title(c)!==c?title(c)+' · '+c:c;
let board=new Map(),boardStatus="",boardKey="";
let crop='Maize',page=0,view='',generation=0,rec=null,prevFocus,playToken=0,dialogData,quotes=[],filter='',limit=12,receipts=[],manual=[],lastResult='',reading=0;
const values={qty:25,price:2400,cost:15000,freight:0,truck:25,kg:2500,principal:50000,annual:8,months:12,processing:500,docs:200,insurance:300,tax:90,late:150,area:2};
let farm={name:'Lakshmi',district:'Davanagere',product:'Wheat',purpose:0,cover:true},saleCrop='Wheat',origin='',source='',selected=new Map(),states=new Map(),cache=new Map(),messages=[],timer, lastDay=day();
if(window.top!==window)$('app').className='embed';
function button(text,action,cls='light',attrs=''){return '<button class="'+cls+'" data-do="'+action+'" '+attrs+'>'+esc(text)+'</button>'}
const field=(key,name,min=0,step='any',max=1e9)=>'<label>'+esc(name)+'<input id="'+key+'" type="number" inputmode="decimal" min="'+min+'" max="'+max+'" step="'+step+'" value="'+(Number.isFinite(values[key])?values[key]:'')+'"></label>';
const input=(key,name,v)=>'<label>'+esc(name)+'<input id="'+key+'" type="text" maxlength="60" value="'+esc(v)+'" autocomplete="off"></label>';
const options=(arr,val)=>arr.map(x=>'<option value="'+esc(x)+'" '+(x===val?'selected':'')+'>'+esc(label(x))+'</option>').join('');
const lines=rows=>'<div class="amounts">'+rows.map(([s,n])=>'<div class="bar"><span>'+esc(s)+'</span><b>'+esc(n)+'</b></div>').join('')+'</div>';
const check=keys=>keys.every(x=>Number.isFinite(values[x])&&values[x]>=0&&values[x]<=1e9);
const invalid=()=>'<p class="box warn">'+t('ಸಂಖ್ಯೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.','Check the amounts and required fields.')+'</p>';
function show(p){
 dismiss();page=p;document.documentElement.lang=$('lang').value;
 $('brand').textContent=t('ರೈತ ಮಿತ್ರ','Raitha Mitra');
 $('chat').textContent=t('✦  ಕೃಷಿ ಮಿತ್ರನನ್ನು ಕೇಳಿ','✦  Ask the farm assistant');
 $('talk').textContent=t('◉ ಮಾತನಾಡಿ','◉ Speak');
 $('nav').innerHTML=button(t('ಮನೆ','Home'),'tab4',p>=4?'active':'')+[t('ಮಾರುಕಟ್ಟೆ','Markets'),t('ಮಾರಾಟ','Sale'),t('ಲೆಕ್ಕಯಂತ್ರ','Calculator'),t('ಸಾಲ','Loan')].map((s,i)=>button(s,'tab'+i,p===i?'active':'')).join('');
 $('main').innerHTML=(p<=3?[markets,sale,calculator,loan][p]():home());$('main').scrollTop=0;
 if(p===3)$('main').querySelector('section').insertAdjacentHTML('beforebegin',documentPanel());
 if(p===1)$('main').querySelector('section').insertAdjacentHTML('afterend',targetPanel());
 update();
 if(p===0){fetchPrices(crop).then(()=>{if(page===0&&$('marketDetail')){renderMarket();loadMarketHistory()}});if(!marketWatch.some(c=>marketJobs.has(c+'|watch'))){for(const c of marketWatch){marketJobs.add(c+'|watch');fetchPrices(c).then(()=>{if(page===0){renderMarket();let r=representative(c);if(r)historyDate(c,isoOffset(r[0],-1))}})}}}
 if(p===3)$('main').querySelector('h2').insertAdjacentHTML('afterend','<small id="hintVoice" role="status"></small>');
}

const marketWatch=['Maize','Arecanut(Betelnut/Supari)','Cotton','Paddy(Common)','Onion'];
let marketPeriod='1W',marketChoice='',marketLoading=false,marketJobs=new Set(),marketObservations=new Map(),chartPoint=null;
const marketKey=r=>JSON.stringify([r[1],r[3],r[4]]);
const marketName=c=>kn()?title(c):c==='Arecanut(Betelnut/Supari)'?'Arecanut':c==='Paddy(Common)'?'Paddy':c;
const isoOffset=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
const marketValid=r=>Array.isArray(r)&&/^\d{4}-\d\d-\d\d$/.test(r[0])&&r[0]<=day()&&r[1]&&Number.isFinite(r[6])&&r[6]>0;
function rememberRows(c,rows){
 let m=marketObservations.get(c)||new Map();
 for(const r of rows.filter(marketValid))m.set(r[0]+'|'+marketKey(r),r);
 marketObservations.set(c,m);
}
function observed(c){rememberRows(c,seed[c]||[]);rememberRows(c,rowsFor(c));return [...(marketObservations.get(c)||new Map()).values()]}
function latestRows(c){
 let allRows=observed(c).sort((a,b)=>b[0].localeCompare(a[0]));
 return allRows.filter(r=>r[0]===allRows[0]?.[0]);
}
function representative(c){
 const rows=latestRows(c);
 if(c===crop&&marketChoice){let chosen=rows.find(r=>marketKey(r)===marketChoice);if(chosen)return chosen}
 let district=farm.district.toLowerCase().replace(/davanagere|davangere/g,'davangere');
 return rows.find(r=>String(r[2]).toLowerCase().replace(/davanagere|davangere/g,'davangere')===district)||rows[0];
}
function seriesFor(c,r){
 if(!r)return [];
 return observed(c).filter(v=>marketKey(v)===marketKey(r)&&v[0]<=r[0]).sort((a,b)=>a[0].localeCompare(b[0]));
}
function dayChange(c,r){
 if(!r)return null;
 let prev=seriesFor(c,r).find(v=>v[0]===isoOffset(r[0],-1));
 return prev?{value:r[6]-prev[6],pct:(r[6]-prev[6])/prev[6]*100}:null;
}
function deltaHtml(d){
 if(!d)return '<small class="flat">'+t('ಬದಲಾವಣೆ ಲಭ್ಯವಿಲ್ಲ','Change unavailable')+'</small>';
 let sign=d.value>0?'+':d.value<0?'−':'';
 return '<small class="'+(d.value>0?'up':d.value<0?'down':'flat')+'">'+(d.value>0?'▲ ':d.value<0?'▼ ':'— ')+sign+rs(Math.abs(d.value))+' · '+sign+fmt(Math.abs(d.pct))+'%</small>';
}
function spark(c,r){let a=seriesFor(c,r).slice(-8);if(a.length<2)return '<span class="watch-meta">'+t('ಹಿಂದಿನ ದರ ಇಲ್ಲ','No trend yet')+'</span>';
 let lo=Math.min(...a.map(x=>x[6])),hi=Math.max(...a.map(x=>x[6])),pts=a.map((x,i)=>(3+i*74/(a.length-1))+','+(32-(x[6]-lo)*27/(hi-lo||1))).join(' ');
 let color=a.at(-1)[6]>=a[0][6]?'#187246':'#ad3038';
 return '<svg class="market-spark" viewBox="0 0 80 35" role="img" aria-label="Observed modal price trend"><polyline points="'+pts+'" fill="none" stroke="'+color+'" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}
function watchRender(){
 if(!$('watchlist'))return;
 let crops=[...new Set([...marketWatch,crop])];
 $('watchlist').innerHTML=crops.map(c=>{let r=representative(c);
 return '<button class="watch-row '+(c===crop?'active-quote':'')+'" data-do="watchCrop" data-name="'+esc(c)+'" aria-pressed="'+(c===crop)+'"><span><b>'+esc(marketName(c))+'</b><small>'+esc(r?r[1]+' · '+date(r[0]):t('ದರ ಸಿಕ್ಕಿಲ್ಲ','No quote'))+'</small></span>'+spark(c,r)+'<span class="quote-price">'+(r?rs(r[6]):'—')+deltaHtml(dayChange(c,r))+'</span></button>'}).join('');
}
function periodRows(c,r){
 let days={'1D':1,'1W':7,'1M':30,'6M':183,'1Y':365,ALL:Infinity}[marketPeriod];
 return seriesFor(c,r).filter(v=>days===Infinity||v[0]>=isoOffset(r[0],-days));
}
function chartRender(r){
 let a=periodRows(crop,r),w=330,h=148,pad=37,right=8,top=12,bottom=24;
 if(!a.length)return '<p class="note">'+t('ಈ ಅವಧಿಯ ದರ ಲಭ್ಯವಿಲ್ಲ.','No observations for this period.')+'</p>';
 const vals=a.map(x=>x[6]),lo=Math.min(...vals),hi=Math.max(...vals),space=Math.max((hi-lo)*.12,hi*.015,1),mn=lo-space,mx=hi+space;
 let first=Date.parse(a[0][0]),last=Date.parse(a.at(-1)[0]),px=(r)=>first===last?(w+pad-right)/2:pad+(Date.parse(r[0])-first)/(last-first)*(w-pad-right),py=(v)=>top+(mx-v)/(mx-mn)*(h-top-bottom);
 let pts=a.map(r=>px(r)+','+py(r[6])).join(' '),focus=a.find(x=>x[0]===chartPoint)||a.at(-1);
 return '<svg class="market-chart" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+esc(marketName(crop)+' modal price observations')+'">'+[mx,(mx+mn)/2,mn].map(v=>'<line x1="'+pad+'" x2="'+(w-right)+'" y1="'+py(v)+'" y2="'+py(v)+'" stroke="#e0e7df" stroke-dasharray="3 3"/><text x="1" y="'+(py(v)+3)+'">'+Math.round(v).toLocaleString('en-IN')+'</text>').join('')+(a.length>1?'<polyline points="'+pts+'" fill="none" stroke="#21784e" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>':'')+a.map((x,i)=>'<g data-do="chartPoint" data-date="'+x[0]+'" role="button" tabindex="0" aria-label="'+esc(date(x[0])+' '+rs(x[6]))+'"><circle cx="'+px(x)+'" cy="'+py(x[6])+'" r="'+(focus===x?5:3.5)+'" fill="#21784e"/><circle cx="'+px(x)+'" cy="'+py(x[6])+'" r="14" fill="transparent" stroke="none"/><title>'+esc(date(x[0])+' '+rs(x[6]))+'</title></g>').join('')+'<text x="'+pad+'" y="'+(h-4)+'">'+esc(a[0][0].slice(5))+'</text>'+(a.length>1?'<text text-anchor="end" x="'+(w-right)+'" y="'+(h-4)+'">'+esc(a.at(-1)[0].slice(5))+'</text>':'')+'</svg><small aria-live="polite">'+esc(date(focus[0]))+' · '+rs(focus[6])+(needsUnit(crop)?' · '+t('ಘಟಕ ಪರಿಶೀಲಿಸಿ','Verify unit'):' / q')+' · '+a.length+' '+t('ವರದಿಗಳು','observations')+(a.length===1?' · '+t('ಒಂದು ವರದಿ ಮಾತ್ರ; ಪ್ರವೃತ್ತಿ ಇಲ್ಲ','One report only; trend unavailable'):'')+'</small>';
}
function marketDetail(){
 if(!$('marketDetail'))return;
 let r=representative(crop),rows=latestRows(crop);
 if(!r){$('marketDetail').innerHTML='<h3>'+esc(marketName(crop))+'</h3><p class="box warn">'+t('ದರ ಸಿಕ್ಕಿಲ್ಲ.','No quote available. Refresh or enter a verified quote.')+'</p>';return}
 let lo=r[5],hi=r[7],valid=Number.isFinite(lo)&&Number.isFinite(hi)&&lo>0&&hi>=lo&&r[6]>=lo&&r[6]<=hi,position=hi===lo?50:(r[6]-lo)/(hi-lo)*100;
 let alternatives=rows.filter(x=>marketKey(x)!==marketKey(r)&&x[3]===r[3]&&x[4]===r[4]).sort((a,b)=>Number(b[2]===r[2])-Number(a[2]===r[2])||a[1].localeCompare(b[1])).slice(0,4);
 $('marketDetail').innerHTML='<div class="market-detail-head"><div><h3 style="margin:0">'+esc(marketName(crop))+'</h3><div class="market-price">'+rs(r[6])+'</div><small>'+t('ಪ್ರಚಲಿತ ದರ','Modal price')+' · '+(needsUnit(crop)?t('ಘಟಕ ಪರಿಶೀಲಿಸಿ','Verify unit'):'₹/q')+'</small>'+deltaHtml(dayChange(crop,r))+'</div><span class="tag '+(r[0]===day()?'':'warn')+'">'+esc(date(r[0]))+'</span></div><label>'+t('ಮಂಡಿ ಮತ್ತು ತಳಿ','Mandi & variety')+'<select id="chartQuote">'+rows.map((x,i)=>'<option value="'+i+'" '+(marketKey(x)===marketKey(r)?'selected':'')+'>'+esc([x[1],x[3],x[4]].filter(Boolean).join(' · '))+'</option>').join('')+'</select></label><div class="periods" aria-label="Chart timeframe">'+['1D','1W','1M','6M','1Y','ALL'].map(p=>button(p,'period','light','data-period="'+p+'" aria-pressed="'+(marketPeriod===p)+'"')).join('')+'</div><small>'+t('ದಿನದ ವರದಿಯಾದ ಪ್ರಚಲಿತ ದರ','Reported daily modal price')+' · '+(needsUnit(crop)?t('ಘಟಕ ಪರಿಶೀಲಿಸಿ','Verify unit'):'₹/q')+'</small><div id="chartPlot">'+chartRender(r)+'</div>'+(marketLoading?'<small>'+t('ಹಿಂದಿನ ವರದಿಗಳನ್ನು ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ…','Checking historical reports…')+'</small>':'')+'<h3 style="margin-top:12px">'+t('ದರದ ವ್ಯಾಪ್ತಿ','Price range')+'</h3>'+(valid?'<div class="range-track" aria-label="Min modal max price"><span class="range-pin" style="left:'+position+'%"></span></div><div class="range-values">'+[[t('ಕನಿಷ್ಠ','Min'),lo],[t('ಪ್ರಚಲಿತ','Modal'),r[6]],[t('ಗರಿಷ್ಠ','Max'),hi]].map(([a,v])=>'<div><small>'+a+'</small><b>'+rs(v)+'</b></div>').join('')+'</div>':'<small>'+t('ವ್ಯಾಪ್ತಿ ಲಭ್ಯವಿಲ್ಲ','Valid range unavailable')+'</small>')+(needsUnit(crop)?'<p class="note">'+t('ಪ್ರತಿ ಕ್ವಿಂಟಲ್ ದರ ದೃಢಪಡಿಸಿ.','Confirm the rate is per quintal before calculating.')+'</p>':button(t('ಆದಾಯ ಲೆಕ್ಕ ಹಾಕಿ','Calculate Earnings'),'marketEarnings','market-earn'))+'<h3 style="margin:14px 0 0">'+t('APMC ಹೋಲಿಕೆ','APMC comparisons')+'</h3><small>'+t('ಒಂದೇ ತಳಿ ಮತ್ತು ಗ್ರೇಡ್; ಅದೇ ಜಿಲ್ಲೆ ಮೊದಲು.','Same variety & grade; same district first.')+'</small>'+(alternatives.length?alternatives.map(x=>'<div class="mandi-mini"><span><b>'+esc(x[1])+'</b><small>'+esc(x[2])+'</small></span><b>'+rs(x[6])+'</b></div>').join(''):'<small>'+t('ಹೊಂದುವ ಇತರ ದರಗಳಿಲ್ಲ.','No comparable quote for the same variety and grade.')+'</small>');
}
function renderMarket(){watchRender();marketDetail()}
function chooseMarket(c){if(c===crop){$('marketDetail')?.scrollIntoView({block:'nearest'});return}marketChoice='';chartPoint=null;marketPeriod='1W';selectCrop(c);requestAnimationFrame(()=>$('marketDetail')?.scrollIntoView({block:'start'}))}
async function historyDate(c,d){
 const key=c+'|'+d;if(marketJobs.has(key))return;marketJobs.add(key);
 try{let a=await get('prices?state=Karnataka&commodity='+encodeURIComponent(c)+'&date='+d);
 rememberRows(c,a.filter(x=>validRow(x)&&x.commodity.toLowerCase()===c.toLowerCase()&&x.arrival_date===d).map(rowData));
 }catch{marketJobs.delete(key)}finally{if(page===0)renderMarket()}
}
let historyRequest=0;
async function loadMarketHistory(){
 let c=crop,r=representative(c);if(!r)return;
 let token=++historyRequest,period=marketPeriod,n={'1D':1,'1W':7,'1M':30,'6M':183,'1Y':365,ALL:0}[period],step=n<=7?1:n<=30?5:n<=183?30:45;
 const days=[];if(n)for(let i=1;i<=n;i+=step)days.push(isoOffset(r[0],-i));
 if(!days.length){marketLoading=false;renderMarket();return}marketLoading=true;renderMarket();
 for(let i=0;i<days.length;i+=3){if(token!==historyRequest||page!==0||crop!==c)break;await Promise.all(days.slice(i,i+3).map(d=>historyDate(c,d)))}
 if(token===historyRequest){marketLoading=false;if(page===0)renderMarket()}
}

function markets(){
 return '<div class="market-head"><h2>'+t('ಮಂಡಿ ಮಾರುಕಟ್ಟೆ','Mandi Market')+'</h2>'+button(t('↻ ಹೊಸ ದರ','↻ Refresh'),'refresh')+'</div><div class="market-shell"><div class="bar"><h3 style="margin:0">'+t('ಬೆಳೆ ದರಗಳು','Commodity watchlist')+'</h3><small>₹/q*</small></div><div id="watchlist"></div><small>'+t('ವರದಿಯಾದ ಪ್ರಚಲಿತ ದರ; ದಿನಾಂಕ ಮತ್ತು ಘಟಕ ಪರಿಶೀಲಿಸಿ.','Reported modal quotes; check dates and trading units.')+'</small></div><div class="market-shell" id="marketDetail"></div><section><label>'+t('ಬೆಳೆ ಹುಡುಕಿ · ಕನ್ನಡ / English','Find a commodity · ಕನ್ನಡ / English')+'<input id="search" placeholder="'+t('ಉದಾ. ಟೊಮೇಟೊ, ರಾಗಿ','Try tomato, ragi, arecanut')+'" autocomplete="off"></label><div id="matches"></div><div class="bar"><small id="count"></small>'+button(t('ಎಲ್ಲಾ ದರಗಳು','All prices'),'board','quiet')+'</div><select id="item" aria-label="Commodity">'+options(list(),crop)+'</select><div id="feed" aria-live="polite"></div></section><div id="prices"></div><section><div class="bar wrap"><h3>'+t('ಸಾರಿಗೆ ಕಳೆದರೆ','Compare take-home amounts')+'</h3>'+button(t('＋ ಕೈಯಿಂದ ಸೇರಿಸಿ','＋ Manual quote'),'manual')+'</div><small>'+t('ಒಂದೇ ತಳಿ ಮತ್ತು ಗುಣಮಟ್ಟದ ದರಗಳನ್ನು ಹೋಲಿಸಿ.','Compare the same variety and grade. Check units with the mandi.')+'</small><div id="compare"></div></section><small>'+t('ಮೂಲ','Source')+' · <a href="https://enam.gov.in/dashboard/agmarknet" target="_blank" rel="noopener">AGMARKNET</a> / data.gov.in · <a href="https://mandi-api.vercel.app/docs" target="_blank" rel="noopener">Mandi API</a> by Shrinivas Nemagoudar · <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a>. '+t('ಕೊನೆಯ ವರದಿ ದಿನದ ದರಗಳು. ಮಾರಾಟದ ಮುನ್ನ ಖಚಿತಪಡಿಸಿ.','Latest reported day per product, filtered and sorted. Verify before selling.')+'</small>'
}
const alias={'Paddy(Common)':'paddy dhan','Arecanut(Betelnut/Supari)':'adike areca','Groundnut':'peanut shenga','Ragi(Finger Millet)':'raagi','Maize':'corn','Red gram/Arhar/Tur(whole)':'toor tur ತೊಗರಿ','Tomato':'ಟೊಮ್ಯಾಟೊ ಟೊಮಾಟೊ','Onion':'ಈರುಳ್ಳಿ','Wheat':'godhi ಗೋಧಿ','Ladies Finger':'okra bhindi','Bengal Gram(Gram)(Whole)':'chana','Corriander seed':'coriander seed','Cucumbar(Kheera)':'cucumber','Soyabean':'soybean'};
function findItems(q){q=q.toLowerCase().trim();return list().filter(c=>(c+' '+title(c)+' '+(alias[c]||'')).toLowerCase().includes(q))}
function search(){
 let q=$('search').value.trim(),a=findItems(q);$('matches').innerHTML=!q?'':'<div class="row wrap">'+a.slice(0,6).map(c=>button(title(c),'pick','chip','data-name="'+esc(c)+'"')).join('')+(a.length?'':button(t('ಈ ಹೆಸರಿನಿಂದ ಹುಡುಕಿ','Look up this name'),'custom'))+'</div>';
 $('item').innerHTML=options(q?a:list(),crop);$('count').textContent=t('ಲಭ್ಯವಿರುವ ಸರಕುಗಳು','Available commodities')+' · '+a.length+' / '+all.size;
 if(q)$('item').insertAdjacentHTML('afterbegin','<option value="" selected>'+t('ಆಯ್ಕೆ ಮಾಡಿ','Choose a result')+'</option>');
}
function selectCrop(c){if(!c)return;if(crop===c){show(0);return}all.add(c);crop=c;marketChoice='';chartPoint=null;selected.clear();manual=[];filter='';limit=12;show(0)}
async function get(path){let ctrl=new AbortController(),clock=setTimeout(()=>ctrl.abort(),22000);try{let r=await fetch(api+path,{signal:ctrl.signal,cache:'no-store',credentials:'omit'});if(!r.ok)throw Error();let a=await r.json();if(a.success!==true||!Array.isArray(a.data))throw Error();return a.data}finally{clearTimeout(clock)}}
async function catalog(){try{let a=await get('commodities?state=Karnataka');for(let c of a)if(typeof c==='string'&&c.trim())all.add(c);if(page===0)search()}catch{}}
function rowsFor(c){
 let a=cache.get(c)?.rows||(Object.hasOwn(seed,c)?seed[c]:[]),b=board.get(c);
 return b?.length&&(!a.length||b[0][0]>a[0][0])?b:a
}
function validRow(x){return x?.state==='Karnataka'&&typeof x.commodity==='string'&&/^\d{4}-\d\d-\d\d$/.test(x.arrival_date)&&x.arrival_date<=day()&&x.market&&Number(x.modal_price)>0&&isFinite(x.modal_price)}
function rowData(x){return [x.arrival_date,x.market,x.district,x.variety,x.grade,Number(x.min_price),Number(x.modal_price),Number(x.max_price)]}
async function dayBoard(){
 if(boardStatus==='loading')return;boardStatus='loading';let today=day();
 try{let rows=await get('prices?state=Karnataka&date='+today),group=new Map();
 for(let x of rows.filter(validRow)){if(x.arrival_date!==today)continue;let c=x.commodity;all.add(c);if(!group.has(c))group.set(c,[]);group.get(c).push(rowData(x))}
 for(let [c,rows] of group){board.set(c,rows);rememberRows(c,rows)}
 boardStatus=group.size?'ok':'empty'
 }catch{boardStatus='offline'}
 if(view==='board')drawBoard();
 if(page===0){feed();priceList();search();renderMarket()}
}
function openBoard(){
 popup('board',t('ಎಲ್ಲಾ ಸರಕುಗಳು','All commodities'),'<div id="allRows"></div>','<input id="boardSearch" placeholder="'+t('ಸರಕು ಹುಡುಕಿ','Search all items')+'"><small>'+t('ವರದಿಯಾದ ಪ್ರಚಲಿತ ದರಗಳ ವ್ಯಾಪ್ತಿ. ಸಂಪೂರ್ಣ ದರಕ್ಕಾಗಿ ಆಯ್ಕೆ ಮಾಡಿ.','Range of reported modal prices. Select an item to fetch its market details.')+'</small>');
 boardKey='';drawBoard()
}
function drawBoard(){
 let a=findItems(boardKey).sort((a,b)=>(rowsFor(b)[0]?.[0]||'').localeCompare(rowsFor(a)[0]?.[0]||''));
 let status=boardStatus==='loading'?t('ಹೊಸ ದರ ಹುಡುಕಲಾಗುತ್ತಿದೆ…','Checking daily reports…'):boardStatus==='offline'?t('ಸಂಗ್ರಹಿಸಿದ ದರಗಳು','Offline · saved quotes'):boardStatus==='empty'?t('ಇಂದಿನ ವರದಿ ಸಿಕ್ಕಿಲ್ಲ','No report returned for today'):t('ಇಂದಿನ ವರದಿ ಪರಿಶೀಲಿಸಲಾಗಿದೆ','Daily feed checked');
 $('allRows').innerHTML='<div class="tag">'+a.length+' · '+date(day())+' IST</div><small>'+status+' · '+t('ಪ್ರತಿ ದಿನದ ವರದಿ ಅಪೂರ್ಣವಾಗಿರಬಹುದು.','Coverage may be partial. Check dates.')+'</small>'+a.map(c=>{let a=rowsFor(c),rates=a.map(x=>x[6]),lo=Math.min(...rates),hi=Math.max(...rates);return '<div class="bar" style="border-top:1px solid var(--line);padding:9px 0"><div class="grow" style="overflow-wrap:anywhere"><b>'+esc(label(c))+'</b><small>'+(a.length?date(a[0][0])+' · '+(needsUnit(c)?t('ಘಟಕ ಪರಿಶೀಲಿಸಿ','verify unit'):'₹/q'):'—')+'</small></div>'+button(a.length?rs(lo)+(hi>lo?' – '+rs(hi):''):t('ಹುಡುಕಿ','Fetch'),'pick','light','data-name="'+esc(c)+'"')+'</div>'}).join('')
}

const busy=new Map();
async function fetchPrices(c,force=false){
 if(busy.has(c))return busy.get(c);
 if(!force&&cache.get(c)?.day===day()&&Date.now()-cache.get(c).time<1800000)return;
 states.set(c,'loading');if(page===0&&crop===c)feed();
 let job=(async()=>{try{
 let a=await get('prices?state=Karnataka&commodity='+encodeURIComponent(c)),d=day();
 let rows=a.filter(x=>validRow(x)&&x.commodity.toLowerCase()===c.toLowerCase()).map(rowData).sort((a,b)=>b[0].localeCompare(a[0]));
 rememberRows(c,rows);if(rows.length&&(!rowsFor(c).length||rows[0][0]>=rowsFor(c)[0][0])){cache.set(c,{day:d,time:Date.now(),rows:rows.filter(x=>x[0]===rows[0][0])});states.set(c,'ok')}else states.set(c,'empty')
 }catch{states.set(c,'offline')}finally{busy.delete(c);if(page===0&&crop===c){feed();priceList()}if(page===0)renderMarket()}})();busy.set(c,job);return job
}
function feed(){
 let a=rowsFor(crop),s=states.get(crop),d=a[0]?.[0],now=d===day(),status=s==='loading'?t('ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ…','Checking for updates…'):s==='ok'?t('ಮೂಲದಿಂದ ಪಡೆದ ದರ','Fetched from feed'):s==='empty'?t('ಹೊಸ ದರ ಇಲ್ಲ','No newer quote'):t('ಸಂಪರ್ಕ ಇಲ್ಲ · ಸಂಗ್ರಹಿಸಿದ ದರ','Feed unavailable · saved data');
 $('feed').innerHTML='<p class="note">'+status+'</p>'+(d?'<div class="bar wrap"><b>'+esc(title(crop))+' · '+date(d)+'</b><span class="tag '+(now?'':'warn')+'">'+(now?t('ಇಂದು','Today'):t('ಇಂದಿನ ದರವಲ್ಲ','Older report'))+'</span></div>':'')+'<small>'+t('ಇಂದು','Today')+' · '+date(day())+' IST</small>';
}
const needsUnit=c=>/^(Bull|Calf|Cow$|Goat|Ox$|Ram$|She |Sheep|Coconut|Tender Coconut|Betal Leaves|Flowers|Chrysanthemum|Rose|Marigold)/i.test(c);
function priceList(){
 const unit=needsUnit(crop),a=rowsFor(crop);quotes=a.filter(x=>(x[1]+' '+x[2]+' '+x[3]+' '+x[4]).toLowerCase().includes(filter.toLowerCase())).sort((a,b)=>b[6]-a[6]);
 let h='<div class="bar wrap"><h3>'+quotes.length+' '+t('ದರಗಳು','quotes')+'</h3><span class="tag">'+(unit?t('ಘಟಕ ಖಚಿತಪಡಿಸಿ','Verify unit'):t('₹ / ಕ್ವಿಂಟಲ್','₹ / quintal'))+'</span></div>';
 if(a.length)h+='<input style="margin:10px 0" id="filter" value="'+esc(filter)+'" placeholder="'+t('ಮಂಡಿ, ಜಿಲ್ಲೆ ಅಥವಾ ತಳಿ','Filter by market, district or variety')+'">';
 if(unit)h+='<p class="note">'+t('ಮಾರಾಟದ ಘಟಕ ತಿಳಿದಿಲ್ಲ. ಕ್ವಿಂಟಲ್ ದರ ಖಚಿತವಾದರೆ ಕೈಯಿಂದ ಸೇರಿಸಿ.','The feed omits the trading unit. Enter a verified per-quintal price manually to compare.')+'</p>';
 h+='<div class="tiles">'+quotes.slice(0,limit).map((x,i)=>'<article class="tile"><div class="grow"><h3>'+esc(x[1])+'</h3><small>'+[x[2],x[3],x[4]].filter(Boolean).map(esc).join(' · ')+'</small><div class="money">'+rs(x[6])+' <small class="inline">'+t('ಪ್ರಚಲಿತ','modal')+'</small></div><small>'+t('ಕನಿಷ್ಠ – ಗರಿಷ್ಠ','Min – max')+' &nbsp; '+(x[5]&&x[7]?rs(x[5])+' – '+rs(x[7]):'—')+'</small></div>'+(unit?'':button(selected.has(JSON.stringify(x))?t('✓ ಸೇರಿಸಲಾಗಿದೆ','✓ Added'):t('＋ ಹೋಲಿಸಿ','＋ Compare'),'add','light','data-i="'+i+'"'))+'</article>').join('')+'</div>';
 if(!quotes.length)h+='<p class="box warn">'+(a.length?t('ಹೊಂದುವ ಮಂಡಿ ಇಲ್ಲ','No matching markets'):t('ದರ ಸಿಕ್ಕಿಲ್ಲ. ಕೈಯಿಂದ ಸೇರಿಸಿ.','No quote available. Add a verified quote below.'))+'</p>';
 if(limit<quotes.length)h+=button(t('ಇನ್ನಷ್ಟು','Show more'),'more');let focused=document.activeElement===$('filter'),pos=$('filter')?.selectionStart;$('prices').innerHTML=h;if(focused&&$('filter')){$('filter').focus({preventScroll:true});$('filter').setSelectionRange(pos,pos)}
}
const locations={'hubballi':[15.365,75.124],'hubli':[15.365,75.124],davangere:[14.464,75.922],davanagere:[14.464,75.922],bengaluru:[12.972,77.595],bangalore:[12.972,77.595],mysore:[12.295,76.64],mysuru:[12.295,76.64],belgaum:[15.85,74.5],belagavi:[15.85,74.5],bidar:[17.91,77.52],gadag:[15.43,75.63],kalaburagi:[17.33,76.83],shimoga:[13.93,75.57],kolar:[13.14,78.13],hassan:[13,76.1],mandya:[12.52,76.9],raichur:[16.2,77.36],chitradurga:[14.23,76.4],tumkur:[13.34,77.1],dharwad:[15.46,75],haveri:[14.8,75.4],hospet:[15.27,76.39],bagalkot:[16.18,75.7],chamarajanagar:[11.92,76.94],vijayapura:[16.83,75.71],kadur:[13.55,76.01],udupi:[13.34,74.74],mangalore:[12.91,74.86]};
function city(x){return Object.keys(locations).find(y=>x.toLowerCase().replace(/apmc/g,' ').trim()===y)}
let coords;
function locate(){
 let el=$('geo'),fail=()=>el.textContent=t('ಸ್ಥಳ ಲಭ್ಯವಿಲ್ಲ. ದೂರ ನಮೂದಿಸಿ.','Location unavailable. Enter kilometres manually.');
 if(!navigator.geolocation)return fail();el.textContent=t('ಹುಡುಕಲಾಗುತ್ತಿದೆ…','Finding location…');
 navigator.geolocation.getCurrentPosition(({coords:c})=>{
 if(el!==$('geo'))return;coords=[c.longitude,c.latitude];let best=Object.entries(locations).map(([k,[a,b]])=>[k,12742*Math.asin(Math.sqrt(Math.sin((a-c.latitude)*Math.PI/360)**2+Math.cos(a*Math.PI/180)*Math.cos(c.latitude*Math.PI/180)*Math.sin((b-c.longitude)*Math.PI/360)**2))]).sort((a,b)=>a[1]-b[1])[0];
 el.textContent=t('ಸಮೀಪದ ಪಟ್ಟಿಯ ನಗರ ','Nearest mapped city ')+best[0]+' · '+fmt(best[1])+t(' ಕಿಮೀ ನೇರ ದೂರ.',' km straight line.');
 if([...selected.values()].some(x=>city(x.name)))el.insertAdjacentHTML('beforeend',button(t('OSRM ಗೆ ನನ್ನ ಸ್ಥಳ ಕಳುಹಿಸಿ ರಸ್ತೆ ದೂರ ಪಡೆಯಿರಿ','Send GPS to OSRM for road km to mapped centres'),'route'))
 },fail,{timeout:10000})
}
async function routing(){
 let el=$('geo'),a=[...selected.values()].filter(x=>city(x.name)),points=a.map(x=>locations[city(x.name)].slice().reverse());try{
 let result=await fetch('https://router.project-osrm.org/table/v1/driving/'+[coords,...points].join(';')+'?sources=0&annotations=distance&destinations='+points.map((_,i)=>i+1).join(';'));let distances=(await result.json()).distances[0];if(el!==$('geo'))return;
 a.forEach((x,i)=>{if(Number.isFinite(distances[i]))x.km=Math.round(distances[i]/100)/10});compare();$('geo').textContent=t('ನಗರ ಕೇಂದ್ರದ ಅಂದಾಜು. ಉಳಿದ ದೂರ ತುಂಬಿ.','Estimates to mapped city centres. Fill missing distances.')
 }catch{el.textContent=t('ರಸ್ತೆ ದೂರ ಸಿಗಲಿಲ್ಲ','Routing unavailable. Enter road km.')}
}
function compare(){
 let a=[...selected.values()];$('compare').innerHTML=(a.length?button(t('↑ ಇನ್ನೊಂದು ದರ ಆಯ್ಕೆ ಮಾಡಿ','↑ Choose another market'),'returnList','quiet'):'')+'<div class="grid">'+field('qty',t('ಕ್ವಿಂಟಲ್','Quintals'),.001)+field('truck',t('ವಾಹನ ₹ / ಕಿಮೀ','Truck ₹ / km'))+'</div>'+field('cost',t('ಒಟ್ಟು ಬೆಳೆ ಖರ್ಚು ₹','Total production costs ₹'))+a.map((x,i)=>'<article><div class="bar"><b>'+esc(x.name)+'</b>'+button('×','remove','light','data-i="'+i+'" aria-label="Remove"')+'</div><small>'+esc(x.detail)+' · '+rs(x.price)+'/q</small><label>'+t('ಸಾರಿಗೆ ದೂರ (ಕಿಮೀ)','Billable distance (km)')+'<input type="number" data-km="'+i+'" min="0" step="any" placeholder="km" value="'+(Number.isFinite(x.km)?x.km:'')+'"></label></article>').join('')+button(t('◎ ನನ್ನ ಸ್ಥಳ','◎ Use GPS'),'gps')+'<small id="geo"></small><div id="rank"></div>';rank()
}
function rank(){
 let a=[...selected.values()];if(!a.length){$('rank').textContent=t('ಮೇಲಿನ ದರಗಳನ್ನು ಸೇರಿಸಿ.','Add market quotes above to compare.');return}
 if(!check(['qty','truck','cost'])||!values.qty){$('rank').innerHTML=invalid();return}
 a.forEach((x,i)=>{x.index=i;x.ok=Number.isFinite(x.km)&&x.km>=0&&x.km<100000;x.net=values.qty*x.price-values.cost-values.truck*x.km});
 let filled=a.every(x=>x.ok);$('rank').innerHTML=(filled?'':'<small>'+t('ಪ್ರತಿ ದೂರ ನಮೂದಿಸಿ.','Enter each distance to rank net proceeds.')+'</small>')+a.filter(x=>x.ok).sort((a,b)=>b.net-a.net).map((x,i)=>'<div class="box">'+(i===0&&filled&&a.length>1?'★ ':'')+esc(x.name)+' · '+rs(x.net)+'<small>'+t('ಸಾರಿಗೆ ','Freight ')+rs(values.truck*x.km)+'</small>'+button(t('ಮಾರಾಟಕ್ಕೆ ಬಳಸಿ','Use in sale'),'use','','data-i="'+x.index+'"')+'</div>').join('')
}
function sale(){return '<div class="bar wrap"><h2>'+t('ಮಾರಾಟ ಮತ್ತು ಲಾಭ','Sale & profit')+'</h2>'+button(t('ಮಂಡಿ ದರ','Check market'),'check')+'</div><section><label>'+t('ಬೆಳೆ','Product')+'<select id="saleCrop">'+options(list(),saleCrop)+'</select></label><small id="origin">'+esc(origin||t('ಉದಾಹರಣೆ ಅಥವಾ ನಿಮ್ಮ ಸ್ವಂತ ದರ','Example or own quote'))+'</small><div class="grid">'+field('qty',t('ಕ್ವಿಂಟಲ್','Quintals'),.001)+field('price',t('₹ ಪ್ರತಿ ಕ್ವಿಂಟಲ್','₹ per quintal'),.01)+field('cost',t('ಬೆಳೆ ಖರ್ಚು ₹','Production ₹'))+field('freight',t('ಸಾರಿಗೆ ₹','Freight ₹'))+'</div><div id="sum"></div>'+button(t('ಮಾರಾಟ ಪರಿಶೀಲಿಸಿ','Review sale'),'saleReview','')+'</section><div id="record"></div>'}
function saleOk(){return check(['qty','price','cost','freight'])&&values.qty>0&&values.price>0}
function saleText(){let {qty:q,price:p,cost:c,freight:f}=values;return title(saleCrop)+' · '+fmt(q)+t(' ಕ್ವಿಂಟಲ್',' quintals')+' ('+fmt(q*100)+' kg) × '+rs(p)+' = '+rs(q*p)+'\n'+t('ಬೆಳೆ ಖರ್ಚು ','Crop expenses ')+rs(c)+t(', ಸಾರಿಗೆ ',', transport ')+rs(f)+'\n'+t('ಲಾಭ / ನಷ್ಟ ','Profit / loss ')+rs(q*p-c-f)}
let mode=0,entry='0',pending=[],trace='',solved=false,calcError='',historyList=[];
let category=0,fromUnit=1,toUnit=0,sourceNumber=25,tool=0,transfer=null;
const farmInputs=[[50,50.5,.5],[2,25,2400],[2,10,90],[25,2400,15000,0,0],[4,6,450]];
function groups(){
 return [
 [t('ತೂಕ','Weight'),[t('ಕಿಲೋಗ್ರಾಂ','Kilograms'),t('ಕ್ವಿಂಟಲ್','Quintals'),t('ಟನ್','Tonnes'),t('ಗ್ರಾಂ','Grams')],[1,100,1000,.001]],
 [t('ಜಮೀನು','Land area'),[t('ಎಕರೆ','Acres'),t('ಗುಂಟೆ','Guntas'),t('ಹೆಕ್ಟೇರ್','Hectares'),t('ಚದರ ಅಡಿ','Square feet'),t('ಚದರ ಮೀಟರ್','Square metres')],[43560,1089,10000/.09290304,1,1/.09290304]],
 [t('ಬೆಲೆ','Crop price'),[t('₹ / ಕೆಜಿ','₹ / kg'),t('₹ / ಕ್ವಿಂಟಲ್','₹ / quintal'),t('₹ / ಟನ್','₹ / tonne')],[1,.01,.001]],
 [t('ದ್ರವ ಪ್ರಮಾಣ','Volume'),[t('ಲೀಟರ್','Litres'),t('ಮಿಲಿಲೀಟರ್','Millilitres'),t('ಕಿಲೋಲೀಟರ್','Kilolitres')],[1,.001,1000]]
 ]
}
function farmTools(){return [
 [t('ಚೀಲದ ನಿವ್ವಳ ತೂಕ','Bags to net weight'),[t('ಚೀಲಗಳ ಸಂಖ್ಯೆ','Number of bags'),t('ತುಂಬಿದ ಚೀಲದ ಕೆಜಿ','Gross kg per bag'),t('ಖಾಲಿ ಚೀಲದ ಕೆಜಿ','Empty kg per bag')]],
 [t('ಎಕರೆಗೆ ಇಳುವರಿ','Yield per acre'),[t('ಎಕರೆ','Acres'),t('ಒಟ್ಟು ಕ್ವಿಂಟಲ್','Total quintals'),t('ಪ್ರತಿ ಕ್ವಿಂಟಲ್ ₹','₹ per quintal')]],
 [t('ಬೀಜ ಮತ್ತು ವೆಚ್ಚ','Seed quantity & cost'),[t('ಎಕರೆ','Acres'),t('ಎಕರೆಗೆ ಬೀಜ ಕೆಜಿ','Seed kg per acre'),t('ಪ್ರತಿ ಕೆಜಿ ₹','₹ per kg')]],
 [t('ಮಾರಾಟ ಮತ್ತು ಕಮಿಷನ್','Sale profit & commission'),[t('ಕ್ವಿಂಟಲ್','Quintals'),t('ಪ್ರತಿ ಕ್ವಿಂಟಲ್ ₹','₹ per quintal'),t('ಬೆಳೆ ಖರ್ಚು ₹','Production ₹'),t('ಸಾರಿಗೆ ₹','Freight ₹'),t('ಕಮಿಷನ್ %','Commission %')]],
 [t('ಕೂಲಿ ವೆಚ್ಚ','Labour cost'),[t('ಕಾರ್ಮಿಕರು','Workers'),t('ದಿನಗಳು','Days'),t('ಒಬ್ಬರ ದಿನದ ಕೂಲಿ ₹','₹ per worker per day')]]
]}
function nice(n){return Number(n.toPrecision(15))}
function digits(n){return !Number.isFinite(n)?'—':n!==0&&Math.abs(n)<1e-8?n.toExponential(5):nice(n).toLocaleString('en-IN',{maximumFractionDigits:10})}
function calcOptions(items,idx){return items.map((x,i)=>'<option value="'+i+'" '+(i===idx?'selected':'')+'>'+esc(x)+'</option>').join('')}

const quickPairs=[
 [0,1,0,'q','kg'],[0,2,1,'t','q'],[0,0,3,'kg','g'],
 [1,0,1,'acre','guntha'],[1,0,2,'acre','ha'],[1,3,1,'ft²','guntha']
];
let activePair=-1,reversePair=false,rateMode=false,mandiRate=NaN,mandiOrigin='',mandiCrop='';
let voicePair=null;
function pairText(i,reverse){let a=quickPairs[i];return reverse?a[4]+' → '+a[3]:a[3]+' → '+a[4]}
function quickKeys(){return quickPairs.map((a,i)=>button(pairText(i,activePair===i&&reversePair),'quickConvert','', 'data-i="'+i+'" aria-pressed="'+(activePair===i&&!rateMode)+'" aria-label="'+esc(pairText(i,activePair===i&&reversePair))+'; tap again to reverse"')).join('')+button(t('ದರ × ಪ್ರಮಾಣ','Rate × Qty'),'rateMode','rateKey','aria-pressed="'+rateMode+'"')}
function shownValue(){if(calcError)return NaN;try{return currentValue()}catch{return NaN}}
function liveConversion(){
 const n=shownValue();
 if(!Number.isFinite(n))return '';
 if(rateMode)return Number.isFinite(mandiRate)&&mandiRate>=0&&n>=0?digits(n)+' kg × '+rs(mandiRate)+'/q = '+rs(n*mandiRate/100):t('ಕೆಜಿ ಪ್ರಮಾಣ ಮತ್ತು ದರ ನಮೂದಿಸಿ','Enter quantity in kg and rate per quintal');
 let p=voicePair||(activePair>=0?quickPairs[activePair]:null);if(!p)return '';
 const [g,f,to,fromLabel,toLabel]=p,scales=groups()[g][2],rev=reversePair;
 return digits(n*scales[rev?to:f]/scales[rev?f:to])+' '+(rev?fromLabel:toLabel);
}
function refreshPreview(){
 if(!$('agriPreview'))return;
 $('agriPreview').textContent=liveConversion()||t('ಘಟಕ ಪರಿವರ್ತನೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ','Tap a conversion key');
 $('ratePanel').hidden=!rateMode;if($('rateSaleBtn'))$('rateSaleBtn').hidden=!rateMode;
 if(rateMode){let n=shownValue();$('rateDisplay').textContent=Number.isFinite(n)&&Number.isFinite(mandiRate)&&n>=0&&mandiRate>=0?rs(n*mandiRate/100):'—'}
}
function setQuick(i){rateMode=false;voicePair=null;if(activePair===i)reversePair=!reversePair;else{activePair=i;reversePair=false} $('agriBar').innerHTML=quickKeys();refreshPreview()}
function openRate(){rateMode=!rateMode;activePair=-1;voicePair=null;$('agriBar').innerHTML=quickKeys();refreshPreview()}
function marketToCalc(){
 let r=representative(crop);if(!r||needsUnit(crop))return;
 mandiRate=r[6];mandiCrop=crop;mandiOrigin=r[1]+' · '+r[3]+' · '+date(r[0]);rateMode=true;activePair=-1;voicePair=null;clearNum();mode=0;show(2);
}

function calculator(){
 if(mode===2)return '<div id="calc"><div class="bar"><h2>'+t('ಕೃಷಿ ಲೆಕ್ಕ','Farm calculations')+'</h2>'+button(t('ಲೆಕ್ಕಯಂತ್ರ','Calculator'),'tab2')+'</div>'+farmView()+'<small id="hintVoice" role="status"></small></div>';
 mode=0;return '<div id="calc"><div id="unifiedCalc" aria-label="Farmer calculator">'+standard()+'<small id="hintVoice" role="status"></small></div></div>';
}
function standard(){
 let keys=['C','⌫','%','÷','7','8','9','×','4','5','6','−','1','2','3','+','±','0','.','='];
 return '<div id="screen"><div class="bar">'+button(t('ಹಿಂದಿನ ಲೆಕ್ಕ','History'),'calcHistory')+'<div id="traces"></div></div><output id="answer" aria-live="polite"></output><div id="agriPreview" role="status" aria-live="polite"></div></div><div id="agriBar" aria-label="Agri conversion keys">'+quickKeys()+'</div><div id="ratePanel" '+(rateMode?'':'hidden')+'><label>'+t('₹ / ಕ್ವಿಂಟಲ್','Rate ₹ / quintal')+'<input id="mandiRate" type="number" min="0" max="1000000000" step="any" inputmode="decimal" value="'+(Number.isFinite(mandiRate)?mandiRate:'')+'"></label><div><small>'+t('ಒಟ್ಟು ಆದಾಯ · ಕೆಜಿ ಪ್ರಮಾಣ','Gross earnings · quantity in kg')+'</small><div class="rateTotal" id="rateDisplay" aria-live="polite"></div></div><small id="rateOrigin">'+esc(mandiOrigin?(marketName(mandiCrop)+' · '+mandiOrigin):t('ಕೀಪ್ಯಾಡ್ ಮೂಲಕ ಕೆಜಿ ನಮೂದಿಸಿ.','Enter kg using the keypad.'))+'</small></div><div id="pad">'+keys.map((key,i)=>button(key,'key',i===19?'gold':i%4===3?'op':i<3?'light':'digit','data-key="'+key+'"'+(i===1?' aria-label="'+t('ಅಳಿಸಿ','Backspace')+'"':''))).join('')+'</div><div class="toolsLine">'+button(t('▷ ಉತ್ತರ ಕೇಳಿ','▷ Hear result'),'calcRead') +button(t('ಮಾರಾಟಕ್ಕೆ ಬಳಸಿ','Use in sale'),'rateSale','light','id="rateSaleBtn" '+(rateMode?'':'hidden'))+'</div>';
}
function converter(){
 let g=groups(),u=g[category][1];
 return '<select class="calcChoice" aria-label="Conversion" id="calGroup">'+calcOptions(g.map(x=>x[0]),category)+'</select><section><label>'+t('ಪ್ರಮಾಣ','Amount')+'<input id="calInput" type="number" class="focusNum" min="0" step="any" inputmode="decimal" value="'+(Number.isFinite(sourceNumber)?sourceNumber:'')+'"></label><div class="toolsLine"><select id="calFrom" aria-label="From">'+calcOptions(u,fromUnit)+'</select>'+button('⇄','swapUnits','light','aria-label="'+t('ಘಟಕ ಬದಲಿಸಿ','Swap units')+'"')+'<select id="calTo" aria-label="To">'+calcOptions(u,toUnit)+'</select></div><div id="calOutcome" aria-live="polite"></div><div id="calButtons" class="row wrap"></div></section>'
}
function farmView(){
 let tools=farmTools();
 return '<select id="calTool" class="calcChoice" aria-label="Farm calculation">'+calcOptions(tools.map(x=>x[0]),tool)+'</select><section><small>'+t('ಉದಾಹರಣೆಯ ಮೊತ್ತಗಳನ್ನು ಬದಲಾಯಿಸಿ.','Replace the example values with your own.')+'</small><div class="grid">'+tools[tool][1].map((x,i)=>'<label>'+x+'<input data-farm="'+i+'" value="'+(Number.isFinite(farmInputs[tool][i])?farmInputs[tool][i]:'')+'" type="number" min="0" step="any" inputmode="decimal"></label>').join('')+'</div><div id="calOutcome" aria-live="polite"></div><div class="row wrap" id="calButtons"></div></section>'
}
function evalParts(arr){
 let total=0,term=Number(arr[0]);
 for(let i=1;i<arr.length;i+=2){
  let op=arr[i],n=Number(arr[i+1]);
  if(op==='×')term*=n;
  else if(op==='÷'){if(!n)throw Error('zero');term/=n}
  else {total+=term;term=op==='−'?-n:n}
 }
 let n=total+term;
 if(!Number.isFinite(n)||Math.abs(n)>Number.MAX_SAFE_INTEGER)throw Error('range');
 return nice(n)
}
function showNumber(s){
 if(!s)return '0';
 if(s.includes('e'))return s;
 let [whole,dec]=s.split('.');
 return (whole.startsWith('-')?'−':'')+Math.abs(Number(whole)).toLocaleString('en-IN')+(dec===undefined?'':'.'+dec)
}
function expression(a){return a.map((x,i)=>i%2?x:showNumber(x)).join(' ')}
function currentValue(){return evalParts(entry===''?pending.slice(0,-1):[...pending,entry])}
function renderKeypad(){
 let el=$('answer'),s=calcError?calcError==='zero'?t('ಸೊನ್ನೆಯಿಂದ ಭಾಗಿಸಲಾಗದು','Cannot divide by zero'):t('ಸಂಖ್ಯೆ ತುಂಬಾ ದೊಡ್ಡದು','Number too large'):showNumber(entry||pending.at(-2)||'0');
 $('traces').textContent=pending.length?expression(pending):trace;
 el.textContent=s;el.style.fontSize=s.length>15?'22px':s.length>10?'29px':'38px';refreshPreview();
}
function clearNum(){entry='0';pending=[];trace='';solved=false;calcError=''}
function press(k){
 if(k==='C')k='AC';
 if(calcError||k==='AC'||solved&&!pending.length&&/^[0-9.]$/.test(k))clearNum();
 if(solved&&pending.length&&/^[0-9.]$/.test(k)){entry='';solved=false}
 if($('hintVoice'))$('hintVoice').textContent='';
 try{
 if(/^[0-9.]$/.test(k)){
  if(k==='.'&&!entry.includes('.')&&!entry.includes('e'))entry=(entry||'0')+'.';
  else if(k!=='.'&&entry.replace(/[.-]/g,'').length<14)entry=entry==='0'?k:entry==='-0'?'-'+k:entry+k;
 }else if('÷×−+'.includes(k)){
  if(entry==='')pending[pending.length-1]=k;
  else{pending.push(entry,k);entry=''}
  trace='';solved=false
 }else if(k==='⌫'){
  if(solved)clearNum();
  else if(!entry){pending.pop();entry=pending.pop()||'0'}
  else{entry=entry.includes('e')?'0':entry.slice(0,-1);if(!entry||entry==='-')entry='0'}
 }else if(k==='±'){
  entry=entry.startsWith('-')?entry.slice(1):'-'+(entry||'0');solved=false;trace=''
 }else if(k==='%'&&entry!==''){
  let base=['+','−'].includes(pending.at(-1))?evalParts(pending.slice(0,-1)):1;
  entry=String(nice(base*Number(entry)/100));trace='';solved=true
 }else if(k==='='&&entry!==''){
  let result=currentValue();trace=expression([...pending,entry])+' =';entry=String(result);pending=[];solved=true;
  historyList.unshift({trace,entry});historyList=historyList.slice(0,15)
 }
 }catch(e){calcError=e.message}
 renderKeypad()
}
function refreshCalc(){
 if(mode===0){renderKeypad();return}
 let result='',details=[],mainNum=null,caption='',problem=t('ಸರಿಯಾದ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ.','Enter valid non-negative amounts.');transfer=null;
 const okay=a=>a.every(x=>Number.isFinite(x)&&x>=0&&x<=1e10);
 if(mode===1){
  let [,u,f]=groups()[category];
  if(Number.isFinite(sourceNumber)&&sourceNumber>=0&&sourceNumber<=Number.MAX_SAFE_INTEGER){
   let base=sourceNumber*f[fromUnit];mainNum=nice(base/f[toUnit]);
   const amountUnit=(v,i)=>category===2?'₹'+digits(v)+' '+u[i].slice(2):digits(v)+' '+u[i];
   result=amountUnit(mainNum,toUnit);caption=amountUnit(sourceNumber,fromUnit)+' =';
   details=f.map((scale,i)=>[u[i],digits(base/scale)]);
   if(category===0&&base>0&&base<=1e9)transfer={qty:nice(base/100)};
   if(category===2&&base>0&&base*100<=1e9)transfer={price:nice(base*100)}
  }
 }else{
  let a=farmInputs[tool],[x,y,z,f,m]=a;
  if(okay(a)){
   if(tool===0){
    if(x>0&&Number.isInteger(x)&&y>z){
     let net=nice(x*(y-z));mainNum=net;caption=t('ನಿವ್ವಳ ತೂಕ','Net weight');result=digits(net)+' kg';
     details=[[t('ಒಟ್ಟು ತೂಕ','Gross weight'),digits(x*y)+' kg'],[t('ಖಾಲಿ ಚೀಲಗಳು','Tare weight'),digits(x*z)+' kg'],[t('ಕ್ವಿಂಟಲ್','Quintals'),digits(net/100)]];
     if(net<=1e9)transfer={qty:nice(net/100)}
    }else problem=t('ಪೂರ್ಣ ಚೀಲಗಳ ಸಂಖ್ಯೆ ಮತ್ತು ಸರಿಯಾದ ತೂಕ ನಮೂದಿಸಿ.','Enter a positive whole bag count. Gross weight must exceed empty bag weight.')
   }
   if(tool===1&&x>0){
    mainNum=nice(y/x);caption=t('ಎಕರೆಗೆ ಇಳುವರಿ','Yield per acre');result=digits(mainNum)+' '+t('ಕ್ವಿಂಟಲ್','quintals');
    details=[[t('ಎಕರೆಗೆ ಆದಾಯ','Revenue per acre'),rs(y*z/x)],[t('ಒಟ್ಟು ಆದಾಯ','Gross revenue'),rs(y*z)]];
    if(y>0&&y<=1e7&&z>0&&z<=1e9)transfer={qty:y,price:z}
   }else if(tool===1)problem=t('ಎಕರೆ ಸೊನ್ನೆಗಿಂತ ಹೆಚ್ಚಿರಲಿ.','Area must be greater than zero.')
   if(tool===2&&x>0){mainNum=nice(x*y);caption=t('ಬೇಕಾದ ಬೀಜ','Seed required');result=digits(mainNum)+' kg';details=[[t('ಎಕರೆಗೆ ವೆಚ್ಚ','Cost per acre'),rs(y*z)],[t('ಒಟ್ಟು ವೆಚ್ಚ','Total cost'),rs(x*y*z)]]}
   if(tool===3&&x>0&&y>0&&m<=100){
    let gross=x*y,fee=gross*m/100;mainNum=nice(gross-z-f-fee);caption=t('ಲಾಭ / ನಷ್ಟ','Profit / loss');result=rs(mainNum);details=[[t('ಒಟ್ಟು ಆದಾಯ','Gross sale'),rs(gross)],[t('ಕಮಿಷನ್','Commission'),rs(fee)],[t('ಒಟ್ಟು ವೆಚ್ಚ','All expenses'),rs(z+f+fee)]]
   }else if(tool===3)problem=t('ತೂಕ ಮತ್ತು ದರ ಧನಾತ್ಮಕವಾಗಿರಲಿ. ಕಮಿಷನ್ 0–100%.','Use a positive weight and price. Commission must be 0–100%.')
   if(tool===4&&Number.isInteger(x)&&x>0){mainNum=nice(x*y*z);caption=t('ಒಟ್ಟು ಕೂಲಿ','Total wages');result=rs(mainNum);details=[[t('ದಿನದ ವೆಚ್ಚ','Daily cost'),rs(x*z)],[t('ಒಬ್ಬರಿಗೆ','Per worker'),rs(y*z)]]}
  }
 }
 $('calOutcome').innerHTML=result?'<div class="metric"><small>'+esc(caption)+'</small><div class="outcome">'+esc(result)+'</div></div>'+lines(details):'<div class="box warn">'+problem+'</div>';
 $('calButtons').innerHTML=result?button(t('▷ ಕೇಳಿ','▷ Listen'),'calcRead')+button(t('ಲೆಕ್ಕಕ್ಕೆ ಬಳಸಿ','To keypad'),'toPad','light','data-num="'+mainNum+'"')+(transfer?button(transfer.price&&!transfer.qty?t('ದರ ಮಾರಾಟಕ್ಕೆ','Use price in sale'):transfer.price?t('ಮಾರಾಟಕ್ಕೆ ಬಳಸಿ','Use both in sale'):t('ತೂಕ ಮಾರಾಟಕ್ಕೆ','Use weight in sale'),'calcSale',''):''):'';
}
function modeChange(n){mode=n;show(2)}
function calcAction(a,b,i){
 if(page!==2)return false;
 switch(a){
 case 'key':press(b.dataset.key);break;
 case 'quickConvert':setQuick(i);break;
 case 'rateMode':openRate();break;
 case 'rateSale':{let n=shownValue();if(rateMode&&Number.isFinite(n)&&n>0&&Number.isFinite(mandiRate)&&mandiRate>0){values.qty=n/100;values.kg=n;values.price=mandiRate;if(mandiCrop)saleCrop=mandiCrop;origin=mandiOrigin||t('ಲೆಕ್ಕಯಂತ್ರದ ದರ','Calculator rate');show(1)}break}
 case 'mode':modeChange(i);break;
 case 'calcRead':say(mode?$('calOutcome').innerText:$('answer').textContent+' '+liveConversion());break;
 case 'calcConvert':{
 if(calcError)return true;
 let n;try{n=currentValue()}catch(e){calcError=e.message;renderKeypad();break}
 if(n<0||n>Number.MAX_SAFE_INTEGER){speech(t('ಧನಾತ್ಮಕ ಮೊತ್ತ ಬಳಸಿ','Convert a non-negative result.'));break}
 sourceNumber=n;modeChange(1);break}
 case 'swapUnits':{let f=groups()[category][2];if(Number.isFinite(sourceNumber))sourceNumber=nice(sourceNumber*f[fromUnit]/f[toUnit]);[fromUnit,toUnit]=[toUnit,fromUnit];modeChange(1);break}
 case 'calcSale':if(transfer){Object.assign(values,transfer);if(transfer.qty)values.kg=nice(values.qty*100);if(transfer.price)origin=t('ಲೆಕ್ಕಯಂತ್ರದ ದರ','Calculator rate');show(1)}break;
 case 'toPad':clearNum();entry=b.dataset.num;solved=true;modeChange(0);break;
 case 'calcHistory':popup('history',t('ಹಿಂದಿನ ಲೆಕ್ಕ','History'),historyList.map((x,i)=>'<p>'+button(x.trace+' '+showNumber(x.entry),'recall','light','data-i="'+i+'"')+'</p>').join('')||t('ಇನ್ನೂ ಲೆಕ್ಕ ಇಲ್ಲ.','No calculations yet.'),button(t('ಅಳಿಸಿ','Clear history'),'wipe'));break;
 case 'wipe':historyList=[];dismiss();break;
 case 'recall':clearNum();entry=historyList[i].entry;trace=historyList[i].trace;solved=true;dismiss();renderKeypad();break;
 default:return false
 }return true
}
function calcTalk(raw){
 let s=raw.toLowerCase().replace(/[೦-೯]/g,c=>c.charCodeAt(0)-0xce6).replaceAll(',','').replace(/[?!.।]+$/,'').trim();
 if(voiceConversion(s))return true;
 let match=s.match(/^(?:(?:what is|calculate)\s+)?(\d+(?:\.\d+)?)\s*(multiplied by|times|x|×|\*|ಗುಣಿಸು|into|divided by|divide by|ಭಾಗಿಸು|÷|\/|plus|ಕೂಡು|\+|minus|ಕಳೆ|[-−])\s*(\d+(?:\.\d+)?)$/);
 if(match){let [,a,op,b]=match;clearNum();pending=[a,/plus|ಕೂಡು|\+/.test(op)?'+':/minus|ಕಳೆ|[-−]/.test(op)?'−':/divid|ಭಾಗ|÷|\//.test(op)?'÷':'×'];entry=b;modeChange(0);press('=');say($('answer').innerText);return true}
 return false
}
document.addEventListener('keydown',e=>{
 if(page!==2||mode!==0||view||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,select,textarea'))return;
 let k=({'*':'×','x':'×','/':'÷','-':'−','Enter':'=','Escape':'AC','Backspace':'⌫','Delete':'AC'})[e.key]||e.key;
 if(/^[0-9.+%=×÷−⌫]$|^AC$/.test(k)){if(e.key==='Enter'&&e.target.tagName==='BUTTON'&&!e.target.dataset.key&&!e.target.matches('[data-do=tab2],[data-do=mode]'))return;e.preventDefault();press(k)}
});

function voiceConversion(s){
 let names=[
 [/^(kg|kgs|kilos?|kilograms?|ಕೆಜಿ|ಕಿಲೋ(?:ಗ್ರಾಂ)?)$/,/^(quintals?|qtl|q|ಕ್ವಿಂಟಲ್(?:ಗಳು)?)$/,/^(tonnes?|tons?|metric tons?|ಟನ್)$/,/^(grams?|g|ಗ್ರಾಂ)$/],
 [/^(acres?|ಎಕರೆ(?:ಗಳು)?)$/,/^(gunt[ae]s?|gunthas?|ಗುಂಟೆ(?:ಗಳು)?)$/,/^(ha|hectares?|ಹೆಕ್ಟೇರ್)$/,/^(sq ft|square feet|square foot|ಚದರ ಅಡಿ)$/,/^(sq m|square met(?:er|re)s?|ಚದರ ಮೀಟರ್)$/],
 [],
 [/^(l|lit(?:er|re)s?|ಲೀಟರ್)$/,/^(ml|millilit(?:er|re)s?|ಮಿಲಿಲೀಟರ್)$/,/^(kl|kilolit(?:er|re)s?|ಕಿಲೋಲೀಟರ್)$/]
 ];
 let a=s.replace(/^(?:convert|change)\s+/,'').match(/^(\d+(?:\.\d+)?)\s*(.+?)\s+(?:in|into|to|=|ಎಂದರೆ|ಗೆ)\s+(.+?)$/);
 if(!a||+a[1]>1e10)return false;
 for(let j=0;j<names.length;j++){
  let f=names[j].findIndex(x=>x.test(a[2])),g=names[j].findIndex(x=>x.test(a[3]));
  if(f<0||g<0||f===g)continue;
  category=j;fromUnit=f;toUnit=g;sourceNumber=+a[1];clearNum();entry=String(sourceNumber);rateMode=false;activePair=-1;reversePair=false;voicePair=[j,f,g,groups()[j][1][f],groups()[j][1][g]];modeChange(0);say(liveConversion());return true
 }
 return false
}
const purposes=()=>kn()?['ಬೀಜ ಮತ್ತು ಬಿತ್ತನೆ ವೆಚ್ಚ','ನೀರಾವರಿ ದುರಸ್ತಿ','ಕೊಯ್ಲು ವೆಚ್ಚ','ಕೃಷಿ ಉಪಕರಣಗಳು']:['Seeds and sowing','Irrigation repairs','Harvest costs','Farm equipment'];
function loan(){return '<h2>'+t('ಕೃಷಿ ಸಾಲ ಅರ್ಜಿ','Agricultural loan form')+'</h2><div class="box warn">'+t('ಅಭ್ಯಾಸ ಮಾತ್ರ. ನಿಜವಾದ ಮಾಹಿತಿ ನಮೂದಿಸಬೇಡಿ. ಬ್ಯಾಂಕಿಗೆ ಕಳುಹಿಸುವುದಿಲ್ಲ.','Practice form with fictional terms. Use example details only. Nothing is sent to a bank.')+'</div><section><h3>01  ·  '+t('ಅರ್ಜಿದಾರರು','Farmer & purpose')+'</h3><div class="grid">'+input('name',t('ಮಾದರಿ ಹೆಸರು','Example name'),farm.name)+input('district',t('ಜಿಲ್ಲೆ','District'),farm.district)+'<label>'+t('ಬೆಳೆ','Crop')+'<select id="product">'+options(list(),farm.product)+'</select></label>'+field('area',t('ಭೂಮಿ (ಎಕರೆ)','Area (acres)'),.01)+'<label style="grid-column:1/-1">'+t('ಸಾಲದ ಉದ್ದೇಶ','Use of funds')+'<select id="purpose">'+purposes().map((x,i)=>'<option value="'+i+'" '+(farm.purpose===i?'selected':'')+'>'+x+'</option>').join('')+'</select></label></div></section><section><h3>02  ·  '+t('ಸಾಲ ಮತ್ತು ಶುಲ್ಕ','Terms & charges')+'</h3><div class="grid">'+field('principal',t('ಸಾಲ ₹','Principal ₹'),1)+field('annual',t('ವಾರ್ಷಿಕ ಸರಳ ಬಡ್ಡಿ %','Annual simple rate %'),0,'any',100)+field('months',t('ತಿಂಗಳು','Term in months'),1,1,360)+field('processing',t('ಪ್ರಕ್ರಿಯೆ ಶುಲ್ಕ ₹','Processing ₹'))+field('docs',t('ದಾಖಲೆ ವೆಚ್ಚ ₹','Documentation ₹'))+field('tax',t('ತೆರಿಗೆ ₹','Applicable tax ₹'))+field('late',t('ತಡವಾದರೆ ಒಮ್ಮೆ ₹','One-time late fee ₹'))+field('insurance',t('ವಿಮಾ ಕಂತು ₹','Insurance premium ₹'))+'</div><label class="check"><input id="cover" type="checkbox" '+(farm.cover?'checked':'')+'>'+t('ಐಚ್ಛಿಕ ವಿಮೆ ಸೇರಿಸಿ','Include optional insurance')+'</label></section><section><h3>03  ·  '+t('ನಿಮ್ಮ ಲೆಕ್ಕ','Your repayment')+'</h3><div id="sum"></div>'+cashPanel()+button(t('ಒಪ್ಪಿಗೆ ಪತ್ರ ಓದಿ / ಕೇಳಿ','Read or hear consent form'),'loanReview','')+'<small>'+t('ಮಾದರಿ ಮಾತ್ರ. ಬ್ಯಾಂಕಿನ ನಿಜವಾದ ನಿಯಮಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.','Check the actual bank’s key facts statement before borrowing.')+' <a href="https://sbi.co.in/" target="_blank" rel="noopener">SBI</a> · <a href="https://canarabank.com/" target="_blank" rel="noopener">Canara Bank</a></small></section><div id="record"></div>'}
function terms(){
 let {principal:p,annual:a,months:m,processing:b,docs:d,insurance:i,tax:x,late:l,area}=values;
 if(!check(['principal','annual','months','processing','docs','insurance','tax','late','area'])||p<1||!Number.isInteger(m)||m<1||m>360||a>100||!area||!farm.name.trim()||!farm.district.trim())return;
 i=farm.cover?i:0;let fees=b+d+i+x;if(fees>=p)return;
 let interest=Math.round(p*a*m/12)/100,repay=p+interest;
 return {interest,fees,net:p-fees,repay,total:fees+interest,late:repay+l}
}
function amounts(x){return [[t('ಆರಂಭದಲ್ಲೇ ಕಡಿತ','Upfront deductions'),rs(x.fees)],[t('ಕೈಗೆ ಸಿಗುವ ಮೊತ್ತ','Cash received'),rs(x.net)],[t('ಸರಳ ಬಡ್ಡಿ','Simple interest'),rs(x.interest)],[t('ಒಟ್ಟು ಸಾಲ ವೆಚ್ಚ','Total borrowing cost'),rs(x.total)],[t('ತಡವಾದರೆ ಒಟ್ಟು ಪಾವತಿ','Due if late'),rs(x.late)]]}
function update(){
 if(page===1)updateTarget();
 if(page===3){drawDocs();drawCash()}
 if(page===0){search();feed();priceList();compare();renderMarket();return}
 if(page===1)$('sum').innerHTML=saleOk()?'<div class="metric">'+esc(saleText())+'</div>':invalid();
 if(page===2){refreshCalc();return}
 if(page===3){let x=terms();$('sum').innerHTML=x?lines(amounts(x))+'<div class="metric">'+t('ಅವಧಿಯ ಕೊನೆಯಲ್ಲಿ ಒಂದೇ ಪಾವತಿ','Single payment at maturity')+'<div class="big">'+rs(x.repay)+'</div>'+t('ಸಾಲ + ಬಡ್ಡಿ','Principal + interest')+'</div><small>'+rs(values.principal)+' × '+values.annual+'% × '+values.months+' / 12 = '+rs(x.interest)+'</small>':invalid()+'<small>'+t('ಶುಲ್ಕ ಸಾಲಕ್ಕಿಂತ ಕಡಿಮೆ ಇರಬೇಕು.','Fees must be less than principal. Use whole months.')+'</small>'; $('insurance').disabled=!farm.cover}
 if($('record'))$('record').innerHTML=receipts.filter(x=>x.page===page).map(x=>'<details><summary>'+t('ಅಭ್ಯಾಸದ ದೃಢೀಕರಣ','Practice receipt')+' · '+esc(x.when)+'</summary><div class="box">'+esc(x.text)+'</div></details>').join('')
}
function stop(){generation++;playToken++;if(rec){rec.abort();rec=null}window.speechSynthesis?.cancel()}
function dismiss(){endCamera();stop();view='';dialogData=null;$('shade').hidden=true;$('content').innerHTML=$('bottom').innerHTML='';$('main').inert=$('nav').inert=$('lang').disabled=false;if(prevFocus?.isConnected)prevFocus.focus({preventScroll:true});prevFocus=null}
function popup(type,name,content,bottom){
 if(view)dismiss();prevFocus=document.activeElement;view=type;$('title').textContent=name;$('content').innerHTML=content;$('bottom').innerHTML=bottom;$('shade').hidden=false;$('main').inert=$('nav').inert=$('lang').disabled=true;$('close').focus({preventScroll:true})
}
function speech(s){let el=$('speech')||($('cashVoiceStatus')&&$('cashVoiceStatus').getBoundingClientRect().top<window.innerHeight?$('cashVoiceStatus'):$('hintVoice'));if(el)el.textContent=s}
function say(text,done){
 stop();const token=playToken,fail=()=>speech(t('ಧ್ವನಿ ಲಭ್ಯವಿಲ್ಲ. ಪಠ್ಯ ಓದಿ.','Speech unavailable. Please read the text.'));
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return fail();
 let voices=speechSynthesis.getVoices(),voice=voices.find(v=>v.lang.replace('_','-').toLowerCase()===lang().toLowerCase())||voices.find(v=>v.lang.startsWith($('lang').value));if(voices.length&&!voice)return fail();
 let parts=text.replace(/₹([\d,.]*\d)/g,(_,x)=>x.replaceAll(',','')+t(' ರೂಪಾಯಿ',' rupees')).replaceAll('%',t(' ಶೇಕಡಾ',' percent')).split(/\n|(?<=\.)\s+/).filter(Boolean);
 function next(){if(token!==playToken)return;if(!parts.length){speech('');if(done)done();return}
 let u=new SpeechSynthesisUtterance(parts.shift());if(voice)u.voice=voice;u.lang=lang();u.rate=.9;u.onend=next;u.onerror=()=>{if(token===playToken)fail()};speech(t('ಓದಲಾಗುತ್ತಿದೆ…','Reading aloud…'));speechSynthesis.speak(u)}
 next()
}
function hear(agree,callback){
 stop();const id=generation,R=window.SpeechRecognition||window.webkitSpeechRecognition;
 let fail=()=>{if(id===generation)speech(t('ಧ್ವನಿ ಲಭ್ಯವಿಲ್ಲ. ಪಠ್ಯ ಬಳಸಿ.','Microphone unavailable. Use the text controls.'))};
 if(!R)return fail();try{let a=rec=new R;a.lang=lang();a.interimResults=false;let heard=false;a.onerror=fail;a.onend=()=>{if(!heard&&id===generation)fail()};
 a.onresult=e=>{if(id!==generation)return;heard=true;let s=e.results[0][0].transcript.trim();speech('');if(agree){
 if(s.toLowerCase().replace(/[.!।]+$/,'')===phrase().toLowerCase())confirmReview(true);else speech(t('ಒಪ್ಪಿಗೆ ದಾಖಲಾಗಿಲ್ಲ. ಕೇಳಿಸಿದ್ದು ','No agreement recorded. Heard ')+s)
 }else if(callback)callback(s);else ask(s)};speech(t('ಕೇಳುತ್ತಿದ್ದೇನೆ…','Listening…'));a.start()}catch{fail()}
}
const phrase=()=>t('ನಾನು ಒಪ್ಪುತ್ತೇನೆ','I agree');
function sections(){
 let sample=t('ಇದು ಅಭ್ಯಾಸ ಮಾತ್ರ. ಯಾವುದೇ ಅರ್ಜಿ, ಸಾಲ ಅಥವಾ ಮಾರಾಟ ನಡೆಯುವುದಿಲ್ಲ.','Practice only. This does not submit an application, make a loan or complete a sale.');
 if(page===1)return [[t('ಮಾರಾಟ ವಿವರ','Sale summary'),saleText()+'\n'+origin],[t('ಮಾರಾಟ ಒಪ್ಪಿಗೆ','Sale consent'),sample+t(' ಬೆಲೆ, ತೂಕ ಮತ್ತು ಖರ್ಚು ಪರಿಶೀಲಿಸಿದ್ದೇನೆ.',' I have checked the quote, weight and expenses.')]];
 let x=terms(),v=values;
 return [
 [t('ಅರ್ಜಿ ವಿವರ','Application'),sample+'\n'+(docs.length?t('ಲಗತ್ತಿಸಿದ ಪುಟಗಳ ಸಂಖ್ಯೆ ','Attached files ')+docs.length+t('. ನಮೂದಿಸಿದ ವಿವರಗಳನ್ನೇ ಓದಲಾಗುತ್ತದೆ. ','. Only entered terms are read. '):'')+farm.name+', '+farm.district+'. '+title(farm.product)+', '+v.area+t(' ಎಕರೆ. ',' acres. ')+purposes()[farm.purpose]+'. '+t('ಸಾಲದ ಮೊತ್ತ ','Principal ')+rs(v.principal)+'.'],
 [t('ಮೊದಲ ದಿನದ ಕಡಿತ','Upfront charges'),t('ಪ್ರಕ್ರಿಯೆ ','Processing ')+rs(v.processing)+t('. ದಾಖಲೆ ','. Documentation ')+rs(v.docs)+t('. ತೆರಿಗೆ ','. Tax ')+rs(v.tax)+t('. ಐಚ್ಛಿಕ ವಿಮೆ ','. Optional insurance ')+rs(farm.cover?v.insurance:0)+'. '+t('ಆರಂಭದಲ್ಲೇ ಒಟ್ಟು ಕಡಿತ ','Total withheld at disbursement ')+rs(x.fees)+'. '+t('ನನ್ನ ಕೈಗೆ ಸಿಗುವುದು ','I receive ')+rs(x.net)+'. '+(promised===null?'':t('ಹೇಳಿದ ಮೊತ್ತ ','Document amount ')+rs(promised)+'. '+cashMessage())],
 [t('ಬಡ್ಡಿ ಮತ್ತು ಪಾವತಿ','Interest & repayment'),t('ಪೂರ್ಣ ಸಾಲದ ಮೇಲಿನ ವಾರ್ಷಿಕ ಸರಳ ಬಡ್ಡಿ ','Annual simple interest on the full principal is ')+v.annual+'%. '+v.months+t(' ತಿಂಗಳ ಬಡ್ಡಿ ',' months of interest cost ')+rs(x.interest)+'. '+t('ಅವಧಿಯ ಕೊನೆಯಲ್ಲಿ ಒಮ್ಮೆ ಪಾವತಿಸಬೇಕಾದ ಮೊತ್ತ ','I repay once at maturity ')+rs(x.repay)+'. '+t('ಬಡ್ಡಿ ಮತ್ತು ಶುಲ್ಕ ಸೇರಿ ಒಟ್ಟು ವೆಚ್ಚ ','Total cost including interest and charges is ')+rs(x.total)+'. '+t('ತಡವಾದರೆ ಒಮ್ಮೆ ಹೆಚ್ಚುವರಿ ','If late, a single extra charge of ')+rs(v.late)+t('. ಆಗ ಒಟ್ಟು ಪಾವತಿ ','. Total then due ')+rs(x.late)+'.'],
 [t('ನನ್ನ ಒಪ್ಪಿಗೆ','My consent'),t('ಈ ಉದಾಹರಣೆಯಲ್ಲಿ ಆಸ್ತಿ ಒತ್ತೆ ಅಥವಾ ಮುಂಗಡ ಪಾವತಿ ದಂಡ ಇಲ್ಲ. ನಿಜವಾದ ಬ್ಯಾಂಕಿನ ಷರತ್ತು ಬೇರೆಯಾಗಬಹುದು. ನಾನು ನಿರಾಕರಿಸಬಹುದು ಅಥವಾ ಬದಲಾಯಿಸಬಹುದು. ವಿವರಗಳು ನನಗೆ ಅರ್ಥವಾಗಿವೆ. ಈ ಅಭ್ಯಾಸಕ್ಕೆ ಮಾತ್ರ ಒಪ್ಪುತ್ತೇನೆ.','This example requires no collateral and has no early repayment penalty. Actual bank terms may differ. I may decline or go back to change details. I understand these terms and agree only to this practice example.')+'\n'+t('ಈ ಪುಟ ಮುಚ್ಚಿದಾಗ ದಾಖಲೆ ಅಳಿಯುತ್ತದೆ. ಧ್ವನಿ ಬಳಸಿದರೆ ಬ್ರೌಸರ್ ಧ್ವನಿ ಸೇವೆಗೆ ಕಳುಹಿಸಬಹುದು.','The receipt lasts only until this page closes or reloads. If I use voice, my browser may send audio to its speech service.')]]
}
function startReview(){
 if(page===3&&!$('promised').reportValidity())return;
 if(page===3?!terms():!saleOk()){$('sum').scrollIntoView({block:'center'});return}
 popup('review',page===3?t('ಸಾಲ ಒಪ್ಪಿಗೆ ಪತ್ರ','Loan consent form'):t('ಮಾರಾಟ ಪರಿಶೀಲನೆ','Sale review'),'','');
 dialogData={parts:sections(),step:0,reviewed:false};reviewPage()
}
function reviewPage(){
 stop();let d=dialogData,i=d.step,n=d.parts.length;
 $('content').innerHTML='<p class="tag">'+(i+1)+' / '+n+'</p><h2>'+esc(d.parts[i][0])+'</h2><div class="box">'+esc(d.parts[i][1])+'</div>'+button(t('▷ ಓದಿ ಕೇಳಿಸಿ','▷ Read aloud'),'speakTerms')+'<label class="check"><input id="read" type="checkbox">'+t('ಈ ಭಾಗ ಓದಿದ್ದೇನೆ ಅಥವಾ ಕೇಳಿದ್ದೇನೆ ಮತ್ತು ಅರ್ಥ ಮಾಡಿಕೊಂಡಿದ್ದೇನೆ.','I have read or heard this section and understand it.')+'</label><small id="speech" role="status"></small>';
 $('content').scrollTop=0;
 $('bottom').innerHTML='<div class="row wrap">'+button(t('ರದ್ದು','Decline'),'cancel','light')+(i?button(t('ಹಿಂದೆ','Back'),'back'):'')+button(i+1===n?t('ದೃಢೀಕರಣಕ್ಕೆ ಹೋಗಿ','Go to confirmation'):t('ಮುಂದೆ','Next'),'next','grow','id="next" disabled')+'</div>'
}
function finalReview(){
 stop();let d=dialogData;d.reviewed=true;
 $('content').innerHTML='<h3>'+t('ಅಭ್ಯಾಸದ ಅಂತಿಮ ದೃಢೀಕರಣ','Final practice confirmation')+'</h3><div class="box">'+esc(d.parts.map(x=>x[1]).join('\n\n'))+'</div><p>'+t('ಒಪ್ಪಿದರೆ ಹೇಳಿ ','To agree by voice say ')+ '“'+phrase()+'”</p><small id="speech" role="status"></small>';
 $('content').scrollTop=0;$('bottom').innerHTML='<div class="row wrap">'+button(t('ನಿರಾಕರಿಸಿ','Decline'),'cancel')+button(t('◉ ಧ್ವನಿ ಒಪ್ಪಿಗೆ','◉ Voice agreement'),'voiceAgree','gold')+button(t('ಅಭ್ಯಾಸಕ್ಕೆ ಒಪ್ಪುತ್ತೇನೆ','Agree to practice'),'agree','')+'</div>'
}
function confirmReview(voice){
 if(view!=='review'||!dialogData?.reviewed||JSON.stringify(dialogData.parts)!==JSON.stringify(sections()))return;
 let text=dialogData.parts.map(x=>x.join('\n')).join('\n\n')+'\n'+(voice?t('ಧ್ವನಿ','Voice'):t('ಬಟನ್','Button'))+' · '+phrase();let when=new Date().toLocaleString(lang());
 receipts.unshift({page,text,when});dismiss();update();$('record').scrollIntoView({block:'nearest'});$('record').querySelector('details').open=true
}
function manualForm(){popup('manual',t('ಮಂಡಿ ದರ ಸೇರಿಸಿ','Add a verified quote'),input('marketName',t('ಮಂಡಿ','Market'),'')+'<label>'+esc(title(crop))+' · ₹ / q<input id="manualPrice" type="number" min="0.01" step="any"></label><small id="speech"></small>',button(t('ಸೇರಿಸಿ','Add to comparison'),'saveManual',''))}
function addManual(){let name=$('marketName').value.trim(),price=$('manualPrice').valueAsNumber;if(!name||!(price>0&&price<=1e9))return speech(t('ಮಂಡಿ ಮತ್ತು ದರ ನಮೂದಿಸಿ.','Enter a market and positive price.'));selected.set('custom'+Date.now(),{name,price,detail:t('ನಿಮ್ಮ ದರ','Your quote')});dismiss();compare()}
function openChat(){
 popup('chat',t('ಕೃಷಿ ಮಿತ್ರ','Farm assistant'),'<div id="messages" aria-live="polite"></div><div id="chips"></div>', '<div class="row"><input id="question" class="grow" placeholder="'+t('ನಿಮ್ಮ ಪ್ರಶ್ನೆ…','Ask a question…')+'">'+button('➜','send','','aria-label="Send"')+'</div><div class="row wrap">'+button(t('◉ ಮಾತನಾಡಿ','◉ Speak'),'mic','gold')+button(t('▷ ಕೇಳಿ','▷ Listen'),'listen')+button(t('ಅಳಿಸಿ','Clear'),'clear','quiet')+'</div><span id="speech" role="status"></span><small>'+t('ಮಾರ್ಗದರ್ಶಿ ಉತ್ತರಗಳು. ಖಾಸಗಿ ಮಾಹಿತಿ ನೀಡಬೇಡಿ. ಧ್ವನಿಯನ್ನು ಬ್ರೌಸರ್ ಸೇವೆ ಸಂಸ್ಕರಿಸಬಹುದು.','Guided answers. Avoid private details. Browser services may process audio.')+'</small>');
 renderChat()
}
function renderChat(){
 if(view!=='chat')return;
 let hello=t('ನಮಸ್ಕಾರ! “ಸಾಲದ ಅರ್ಜಿ ತೆರೆ”, “ಹವಾಮಾನ ತೆರೆ” ಅಥವಾ “ಮಾರುಕಟ್ಟೆ ತೆರೆ” ಎನ್ನಿ. ಕೃಷಿ ಪ್ರಶ್ನೆಯನ್ನೂ ಕೇಳಿ.','Say “open loan form”, “open weather” or “open markets”. You can also ask a farming question.');
 $('messages').innerHTML='<div class="msg">'+hello+'</div>'+messages.map(m=>'<div class="msg '+(m.me?'me':'')+'">'+esc(m.text)+(m.open?'<br>'+button(t('ದರ ನೋಡಿ','View quotes'),'pick','light','data-name="'+esc(m.open)+'"'):'')+'</div>').join('');
 $('chips').innerHTML=[title(crop)+t(' ಬೆಲೆ',' price'),t('25 ಕ್ವಿಂಟಲ್ ಗೋಧಿ 2400','25 quintals wheat at 2400'),t('ನೀರಾವರಿ','Irrigation'),t('ಕೀಟ','Pests'),t('ಮಣ್ಣು ಪರೀಕ್ಷೆ','Soil test'),t('ಸಾಲದ ಶುಲ್ಕ','Loan fees')].map(x=>button(x,'prompt','chip')).join('');
 $('content').scrollTop=$('content').scrollHeight
}
const topics=[
 [/soil|ಮಣ್ಣು|ಮಣ್ಣಿನ/, 'ಒಂದೇ ರೀತಿಯ ಜಮೀನಿನ ಹಲವೆಡೆ ಮಣ್ಣಿನ ಮಾದರಿ ತೆಗೆದುಕೊಳ್ಳಿ. ಗೊಬ್ಬರದ ರಾಶಿ ಮತ್ತು ಬದುವನ್ನು ತಪ್ಪಿಸಿ. ಬೆಳೆ ಮತ್ತು ಜಮೀನಿನ ವಿವರದೊಂದಿಗೆ ಸ್ಥಳೀಯ ಮಣ್ಣು ಪರೀಕ್ಷಾ ಕೇಂದ್ರಕ್ಕೆ ಕೊಡಿ.','Take samples from several points in each uniform field, away from bunds and manure piles. Label the plot and intended crop. Ask your local soil lab about sampling depth and a crop-specific nutrient plan.'],
 [/irrigat|water|ನೀರು|ನೀರಾವರಿ|ನೀರಿನ/, 'ಬೇರುಗಳ ಬಳಿ ತೇವಾಂಶ ಪರೀಕ್ಷಿಸಿ. ಮಣ್ಣು ಇನ್ನೂ ಒದ್ದೆಯಾಗಿದ್ದರೆ ನೀರು ಹಾಕುವುದನ್ನು ಮುಂದೂಡಿ. ಮಳೆ ಮುನ್ಸೂಚನೆ ನೋಡಿ. ನೀರು ನಿಂತರೆ ಮೊದಲು ಬಸಿದು ಹೋಗಲು ವ್ಯವಸ್ಥೆ ಮಾಡಿ.','Check moisture at root depth in several places. If it is still wet, delay watering. Check the rain forecast and clear drainage where water is standing. Sandy soil usually needs smaller, more frequent applications.'],
 [/pest|insect|aphid|worm|disease|yellow|spots|ಕೀಟ|ರೋಗ|ಹುಳು|ಹಳದಿ/, 'ಎಲೆಗಳ ಎರಡೂ ಬದಿ ಮತ್ತು ಬೇರುಗಳನ್ನು ನೋಡಿ. ಎಷ್ಟು ಗಿಡಗಳಿಗೆ ಸಮಸ್ಯೆ ಇದೆ ಎಂದು ಗುರುತಿಸಿ. ಚಿತ್ರ ಮತ್ತು ಬೆಳೆಯ ವಯಸ್ಸನ್ನು ಕೃಷಿ ವಿಜ್ಞಾನ ಕೇಂದ್ರಕ್ಕೆ ತೋರಿಸಿ. ಕಾರಣ ತಿಳಿಯದೆ ಔಷಧ ಸಿಂಪಡಿಸಬೇಡಿ.','Inspect both leaf surfaces, stems and roots. Note whether the problem occurs in patches or across the field. Photograph symptoms and show the crop age and photos to your Krishi Vigyan Kendra before choosing a treatment.'],
 [/fertili|manure|nutrient|urea|ಗೊಬ್ಬರ|ರಸಗೊಬ್ಬರ/, 'ಮಣ್ಣಿನ ಪರೀಕ್ಷೆ, ಬೆಳೆ ಮತ್ತು ಹಂತದ ಪ್ರಕಾರ ಗೊಬ್ಬರದ ಪ್ರಮಾಣ ಆಯ್ಕೆ ಮಾಡಿ. ಈಗಾಗಲೇ ಹಾಕಿದ ಪೋಷಕಾಂಶಗಳನ್ನು ಲೆಕ್ಕಕ್ಕೆ ತೆಗೆದುಕೊಳ್ಳಿ. ಭಾರಿ ಮಳೆಗೆ ಮೊದಲು ಹಾಕಬೇಡಿ.','Use a soil test and the crop’s growth stage to select a nutrient plan. Count manure and earlier applications. Avoid applying immediately before heavy rain. Ask the local extension officer for a suitable dose.'],
 [/seed|sow|plant|ಬಿತ್ತ|ಬೀಜ|ನಾಟಿ/, 'ಜಿಲ್ಲೆಯ ಮಳೆ ಮತ್ತು ನೀರಾವರಿಗೆ ಸೂಕ್ತವಾದ ಶಿಫಾರಸು ತಳಿ ಆರಿಸಿ. ಬೀಜದ ಅವಧಿ ಮತ್ತು ಮೊಳಕೆ ಪ್ರಮಾಣ ನೋಡಿ. ರೈತ ಸಂಪರ್ಕ ಕೇಂದ್ರದಲ್ಲಿ ಬಿತ್ತನೆ ಸಮಯ ಮತ್ತು ಅಂತರ ಪರಿಶೀಲಿಸಿ.','Choose a variety recommended for your district, rainfall and irrigation. Check the seed label, germination and expiry. Verify local planting windows and spacing with your Raitha Samparka Kendra.'],
 [/stor|harvest|ಕೊಯ್ಲು|ಸಂಗ್ರಹ/, 'ಒಣ ಧಾನ್ಯವನ್ನು ತೇವಾಂಶ ಪರೀಕ್ಷಿಸಿ ಶುದ್ಧ ಚೀಲಗಳಲ್ಲಿ ನೆಲದಿಂದ ಮೇಲಿಡಿ. ಹಣ್ಣು ತರಕಾರಿಗಳನ್ನು ನೆರಳಲ್ಲಿ ವಿಂಗಡಿಸಿ ಗಾಳಿ ಆಡುವ ಪೆಟ್ಟಿಗೆ ಬಳಸಿ.','Check grain moisture before storage. Keep clean bags off the floor and away from damp walls. Sort fresh produce in the shade and use ventilated crates to reduce bruising.'],
 [/kcc|scheme|subsid|ಯೋಜನೆ|ಸಹಾಯಧನ/, 'ಕಿಸಾನ್ ಕ್ರೆಡಿಟ್ ಕಾರ್ಡ್ ಬಗ್ಗೆ ಬ್ಯಾಂಕ್ ಶಾಖೆಯಲ್ಲಿ ವಿಚಾರಿಸಿ. ಅರ್ಹತೆ, ದಾಖಲೆ, ಬಡ್ಡಿ ಮತ್ತು ಶುಲ್ಕವನ್ನು ಲಿಖಿತವಾಗಿ ಪಡೆಯಿರಿ. ಇಲ್ಲಿ ಆಧಾರ್ ಅಥವಾ ಬ್ಯಾಂಕ್ ಮಾಹಿತಿ ಹಂಚಬೇಡಿ.','Ask a bank branch about Kisan Credit Card eligibility, accepted land or cultivation records and written fees. For subsidies ask your Raitha Samparka Kendra. Never share an OTP or bank details here.'],
 [/rain|weather|ಮಳೆ|ಹವಾಮಾನ/, 'ಇಲ್ಲಿ ನೇರ ಹವಾಮಾನ ಮಾಹಿತಿ ಇಲ್ಲ. ಬಿತ್ತನೆ ಅಥವಾ ನೀರಾವರಿ ಮೊದಲು ಹವಾಮಾನ ಇಲಾಖೆಯ ಜಿಲ್ಲಾ ಮುನ್ಸೂಚನೆ ಪರಿಶೀಲಿಸಿ.','I have no live weather feed. Check the India Meteorological Department district forecast and local agromet advisory before sowing or irrigation.']
];
function detect(s){
 let found='',best=0;
 for(let c of all){let keys=[c,c.split('(')[0],title(c),...(alias[c]||'').split(' ')];for(let key of keys){
 let a=key.toLowerCase().trim();if(a.length<=best||!a)continue;
 if(/[a-z]/.test(a)?(' '+s.replace(/[^a-z ]/g,' ')+' ').includes(' '+a+' '):s.includes(a)){found=c;best=a.length}
 }}return found
}
async function answer(s){
 s=s.toLowerCase().replace(/[೦-೯]/g,x=>String(x.charCodeAt(0)-0xce6)).replaceAll(',','');
 let nums=(s.match(/\d+(?:\.\d+)?/g)||[]).map(Number),c=detect(s),[q,p,b]=nums;
 if(/weather|forecast|rain|ಮಳೆ|ಹವಾಮಾನ/.test(s)){return {text:climateText||t('ಹವಾಮಾನ ತೆರೆಯಿರಿ ಎಂದು ಹೇಳಿ ಮತ್ತು ಸ್ಥಳ ಆಯ್ಕೆ ಮಾಡಿ.','Say “open weather” and select your location for a three-day forecast.')}}
 if(/loan|interest|emi|ಸಾಲ|ಬಡ್ಡಿ|ಶುಲ್ಕ/.test(s)){
 if(nums.length===3&&q>0&&p<=100&&b>0&&b<=360&&/months?|ತಿಂಗಳ|ತಿಂಗಳು/.test(s)&&!s.match(/(?:years?|ವರ್ಷ)/)){let i=q*p*b/1200;return {text:t('ಸರಳ ಬಡ್ಡಿ ','Simple interest ')+rs(i)+t(' · ಶುಲ್ಕ ಇಲ್ಲದೆ ಒಟ್ಟು ',' · Total before fees ')+rs(q+i)}}
 let x=terms();return {text:!x?t('ಸಾಲ ಅರ್ಜಿ ಪರಿಶೀಲಿಸಿ','Check the example loan form'):t('ಮಾದರಿ ಸಾಲ · ','Sample loan · ')+rs(values.principal)+' / '+values.months+t(' ತಿಂಗಳು',' months')+'\n'+amounts(x).map(a=>a.join(' ')).join('\n')+'\n'+t('ಕೊನೆಯಲ್ಲಿ ಪಾವತಿ ','At maturity ')+rs(x.repay)}
 }
 for(let [re,a,e] of topics)if(re.test(s)&&!(c&&(/price|mandi|market|rate|ಬೆಲೆ|ದರ/.test(s)||s===c.toLowerCase()||s===title(c))))return {text:t(a,e)};
 if(nums.length>=2&&q>0&&p>0&&/quintal|ಕ್ವಿಂಟ|kg|ಕೆಜಿ|ಕಿಲೋ|sell|ಮಾರಾಟ| at |₹/.test(s)){
 let kg=/\d\s*(kg|ಕಿಲೋ|ಕೆಜಿ)/.test(s),perKg=/per\s*kg|\/kg|ಪ್ರತಿ ಕೆಜಿ/.test(s),mult=(kg?q/100:q)*(perKg?100:1),total=mult*p;
 return {text:title(c||saleCrop)+' · '+fmt(kg?q:q*100)+' kg\n'+fmt(mult)+(perKg?' kg':' q')+' × '+rs(p)+' = '+rs(total)+(b!==undefined&&/expense|cost|ಖರ್ಚು/.test(s)?'\n'+t('ಲಾಭ ','Profit ')+rs(total-b):t(' (ಖರ್ಚು ಕಳೆಯುವ ಮೊದಲು)',' before expenses'))}
 }
 if(q!==undefined&&/kg|quintal|ಕ್ವಿಂಟ|ಕೆಜಿ|ಕಿಲೋ/.test(s)&&/convert|how many|to |ಎಷ್ಟು|kg|ಕೆಜಿ|ಕಿಲೋ/.test(s)&&!/price|rate|ಬೆಲೆ/.test(s)){
 let kg=/\d\s*(kg|ಕಿಲೋ|ಕೆಜಿ)/.test(s)?q:q*100;return {text:fmt(kg)+' kg = '+fmt(kg/100)+t(' ಕ್ವಿಂಟಲ್',' quintals')}}
 if(/profit|loss|expense|ಲಾಭ|ನಷ್ಟ|ಖರ್ಚು/.test(s))return {text:saleOk()?saleText():t('ಮಾರಾಟ ವಿವರ ಪರಿಶೀಲಿಸಿ','Check the sale inputs')};
 if(c||/price|mandi|market|rate|ಬೆಲೆ|ಮಾರುಕಟ್ಟೆ|ದರ/.test(s)){
 c=c||crop;await Promise.race([fetchPrices(c),new Promise(ok=>setTimeout(ok,3200))]);let a=rowsFor(c);
 let local=a.filter(v=>[v[1].replace(/apmc/ig,'').trim(),v[2]].some(n=>n&&n.length>2&&s.includes(n.toLowerCase())));if(local.length)a=local;
 let x=a.slice().sort((a,b)=>b[6]-a[6])[0];
 return {text:x?(states.get(c)==='ok'?'':t('ಸಂಗ್ರಹಿಸಿದ ದರ · ','Saved quote · '))+title(c)+' · '+date(x[0])+(x[0]!==day()?t(' · ಹಳೆಯ ವರದಿ',' · older report'):'')+'\n'+t('ಅತ್ಯಧಿಕ ಪ್ರಚಲಿತ ದರ ','Highest listed modal price ')+rs(x[6])+(needsUnit(c)?t(' · ಘಟಕ ಪರಿಶೀಲಿಸಿ',' · verify unit'):'/q')+'\n'+x[1]+' · '+x[3]+t('. ತಳಿ ಮತ್ತು ಸಾರಿಗೆ ಪರಿಶೀಲಿಸಿ.','. Check variety and freight.'):t('ದರ ಸಿಕ್ಕಿಲ್ಲ','No quote found.'),open:c}}
 return {text:t('ನಾನು ಬೆಲೆ, ತೂಕ, ಸಾಲ, ಬಿತ್ತನೆ, ಮಣ್ಣು ಮತ್ತು ನೀರಾವರಿ ಬಗ್ಗೆ ಉತ್ತರಿಸಬಲ್ಲೆ. ಸ್ಥಳೀಯ ಸಲಹೆಗೆ ಕಿಸಾನ್ ಕಾಲ್ ಸೆಂಟರ್ 1800-180-1551 ಸಂಪರ್ಕಿಸಿ.','I can help with a quoted price, weight, loan costs, sowing, soil or watering. For field-specific advice call Kisan Call Centre at 1800-180-1551.')}
}
async function ask(s){
 s=s.trim();if(!s)return;if(navigateVoice(s))return;stop();let token=generation;$('question').value='';let a={text:'…'};messages.push({text:s,me:true},a);renderChat();
 Object.assign(a,await answer(s));if(view!=='chat')return;renderChat();if(token===generation)say(a.text)
}
function onClick(b){
 let action=b.dataset.do,i=+b.dataset.i,x=quotes[i];
 if(extraAction(action,b,i))return;
 if(action==='tab2'){mode=0;return show(2)}
 if(action.startsWith('tab'))return show(+action.slice(-1));
 switch(action){
 case 'board':openBoard();break;
 case 'refresh':dayBoard();catalog();fetchPrices(crop,true);break;
 case 'custom':selectCrop($('search').value.trim().slice(0,80));break;
 case 'pick':selectCrop(b.dataset.name);break;
 case 'more':limit+=12;priceList();break;
 case 'add':if(!selected.has(JSON.stringify(x)))selected.set(JSON.stringify(x),{name:x[1],detail:date(x[0])+' · '+x[3]+' · '+x[4],price:x[6]});compare();priceList();$('compare').scrollIntoView({block:'nearest'});break;
 case 'returnList':$('prices').scrollIntoView({block:'start'});break;
 case 'remove':selected.delete([...selected.keys()][i]);compare();priceList();break;
 case 'gps':locate();break;
 case 'route':routing();break;
 case 'manual':manualForm();break;
 case 'saveManual':addManual();break;
 case 'use':{let a=[...selected.values()][i];if(!a?.ok)break;saleCrop=crop;values.price=a.price;values.freight=num(a.km*values.truck);origin=a.name+' · '+a.detail;show(1);break}
 case 'check':if(crop!==saleCrop)selectCrop(saleCrop);else show(0);break;
 case 'saleReview':case 'loanReview':startReview();break;
 case 'cancel':dismiss();break;
 case 'speakTerms':say(dialogData.parts[dialogData.step].join('. '));break;
 case 'back':dialogData.step--;reviewPage();break;
 case 'next':if(!$('read')?.checked)break;if(dialogData.step+1===dialogData.parts.length)finalReview();else{dialogData.step++;reviewPage()}break;
 case 'voiceAgree':hear(true);break;
 case 'agree':confirmReview(false);break;
 case 'send':ask($('question').value);break;
 case 'prompt':ask(b.textContent);break;
 case 'mic':hear(false);break;
 case 'listen':say(messages.at(-1)?.text||$('messages').textContent);break;
 case 'clear':stop();messages=[];renderChat();break;
 }}
document.addEventListener('click',e=>{let b=e.target.closest('[data-do]');if(b)onClick(b)});
$('close').onclick=dismiss;$('chat').onclick=openChat;$('talk').onclick=()=>{openChat();hear(false)};
$('lang').onchange=()=>{messages=[];show(page)};
document.addEventListener('input',e=>{
 let el=e.target,id=el.id;
 if(extraInput(el))return;
 if(id==='boardSearch'){boardKey=el.value;drawBoard();return}
 if(id==='search'){search();return}
 if(id==='filter'){filter=el.value;limit=12;priceList();return}
 if(el.dataset.km!==undefined){[...selected.values()][+el.dataset.km].km=el.valueAsNumber;rank();return}
 if(id==='read'){$('next').disabled=!el.checked;return}
 if(id==='name'||id==='district'){farm[id]=el.value;update();return}
 if(!Object.hasOwn(values,id))return;
 values[id]=el.valueAsNumber;
 if(id==='qty')values.kg=num(values.qty*100);
 if(id==='kg')values.qty=num(values.kg/100);
 if(id==='price'){origin='';$('origin').textContent=t('ನಿಮ್ಮ ದರ','Your quote')}

 if(page===0)rank();else update()
});
document.addEventListener('change',e=>{
 let el=e.target;if(extraChange(el))return;switch(el.id){
 case 'item':selectCrop(el.value);break;
 case 'saleCrop':saleCrop=el.value;origin='';values.price=NaN;show(1);break;
 case 'cover':farm.cover=el.checked;update();break;
 case 'product':farm.product=el.value;update();break;
 case 'purpose':farm.purpose=+el.value;update();break;
 }});
document.addEventListener('keydown',e=>{
 if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-do=chartPoint]')){e.preventDefault();onClick(e.target);return}
 if(e.key==='Escape'&&view)dismiss();
 if(e.key==='Tab'&&view){let a=[...$('popup').querySelectorAll('button:enabled,input:enabled')];if(e.shiftKey&&document.activeElement===a[0]){e.preventDefault();a.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===a.at(-1)){e.preventDefault();a[0].focus()}}
 if(e.key==='Enter'&&!e.isComposing){
 if(e.target.id==='spokenNum')stageNumber(e.target.value);
 if(e.target.id==='question')ask(e.target.value);
 if(e.target.id==='search'){let q=e.target.value.trim();if(q)selectCrop(findItems(q)[0]||q.slice(0,80))}
 }});
setInterval(()=>{if(!document.hidden&&page===0){dayBoard();fetchPrices(crop,true)}},3600000);
function refreshDay(){if(lastDay!==day()){lastDay=day();dayBoard();catalog();if(page===0)fetchPrices(crop,true)}}
setInterval(refreshDay,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDay()});
const strokes=[
'M12 21v-8M12 17Q3 16 3 7Q12 7 12 17M12 13Q12 3 21 3Q21 13 12 13',
'M7 17a5 5 0 1 1 2-10a6 6 0 0 1 11 3a4 4 0 0 1-1 7H7M9 20l-1 2M15 20l-1 2',
'M3 14V6h9l2 6h6l1 4M4 6V3h8M15 17h-4M17 12V7h2M11 17a4 4 0 1 0-8 0a4 4 0 1 0 8 0M21 18a3 3 0 1 0-6 0a3 3 0 1 0 6 0',
'M2 12l10 5 10-5M2 16l10 5 10-5M2 8l10 5 10-5-10-5z',
'M4 11v10h16V11M3 10h18l-3-7H6zM9 21v-6h6v6',
'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
'M12 2l9 4v5q0 7-9 11Q3 18 3 11V6zM8 12l3 3 5-6',
'M3 20h18M5 16v-4m6 4V9m6 7V6M3 9l7-5 5 1 6-3'
];
function icon(d){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8" aria-hidden="true"><path d="'+d+'"/></svg>'}
const hubItems=()=>[
 [t('ಕೃಷಿ ಸಲಹೆ','Smart advisory'),t('ಬೆಳೆ ಚಿತ್ರ ಮತ್ತು ಟಿಪ್ಪಣಿ','Crop photo & field notes'),'scout'],
 [t('ಹವಾಮಾನ','Climate intelligence'),t('ಮೂರು ದಿನಗಳ ಮಳೆ','3-day rain outlook'),'climate'],
 [t('ಯಂತ್ರ ಹಂಚಿಕೆ','Shared mechanisation'),t('ಬಾಡಿಗೆ ಹಂಚಿಕೊಳ್ಳಿ','Split a machine hire'),'machine'],
 [t('ಮಣ್ಣಿನ ಆರೋಗ್ಯ','Soil intelligence'),t('ಮಣ್ಣಿನ pH ತಿಳಿಯಿರಿ','Understand soil pH'),'soil'],
 [t('ಮಾರುಕಟ್ಟೆ','Market access'),t('ದರ ಮತ್ತು ಸಾರಿಗೆ','Mandi prices & freight'),'tab0'],
 [t('ಕೌಶಲ್ಯ ಕಲಿಕೆ','Skill building'),t('ಧ್ವನಿ ಪಾಠಗಳು','Listen to field guides'),'skills'],
 [t('ಸಾಲದ ಸುರಕ್ಷತೆ','Finance protection'),t('ಅರ್ಜಿ ಚಿತ್ರ ಮತ್ತು ಒಪ್ಪಿಗೆ','Loan photos & consent'),'tab3'],
 [t('ಹಣಕಾಸು ಕಲಿಕೆ','Finance literacy'),t('ಕನಿಷ್ಠ ಮಾರಾಟ ದರ','Price needed for profit'),'target']
];
function home(){
 return '<button class="welcome" data-do="startVoice"><span class="circle">'+icon('M8 6a4 4 0 0 1 8 0v6a4 4 0 0 1-8 0zM4 11a8 8 0 0 0 16 0M12 19v3M9 22h6')+'</span><span class="grow"><b>'+t('ಮಾತನಾಡಲು ಒತ್ತಿ','Tap and speak')+'</b><small>'+t('“ಸಾಲದ ಅರ್ಜಿ ತೆರೆ” ಅಥವಾ “ಟೊಮೇಟೊ ಬೆಲೆ”','Try “open loan form” or “tomato price”')+'</small></span></button>'+
 '<div class="hub">'+hubItems().map(([n,sub,a],i)=>'<button data-do="'+a+'"><span class="icon">'+icon(strokes[i])+'</span><span><b>'+n+'</b><small>'+sub+'</small></span></button>').join('')+'</div>'+
 '<div style="margin:8px 0">'+button(t('ಕೃಷಿ ಲೆಕ್ಕಗಳು · ಚೀಲ, ಇಳುವರಿ, ಬೀಜ, ಕೂಲಿ','Farm calculations · bags, yield, seed, wages'),'farmToolsOpen')+'</div><div class="bar wrap"><a href="tel:18001801551">'+t('ಕಿಸಾನ್ ಸಹಾಯವಾಣಿ','Kisan Call Centre')+' · 1800 180 1551</a>'+button(t('▷ ಧ್ವನಿ ಸೂಚನೆ','▷ Voice guide'),'guide')+'</div><small id="hintVoice" role="status">'+t('ಧ್ವನಿ ಸೇವೆಗೆ ಬ್ರೌಸರ್ ಆಡಿಯೊ ಕಳುಹಿಸಬಹುದು. ಖಾಸಗಿ ವಿವರಗಳನ್ನು ಹೇಳಬೇಡಿ.','Your browser may send audio to its speech service. Avoid personal details.')+'</small>'
}
function navigateVoice(raw){
 if(calcTalk(raw))return true;
 let s=raw.trim().toLowerCase().replace(/[.?!।]+$/,'');
 let open=/^(open|show|go to|start|take me to|please open|check)\b|ತೆರೆ|ತೋರಿಸ/.test(s);
 if(!open&&!/^(calculator|farm calculator|unit converter|weight converter|ಲೆಕ್ಕಯಂತ್ರ|ಕ್ಯಾಲ್ಕುಲೇಟರ್|loan form|loan photo|loan application|weather|market prices|markets|home|machine hire|soil test guide|field notes|take a photo|ಸಾಲದ ಅರ್ಜಿ|ಮಾರುಕಟ್ಟೆ|ಹವಾಮಾನ|ಮನೆ|ಯಂತ್ರ ಹಂಚಿಕೆ|ಕೃಷಿ ಸಲಹೆ|ಸಾಲದ ಫೋಟೋ)$/.test(s))return false;
 let actions=[
 [/calculator|weight|convert|ಲೆಕ್ಕಯಂತ್ರ|ಕ್ಯಾಲ್ಕುಲೇಟರ್|ತೂಕ|ಪರಿವರ್ತನೆ/,'tab2'],[/loan|credit|application|finance protection|ಸಾಲ|ಅರ್ಜಿ/,'tab3'],[/weather|climate|forecast|ಮಳೆ|ಹವಾಮಾನ/,'climate'],[/market|mandi|price|ಮಾರುಕಟ್ಟೆ|ಮಂಡಿ|ಬೆಲೆ/,'tab0'],[/machine|tractor|equipment|ಯಂತ್ರ|ಟ್ರ್ಯಾಕ್ಟರ್/,'machine'],[/scout|advis|field|photo|ಕೃಷಿ|ಚಿತ್ರ|ಬೆಳೆ/,'scout'],[/soil|ಮಣ್ಣ|ಮಣ್ಣು/,'soil'],[/learn|guide|skill|ಕೌಶಲ್ಯ|ಕಲಿಕೆ/,'skills'],[/profit|break.?even|finance literacy|ಲಾಭ/,'target'],[/sale|ಮಾರಾಟ|ಲೆಕ್ಕ/,'tab1'],[/home|ಮನೆ/,'tab4']];
 let a=actions.find(([re])=>re.test(s))?.[1];if(!a)return false;
 if(a==='tab2')mode=0;
 dismiss();let c=detect(s);if(a==='tab0'&&c)selectCrop(c);else onClick({dataset:{do:a}});
 if(a==='tab3')say(t('ಸಾಲದ ಅರ್ಜಿ. ಮಾದರಿ ಚಿತ್ರ ಸೇರಿಸಿ ಅಥವಾ ಮೊತ್ತ ಹೇಳಿ.','Loan form. Add a sample photo or choose Speak amounts.'));
 else if(a==='tab0')say(t('ಮಾರುಕಟ್ಟೆ. ದರದ ದಿನಾಂಕ ಪರಿಶೀಲಿಸಿ.','Markets. Check the report date.'));
 else if(a==='machine'||a==='climate'||a==='scout'||a==='soil'||a==='skills')say($('title').textContent);
 else if(a==='target')say($('targetAnswer').textContent);
 return true
}
Object.assign(values,{goal:30000,drop:10});
function targetPanel(){
 return '<section id="targetPanel"><h3>'+t('ಎಷ್ಟು ಬೆಲೆಗೆ ಮಾರಬೇಕು?','What price would cover my goal?')+'</h3><small>'+t('ಮೇಲಿನ ತೂಕ ಮತ್ತು ವೆಚ್ಚ ಆಧರಿಸಿ.','Uses the quantity and expenses above.')+'</small><div class="grid">'+field('goal',t('ಬೇಕಾದ ಲಾಭ ₹','Target profit ₹'))+field('drop',t('ದರ ಇಳಿಕೆ %','Price drop %'),0,'any',100)+'</div><label class="check"><input id="financeCost" type="checkbox">'+t('ಮಾದರಿ ಸಾಲದ ಬಡ್ಡಿ ಮತ್ತು ಶುಲ್ಕ ಸೇರಿಸಿ','Include sample loan interest and fees')+'</label><small>'+t('ಈ ವೆಚ್ಚ ಈಗಾಗಲೇ ಸೇರಿದ್ದರೆ ಮತ್ತೆ ಸೇರಿಸಬೇಡಿ.','Skip this if borrowing costs are already in expenses.')+'</small><div id="targetAnswer" class="box"></div>'+button(t('▷ ಲೆಕ್ಕ ಕೇಳಿ','▷ Hear estimate'),'speakTarget')+'<small id="hintVoice" role="status"></small></section>'
}
function updateTarget(){
 let el=$('targetAnswer');if(!el)return;let {qty:q,cost:c,freight:f,price:p,goal:g,drop:d}=values,fee=$('financeCost').checked?terms()?.total:0;
 if(!saleOk()||!check(['goal','drop'])||d>100||!Number.isFinite(fee)){el.innerHTML=invalid();return}
 let cost=c+f+fee,safe=Math.ceil((cost+g)/q*100)/100,after=p*(100-d)/100;
 el.textContent=t('ವೆಚ್ಚ ಸರಿದೂಗಲು ','Break-even ')+rs(Math.ceil(cost/q*100)/100)+t(' ಪ್ರತಿ ಕ್ವಿಂಟಲ್',' per quintal')+'\n'+t('ಗುರಿ ತಲುಪಲು ','Target price ')+rs(safe)+t(' ಪ್ರತಿ ಕ್ವಿಂಟಲ್',' per quintal')+'\n'+t('ಸಾಲದ ವೆಚ್ಚ ','Borrowing cost ')+rs(fee)+'\n'+t('ಈ ದರದಲ್ಲಿ ಲಾಭ ','Profit at current quote ')+rs(q*p-cost)+'\n'+d+t('% ದರ ಕಡಿಮೆಯಾದರೆ ಲಾಭ ಅಥವಾ ನಷ್ಟ ','% price drop gives profit or loss of ')+rs(q*after-cost)
}
let stream=null,docs=[],fieldImage='',records=[],climateText='',photoIndex=0;
function documentPanel(){
 return '<section><h3>'+t('ಸಾಲದ ಅರ್ಜಿ ಚಿತ್ರ','Loan form photos')+'</h3><small>'+t('ಮಾದರಿ ದಾಖಲೆ ಮಾತ್ರ. ಖಾತೆ ಸಂಖ್ಯೆ ಮತ್ತು ಗುರುತಿನ ಸಂಖ್ಯೆ ಮುಚ್ಚಿ. ಫೈಲ್‌ಗಳು ಈ ಪುಟದಲ್ಲಿ ಮಾತ್ರ ಇರುತ್ತವೆ.','Use a sample with account and ID numbers covered. Files stay in this session and clear on reload.')+'</small>'+fileControls('loan')+'<div id="docCards"></div><small id="docState" role="status"></small>'+button(t('◉ ಮೊತ್ತಗಳನ್ನು ಹೇಳಿ','◉ Speak amounts'),'dictate','gold')+'<small>'+t('ಚಿತ್ರ ನೋಡಿ ಮೊತ್ತ ನಮೂದಿಸಿ. ಚಿತ್ರದಿಂದ ಸ್ವಯಂ ಓದುವುದಿಲ್ಲ.','Read the document and enter the figures yourself. No automatic extraction.')+'</small></section>'
}
function fileControls(kind){
 let accept='image/*'+(kind==='loan'?',application/pdf':'');
 return '<div class="row wrap">'+button(t('ಚಿತ್ರ ತೆಗೆಯಿರಿ','Take photo'),'capture','','data-kind="'+kind+'"')+button(kind==='loan'?t('ಚಿತ್ರ / PDF ಸೇರಿಸಿ','Add photo / PDF'):t('ಚಿತ್ರ ಸೇರಿಸಿ','Add picture'),'upload','light','data-kind="'+kind+'"')+'</div><input hidden type="file" id="'+kind+'Files" accept="'+accept+'" '+(kind==='loan'?'multiple':'')+'><input hidden type="file" accept="image/*" capture="environment" id="'+kind+'Cam">'
}
function drawDocs(){
 if(!$('docCards'))return;
 $('docCards').innerHTML=docs.map((d,i)=>'<div class="doc">'+(d.pdf?'<a target="_blank" rel="noopener" href="'+d.url+'">PDF '+(i+1)+' ↗</a>':'<button class="light" data-do="enlarge" data-i="'+i+'"><img alt="Page '+(i+1)+'" src="'+d.url+'">'+t('ಪುಟ ','Page ')+(i+1)+' ⤢</button>')+button(t('ತೆಗೆದುಹಾಕಿ','Remove'),'deleteDoc','light','data-i="'+i+'"')+'</div>').join('')
}
function endCamera(){if(stream){stream.getTracks().forEach(x=>x.stop());stream=null}}
function capture(kind){
 if(kind==='field'||/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||!navigator.mediaDevices?.getUserMedia){$(kind+'Cam').click();return}
 popup('camera',t('ಚಿತ್ರ ತೆಗೆಯಿರಿ','Take a photo'),'<video autoplay muted playsinline id="live"></video><p id="camNote"></p>',button(t('ಚಿತ್ರ ತೆಗೆ','Capture'),'shutter','','id="shutter" disabled')+' '+button(t('ಫೈಲ್ ಆಯ್ಕೆ','Choose file'),'cameraFile'));
 let el=$('live');navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920}},audio:false}).then(x=>{
 if(el!==$('live'))return x.getTracks().forEach(t=>t.stop());stream=x;el.srcObject=x;el.onloadeddata=()=>{if($('shutter'))$('shutter').disabled=false}
 }).catch(()=>{if(el===$('live'))$('camNote').textContent=t('ಕ್ಯಾಮೆರಾ ಲಭ್ಯವಿಲ್ಲ. ಫೈಲ್ ಆಯ್ಕೆ ಮಾಡಿ.','Camera unavailable. Choose a saved picture instead.')})
}
function raster(img,edge){
 let w=img.videoWidth||img.naturalWidth,h=img.videoHeight||img.naturalHeight;if(!w||!h||w*h>80000000)throw Error();let scale=Math.min(1,edge/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*scale);c.height=Math.round(h*scale);let ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/jpeg',edge>1000?.9:.74)
}
async function readFiles(el,kind){
 let files=[...el.files],msg=$(kind==='loan'?'docState':'fieldStatus');el.value='';msg.textContent=t('ಓದಲಾಗುತ್ತಿದೆ…','Reading files…');let errors=0;
 for(let file of files){
 try{
 if(file.size>12*1024**2||!file.size||kind==='loan'&&docs.length>=8)throw Error();
 if(kind==='loan'&&file.type==='application/pdf'&&(await file.slice(0,5).text())==='%PDF-'){docs.push({url:URL.createObjectURL(file),pdf:true});continue}
 if(!file.type.startsWith('image/')||file.type.includes('svg'))throw Error();
 let img=new Image(),url=URL.createObjectURL(file);try{img.src=url;await img.decode();let data=raster(img,kind==='loan'?2100:700);
 if(kind==='loan'){if(docs.length>=8)throw Error();docs.push({url:data})}else if(msg===$('fieldStatus')){fieldImage=data;$('leaf').src=data;$('leaf').hidden=false}}finally{URL.revokeObjectURL(url)}
 }catch{errors++}
 }
 drawDocs();msg.textContent=errors?t('ಕೆಲವು ಫೈಲ್ ಓದಲು ಆಗಲಿಲ್ಲ. ಪ್ರತಿ ಫೈಲ್ 12 MB ಒಳಗೆ, ಗರಿಷ್ಠ 8.','Some files could not be added. Use supported files up to 12 MB each, max 8.'):t('ಸೇರಿಸಲಾಗಿದೆ','Added')
}
function zoomDoc(i){
 photoIndex=i;popup('paper',t('ಅರ್ಜಿ ಪುಟ ','Form page ')+(i+1),'<div id="paper"><img src="'+docs[i].url+'" alt="Loan document"></div>',button(t('ದೊಡ್ಡದು / ಚಿಕ್ಕದು','Zoom in / out'),'zoom')+' '+button(t('ತಿರುಗಿಸಿ','Flip 180°'),'flip')+' '+button(t('ಮೊತ್ತ ಹೇಳಿ','Speak amounts'),'dictate','gold'))
}
const keys=['principal','annual','months','processing','docs','tax','insurance','late'];
function namesLoan(){return kn()?['ಸಾಲದ ಮೊತ್ತ ರೂಪಾಯಿಯಲ್ಲಿ','ವಾರ್ಷಿಕ ಬಡ್ಡಿ ಶೇಕಡಾ','ಅವಧಿ ತಿಂಗಳಲ್ಲಿ','ಪ್ರಕ್ರಿಯೆ ಶುಲ್ಕ','ದಾಖಲೆ ಶುಲ್ಕ','ತೆರಿಗೆ','ವಿಮಾ ಕಂತು','ತಡ ಶುಲ್ಕ']:['Loan amount in rupees','Annual interest percent','Number of months','Processing fee','Documentation fee','Tax','Insurance premium','One-time late fee']}
let proposed,stepNum=0;
function dictate(i=0){
 stepNum=i;proposed=null;let names=namesLoan(),key=keys[i],name=names[i],images=docs.map((x,n)=>x.pdf?'':'<option value="'+n+'" '+(n===photoIndex?'selected':'')+'>'+t('ಪುಟ ','Page ')+(n+1)+'</option>').join('');
 let v=docs[photoIndex];if(!v||v.pdf)v=docs.find(x=>!x.pdf);
 popup('dictate',t('ಮೊತ್ತ ಹೇಳಿ','Speak amounts')+' · '+(i+1)+'/8','<select id="whichAmt" aria-label="Field">'+names.map((n,j)=>'<option value="'+j+'" '+(j===i?'selected':'')+'>'+n+'</option>').join('')+'</select>'+(images?'<details open><summary>'+t('ಅರ್ಜಿ ಚಿತ್ರ','Reference image')+'</summary><select id="refPhoto" aria-label="Page">'+images+'</select><img class="docPhoto" id="reference" alt="Form" src="'+v.url+'"></details>':'')+'<small>'+t('ಸಂಖ್ಯೆ ಮಾತ್ರ ಹೇಳಿ. ಧ್ವನಿ ಸೇವೆ ಆಡಿಯೊ ಸಂಸ್ಕರಿಸಬಹುದು.','Say one number. Browser speech services may process audio.')+'</small><div class="row"><input class="grow" id="spokenNum" type="text" inputmode="decimal" placeholder="'+esc(name)+'">'+button(t('◉ ಹೇಳಿ','◉ Speak'),'listenNum','gold')+'</div><small id="speech" role="status"></small><b id="proposed"></b>', '<div class="row wrap">'+button(t('ಮುಂದಿನದು','Skip'),'skipAmt')+button(t('ಇದನ್ನು ಬಳಸಿ','Use amount'),'acceptAmt','grow','id="useAmt" disabled')+button(t('ಮುಗಿಸಿ','Done'),'cancel')+'</div>');
 say(name)
}
function stageNumber(text,silent=false){
 if(view!=='dictate')return;stop();proposed=null;$('useAmt').disabled=true;$('spokenNum').value=text;
 let v=text.toLowerCase().replace(/[೦-೯]/g,c=>c.charCodeAt(0)-0xce6).replaceAll(',','').replace(/₹|%|rupees?|percent|months?|ರೂಪಾಯಿ|ತಿಂಗಳು|ಶೇಕಡಾ|[。]/g,'').trim();
 let n=Number(v),k=keys[stepNum];
 if(!/^\d+(\.\d{1,2})?$/.test(v)||n>1e9||k==='months'&&(!Number.isInteger(n)||n<1||n>360)||k==='principal'&&n<1||k==='annual'&&n>100){$('proposed').textContent=t('ಸರಿಯಾದ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ','Enter a valid number in digits.');return}
 proposed=n;let desc=namesLoan()[stepNum]+' · '+fmt(n);$('proposed').textContent=desc;$('useAmt').disabled=false;if(!silent)say(desc)
}
function toolsFooter(a='speakResult'){return '<small id="speech" role="status"></small>'+button(t('▷ ಕೇಳಿ','▷ Listen'),a,'gold')+' '+button(t('ಮುಗಿಸಿ','Done'),'cancel')}
function smallNumber(id,n,v){return '<label>'+n+'<input type="number" inputmode="decimal" step="any" min="0" id="'+id+'" value="'+v+'"></label>'}
function machines(){
 popup('machine',hubItems()[2][0],'<p>'+t('ಎಕರೆ ಪ್ರಕಾರ ಯಂತ್ರದ ಬಾಡಿಗೆ ಮತ್ತು ಸಾಗಣೆ ವೆಚ್ಚ ಹಂಚಿಕೊಳ್ಳಿ.','Divide machine hire and delivery costs by acres worked.')+'</p><div class="grid">'+smallNumber('mine',t('ನನ್ನ ಎಕರೆ','My acres'),2)+smallNumber('other',t('ಇತರರ ಎಕರೆ','Other acres'),4)+smallNumber('rateHire',t('ಗಂಟೆಗೆ ₹','Hire ₹ / hour'),1200)+smallNumber('hours',t('ಒಟ್ಟು ಗಂಟೆಗಳು','Total hours'),6)+smallNumber('delivery',t('ಸಾಗಣೆ ₹','Delivery ₹'),900)+'</div><div class="box" id="result"></div><small>'+t('ಲೆಕ್ಕ ಮಾತ್ರ. ಯಂತ್ರ ಕಾಯ್ದಿರಿಸುವುದಿಲ್ಲ.','Estimate only. No machine booking.')+'</small>',toolsFooter());splitBill()
}
function splitBill(){
 let a=['mine','other','rateHire','hours','delivery'].map(k=>$(k).valueAsNumber),[m,o,r,h,d]=a;
 if(!a.every(x=>x>=0&&x<1e7)||!m||!h){$('result').innerHTML=invalid();return}
 let bill=r*h+d,share=Math.round(bill*m/(m+o)*100)/100;
 $('result').textContent=t('ಒಟ್ಟು ','Total ')+rs(bill)+' · '+rs(bill/(m+o))+t(' ಪ್ರತಿ ಎಕರೆ',' per acre')+'\n'+t('ನನ್ನ ಪಾಲು ','My share ')+rs(share)+'\n'+t('ಉಳಿದವರ ಪಾಲು ','Other farmers ')+rs(bill-share)+'\n'+t('ಒಂದೇ ಸಾಗಣೆ ಶುಲ್ಕವನ್ನು ಹಂಚಿಕೊಂಡರೆ ನನ್ನ ಉಳಿತಾಯ ','Delivery saved versus paying the full delivery fee alone ')+rs(d*o/(m+o))
}
function soil(){
 popup('soil',hubItems()[3][0],'<p>'+t('ಮಣ್ಣು ಪರೀಕ್ಷೆಯ ವರದಿಯಲ್ಲಿರುವ pH ನಮೂದಿಸಿ.','Enter pH from your soil test report.')+'</p>'+smallNumber('ph','pH','')+'<div class="box" id="result"></div><small>'+t('ಗೊಬ್ಬರ ಅಥವಾ ಸುಣ್ಣದ ಪ್ರಮಾಣವನ್ನು pH ಮಾತ್ರ ನೋಡಿ ನಿಗದಿಪಡಿಸಬೇಡಿ.','Ask the lab for crop-specific guidance before adding lime or other amendments.')+'</small>',toolsFooter());readSoil()
}
function readSoil(){
 let p=$('ph').valueAsNumber;
 $('result').textContent=Number.isNaN(p)?t(topics[0][1],topics[0][2]):p>14||p<0?t('0 ರಿಂದ 14 ನಮೂದಿಸಿ.','Enter pH from 0 to 14.'):'pH '+p+' · '+(p<7?t('ಆಮ್ಲೀಯ','Acidic'):p===7?t('ತಟಸ್ಥ','Neutral'):t('ಕ್ಷಾರೀಯ','Alkaline'))+'. '+t('ಸೂಕ್ತ pH ಬೆಳೆ ಪ್ರಕಾರ ಬದಲಾಗುತ್ತದೆ. ಪ್ರಯೋಗಾಲಯದಿಂದ ಪೋಷಕಾಂಶ ಮತ್ತು ಲವಣಾಂಶದ ವಿವರ ಪಡೆಯಿರಿ.','Suitable pH depends on the crop. Compare with your lab’s target range and check nutrient and salinity results.')
}
function lessons(){
 let labels=kn()?['ಮಣ್ಣಿನ ಮಾದರಿ','ನೀರಾವರಿ','ಕೀಟಗಳ ಪರಿಶೀಲನೆ','ಪೋಷಕಾಂಶ','ಬಿತ್ತನೆ','ಸಂಗ್ರಹಣೆ','ಸಾಲ ಮತ್ತು ಮೋಸ ತಡೆ']:['Soil sampling','Irrigation','Scouting for pests','Nutrients','Sowing','Storage','Loan safety'];
 popup('skills',hubItems()[5][0],'<label>'+t('ಪಾಠ ಆಯ್ಕೆ ಮಾಡಿ','Select a short lesson')+'<select id="lesson">'+labels.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')+'</select></label><div class="box" id="result"></div><a href="tel:18001801551">'+t('ಕಿಸಾನ್ ಸಹಾಯವಾಣಿ','Kisan Call Centre')+' · 1800 180 1551</a>',toolsFooter());lesson()
}
function lesson(){let x=topics[+$('lesson').value];$('result').textContent=t(x[1],x[2])}
function climate(){
 popup('climate',hubItems()[1][0],'<label>'+t('ಸಮೀಪದ ನಗರ','Nearest town')+'<select id="town">'+Object.keys(locations).sort().map(x=>'<option value="'+x+'" '+(x==='davanagere'?'selected':'')+'>'+x[0].toUpperCase()+x.slice(1)+'</option>').join('')+'</select></label><div class="row wrap">'+button(t('ಮುನ್ಸೂಚನೆ','Get forecast'),'weather','')+button(t('GPS ಬಳಸಿ','Use GPS'),'weatherGPS')+'</div><small>'+t('GPS ಆಯ್ಕೆ ಮಾಡಿದರೆ ಅಂದಾಜು ಸ್ಥಳವನ್ನು Open-Meteo ಗೆ ಕಳುಹಿಸುತ್ತದೆ.','GPS sends approximate coordinates to Open-Meteo only when selected.')+'</small><div class="box" id="result">'+esc(climateText||t('ಸ್ಥಳ ಆಯ್ಕೆ ಮಾಡಿ.','Select a location to check the forecast.'))+'</div><a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo · CC BY 4.0</a>',toolsFooter())
}
let forecastId=0;
async function forecast(gps){
 let id=++forecastId,el=$('result'),town=$('town').value,point=locations[town];el.textContent=t('ಹುಡುಕಲಾಗುತ್ತಿದೆ…','Checking forecast…');
 try{
 if(gps){let q=await new Promise((ok,no)=>navigator.geolocation.getCurrentPosition(ok,no,{timeout:9000}));point=[q.coords.latitude,q.coords.longitude];town='GPS'}
 if(el!==$('result')||id!==forecastId)return;
 let url='https://api.open-meteo.com/v1/forecast?latitude='+point[0].toFixed(2)+'&longitude='+point[1].toFixed(2)+'&daily=precipitation_probability_max,precipitation_sum,temperature_2m_max&timezone=Asia%2FKolkata&forecast_days=3';
 let response=await fetch(url,{signal:AbortSignal.timeout(14000)});if(!response.ok)throw Error();
 let {daily:a}=await response.json();if(a.time[0]!==day()||a.time.length!==3)throw Error();
 let rows=a.time.map((d,i)=>{let [p,r,h]=[a.precipitation_probability_max[i],a.precipitation_sum[i],a.temperature_2m_max[i]];if(![p,r,h].every(Number.isFinite))throw Error();return date(d)+' · '+t('ಮಳೆ ಸಾಧ್ಯತೆ ','Rain chance ')+p+'% · '+r+' mm · '+t('ಗರಿಷ್ಠ ','High ')+h+'°C'});
 if(id!==forecastId||el!==$('result'))return;
 climateText=town+' · IST\n'+rows.join('\n\n')+'\n\n'+t('ನೀರು ಬಿಡುವ ಮೊದಲು ಬೇರುಗಳ ಬಳಿ ತೇವಾಂಶ ನೋಡಿ. ಸ್ಥಳೀಯ ಎಚ್ಚರಿಕೆ ಪರಿಶೀಲಿಸಿ.','Check root-zone moisture before irrigating and review local alerts.');el.textContent=climateText;say(climateText)
 }catch{if(el===$('result')&&id===forecastId)el.textContent=t('ಮುನ್ಸೂಚನೆ ಸಿಗಲಿಲ್ಲ. ನಗರ ಆಯ್ಕೆ ಮಾಡಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.','No forecast available. Choose a town and try again with a connection.')}
}
const fieldKey='raitha-observations-v1';
let persistent=true;
try{let v=JSON.parse(localStorage.getItem(fieldKey)||'[]');if(Array.isArray(v))records=v.filter(r=>typeof r?.note==='string'&&typeof r?.crop==='string'&&/^\d{4}-\d\d-\d\d$/.test(r?.when)).slice(0,10)}catch{persistent=false}
function scout(){
 fieldImage='';popup('scout',hubItems()[0][0],'<small>'+t('ಬೆಳೆ ಪರಿಶೀಲನೆ ಮಾತ್ರ. ಚಿತ್ರದಿಂದ ರೋಗ ಪತ್ತೆ ಮಾಡುವುದಿಲ್ಲ.','Guided field check. Photos are for your notes, with no image diagnosis.')+'</small><label>'+t('ಬೆಳೆ','Crop')+'<select id="leafCrop">'+options(list(),crop)+'</select></label>'+fileControls('field')+'<img id="leaf" alt="Crop" class="docPhoto" hidden><div class="grid">'+smallNumber('examined',t('ನೋಡಿದ ಗಿಡಗಳು','Plants checked'),20)+smallNumber('affected',t('ಲಕ್ಷಣ ಇರುವ ಗಿಡಗಳು','With symptoms'),2)+'</div><label>'+t('ಟಿಪ್ಪಣಿ','Observation')+'<textarea id="fieldNote" maxlength="320" rows="2"></textarea></label>'+button(t('◉ ಟಿಪ್ಪಣಿ ಹೇಳಿ','◉ Dictate note'),'fieldVoice','light')+'<div id="result" class="box"></div><small>'+t('ಉಳಿಸಿದರೆ ಈ ಸಾಧನದಲ್ಲಿ ಕೊನೆಯ 10 ಟಿಪ್ಪಣಿ ಮತ್ತು ಚಿತ್ರ ಉಳಿಯುತ್ತವೆ. ಸಿಂಕ್ ಆಗುವುದಿಲ್ಲ.','Saving keeps up to 10 observations and photos in this browser when storage is allowed. No cloud sync.')+'</small>'+button(t('ಉಳಿಸಿ','Save observation'),'saveField','')+'<small id="fieldStatus" role="status"></small><div id="logbook"></div>',toolsFooter());fieldResult();logbook()
}
function fieldResult(){
 let a=$('examined').valueAsNumber,b=$('affected').valueAsNumber;if(![a,b].every(Number.isInteger)||a<1||b<0||b>a){$('result').innerHTML=invalid();return ''}
 let s=b+' / '+a+' · '+fmt(b*100/a)+t('% ಪರಿಶೀಲಿಸಿದ ಗಿಡಗಳಲ್ಲಿ ಲಕ್ಷಣ.','% of checked plants have symptoms.')+'\n'+(b?t('ಎಲೆ ಎರಡೂ ಬದಿ ನೋಡಿ. ಹಾನಿಯಾದ ಭಾಗದ ಚಿತ್ರವನ್ನು ಕೃಷಿ ವಿಜ್ಞಾನ ಕೇಂದ್ರಕ್ಕೆ ತೋರಿಸಿ.','Check both sides of leaves. Show close-ups and crop age to a local extension worker before treating.'):t('ಇತರ ಭಾಗಗಳನ್ನೂ ಪರೀಕ್ಷಿಸಿ.','Check other parts of the plot too.'));$('result').textContent=s;return s.split('\n')[0]
}
function logbook(){
 $('logbook').innerHTML=records.map((r,i)=>'<article><b>'+esc(title(r.crop))+' · '+esc(r.when)+'</b><p>'+esc(r.note)+'</p>'+(typeof r.photo==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(r.photo)?'<img alt="Crop photo" style="width:100px;display:block" src="'+r.photo+'">':'')+button(t('ಅಳಿಸಿ','Delete'),'forget','light','data-i="'+i+'"')+'</article>').join('');
 if(!persistent)$('fieldStatus').textContent=t('ಈ ಪ್ರತಿಯಲ್ಲಿ ಪುಟ ತೆರೆದಿರುವವರೆಗೆ ಮಾತ್ರ.','Storage unavailable. This session only.')
}
function saveRecords(next){
 try{localStorage.setItem(fieldKey,JSON.stringify(next));persistent=true}catch{if(persistent){$('fieldStatus').textContent=t('ಉಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.','Could not write to this browser. Try freeing space.');return false}}
 records=next;logbook();return true
}
function saveObservation(){
 let s=fieldResult();if(!s)return;let a={crop:$('leafCrop').value,when:day(),note:s+' '+$('fieldNote').value.trim(),photo:fieldImage};
 if(saveRecords([a,...records].slice(0,10))){$('leaf').hidden=true;fieldImage='';$('fieldNote').value='';if(persistent)$('fieldStatus').textContent=t('ಸಾಧನದಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ.','Saved locally.')}
}
function extraInput(el){
 if(el.id==='mandiRate'){mandiRate=el.validity.valid&&el.value!==''?el.valueAsNumber:NaN;mandiOrigin='';mandiCrop='';$('rateOrigin').textContent=t('ಕೈಯಿಂದ ನಮೂದಿಸಿದ ದರ','Manually entered rate');refreshPreview();return true}
 if(el.id==='calInput'){sourceNumber=el.valueAsNumber;refreshCalc();return true}
 if(el.dataset.farm!==undefined){farmInputs[tool][+el.dataset.farm]=el.valueAsNumber;refreshCalc();return true}
 if(el.id==='promised'){promised=el.validity.valid&&el.value!==''?el.valueAsNumber:null;drawCash();return true}
 if(el.id==='spokenNum'){stageNumber(el.value,true);return true}
 if(['mine','other','rateHire','hours','delivery'].includes(el.id)){splitBill();return true}
 if(el.id==='ph'){readSoil();return true}
 if(['examined','affected'].includes(el.id)){fieldResult();return true}
 if(el.id==='financeCost'){updateTarget();return true}
 return false
}
function extraChange(el){
 if(el.id==='chartQuote'){let r=latestRows(crop)[+el.value];if(r){marketChoice=marketKey(r);chartPoint=null;renderMarket();loadMarketHistory()}return true}
 if(el.id==='calGroup'){category=+el.value;[fromUnit,toUnit]=category===0||category===2?[1,0]:[0,1];modeChange(1);return true}
 if(el.id==='calFrom'||el.id==='calTo'){
 if(el.id==='calFrom'){if(+el.value===toUnit)toUnit=fromUnit;fromUnit=+el.value}
 else{if(+el.value===fromUnit)fromUnit=toUnit;toUnit=+el.value}
 $('calFrom').value=fromUnit;$('calTo').value=toUnit;refreshCalc();return true}
 if(el.id==='calTool'){tool=+el.value;modeChange(2);return true}
 switch(el.id){
 case 'town':forecastId++;$('result').textContent=t('ಮುನ್ಸೂಚನೆ ಆಯ್ಕೆ ಮಾಡಿ','Choose Get forecast.');break;
 case 'lesson':stop();lesson();break;
 case 'whichAmt':dictate(+el.value);break;
 case 'refPhoto':photoIndex=+el.value;$('reference').src=docs[photoIndex].url;break;
 case 'loanFiles':case 'loanCam':case 'fieldCam':case 'fieldFiles':if(el.files.length)readFiles(el,el.id.startsWith('field')?'field':'loan');break;
 default:return false
 }return true
}
function extraAction(action,b,i){
 if(calcAction(action,b,i))return true;
 if(action==='watchCrop'){chooseMarket(b.dataset.name);return true}
 if(action==='period'){marketPeriod=b.dataset.period;chartPoint=null;renderMarket();loadMarketHistory();return true}
 if(action==='chartPoint'){chartPoint=b.dataset.date;marketDetail();return true}
 if(action==='marketEarnings'){marketToCalc();return true}
 if(action==='farmToolsOpen'){mode=2;show(2);return true}
 switch(action){
 case 'cashVoice':{
 let x=terms();if(x){say(t('ಲೆಕ್ಕದ ಪ್ರಕಾರ ಕೈಗೆ ಸಿಗುವ ಮೊತ್ತ ','Calculated cash received ')+rs(x.net)+'. '+(promised===null?t('ಹೋಲಿಸಲು ದಾಖಲೆಯ ಮೊತ್ತ ನಮೂದಿಸಿ.','Enter the amount shown on the document to compare.'):cashMessage()))}break}
 case 'startVoice':openChat();hear(false);break;
 case 'guide':say(t('ಧ್ವನಿ ಬಟನ್ ಒತ್ತಿ. ಸಾಲದ ಅರ್ಜಿ ತೆರೆ, ಹವಾಮಾನ ತೆರೆ, ಅಥವಾ ಟೊಮೇಟೊ ಬೆಲೆ ಎನ್ನಿ.','Tap Speak. Say open loan form, open weather, or tomato price. To review a loan, enter the amounts and listen to each section.'));break;
 case 'climate':climate();break;
 case 'weather':case 'weatherGPS':forecast(action==='weatherGPS');break;
 case 'machine':machines();break;
 case 'target':show(1);$('targetPanel').scrollIntoView({block:'center'});break;
 case 'speakTarget':say($('targetAnswer').textContent);break;
 case 'speakResult':say($('result').textContent);break;
 case 'soil':soil();break;
 case 'skills':lessons();break;
 case 'scout':scout();break;
 case 'saveField':saveObservation();break;
 case 'forget':saveRecords(records.filter((r,n)=>n!==i));break;
 case 'fieldVoice':hear(false,s=>{$('fieldNote').value=s.slice(0,320)});break;
 case 'capture':capture(b.dataset.kind);break;
 case 'upload':$(b.dataset.kind+'Files').click();break;
 case 'cameraFile':dismiss();$('loanFiles').click();break;
 case 'shutter':if(docs.length<8)docs.push({url:raster($('live'),2100)});else $('docState').textContent=t('ಗರಿಷ್ಠ 8','Maximum 8 files');dismiss();drawDocs();break;
 case 'enlarge':zoomDoc(i);break;
 case 'zoom':$('paper').classList.toggle('large');break;
 case 'flip':$('paper').classList.toggle('rot');break;
 case 'deleteDoc':{let d=docs.splice(i,1)[0];if(d.pdf)URL.revokeObjectURL(d.url);drawDocs();$('docState').textContent='';break}
 case 'dictate':dictate();break;
 case 'listenNum':hear(false,s=>stageNumber(s));break;
 case 'skipAmt':if(stepNum<7)dictate(stepNum+1);else dismiss();break;
 case 'acceptAmt':{
 if(proposed===null)break;let key=keys[stepNum];values[key]=proposed;$(key).value=proposed;if(key==='insurance'){farm.cover=proposed>0;$('cover').checked=farm.cover}
 update();if(stepNum<7)dictate(stepNum+1);else{dismiss();$('sum').scrollIntoView({block:'center'})}break}
 default:return false
 }return true
}
let promised=null;
function cashMessage(){
 let x=terms();
 if(!x||promised===null)return '';
 let gap=Math.round((promised-x.net)*100)/100;
 return !gap?t('ಹೇಳಿದ ಮೊತ್ತ ಮತ್ತು ಲೆಕ್ಕ ಒಂದೇ ಆಗಿವೆ.','The stated amount matches the calculation.'):t('ವ್ಯತ್ಯಾಸ ','Difference ')+rs(Math.abs(gap))+(gap<0?t('. ಹೇಳಿದ ಮೊತ್ತ ಲೆಕ್ಕಕ್ಕಿಂತ ಕಡಿಮೆ. ','. Stated cash is lower than calculated. '):t('. ಹೇಳಿದ ಮೊತ್ತ ಲೆಕ್ಕಕ್ಕಿಂತ ಹೆಚ್ಚು. ','. Stated cash is higher than calculated. '))+t('ಒಪ್ಪುವ ಮೊದಲು ಪ್ರತಿಯೊಂದು ಶುಲ್ಕದ ಲಿಖಿತ ವಿವರ ಕೇಳಿ.','Ask for an itemised explanation before agreeing.')
}
function drawCash(){
 if(!$('cashInfo'))return;
 let warning=cashMessage(),el=$('cashInfo');el.textContent=warning;el.hidden=!warning;el.className='box'+(terms()&&Math.abs(promised-terms().net)>=.005?' warn':'');
}
function cashPanel(){
 return '<div class="soft" style="margin:12px 0"><label>'+t('ದಾಖಲೆಯ ಪ್ರಕಾರ ಕೈಗೆ ಸಿಗುವ ಮೊತ್ತ ₹ (ಐಚ್ಛಿಕ)','Cash promised on the document ₹ (optional)')+'<input type="number" min="0" step="0.01" inputmode="decimal" id="promised" value="'+(promised??'')+'" placeholder="'+t('ಕಡಿತದ ನಂತರ','After deductions')+'"></label><small>'+t('ಮೇಲಿನ ಕಡಿತಗಳನ್ನು ದಾಖಲೆಯೊಂದಿಗೆ ಹೋಲಿಸಿ.','Check the amount after fees against the paper offer.')+'</small><div id="cashInfo" role="status" hidden></div>'+button(t('▷ ಹೋಲಿಕೆ ಕೇಳಿ','▷ Hear comparison'),'cashVoice')+'<small id="cashVoiceStatus"></small></div>'
}

show(4);catalog();dayBoard();

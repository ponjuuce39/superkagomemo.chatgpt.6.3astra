import {open,save,validate,id,units,day,invalid,per,yen,csv} from './data.js'
import {classify,ranker} from './search.js'
import {art,icon,tile} from './art.js'

const $=s=>document.querySelector(s),main=$('main'),dlg=$('dialog')
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const btn=(action,title,cls='',label='')=>`<button type="button" data-do="${action}" class="${cls}" ${label?'aria-label="'+label+'"':''}>${title}</button>`
const opts=(arr,v)=>arr.map(([k,t])=>`<option value="${esc(k)}" ${String(k)===String(v)?'selected':''}>${esc(t)}</option>`).join('')
const select=(key,arr,v)=>`<select name="${key}">${opts(arr.map(x=>Array.isArray(x)?x:[x,x]),v)}</select>`
const field=(label,input)=>`<label>${label}${input}</label>`
const input=(label,k,v='',attr='')=>field(label,`<input name="${k}" maxlength="500" value="${esc(v)}" ${attr}>`)
const check=(label,k,v)=>`<label class="row check"><input type="checkbox" name="${k}" ${v?'checked':''}>${label}</label>`
const date=t=>day(t).slice(2).replaceAll('-','/')+' '+new Date(t).toTimeString().slice(0,5)
const money=v=>'¥'+v.toLocaleString('ja-JP',{maximumFractionDigits:3})
const shop=s=>`<i style="background:${s.color}"></i>${esc([s.icon,s.name,s.branch].filter(Boolean).join(' '))}`
const info=p=>esc([p.brand,D.cats[p.cat],p.qty+p.unit].filter(Boolean).join(' ・ '))
const logo='<span class="logo"><img src="./192.png" alt="">カゴメモ</span>'
let D,byProduct,shops,selected,products,tab='home',pid='',q='',cat='',sort=0,mode=0,
 limit=50,position=0,unit=false,extra=new Set(),priceSort=0,expanded=new Set(),busy=false,timer
function toast(t){
 $('#toast').textContent=t
 clearTimeout(timer)
 timer=setTimeout(()=>$('#toast').textContent='',2600)
}
function index(){
 products=new Map(D.products.map(p=>[p.id,p]))
 shops=new Map(D.shops.map(s=>[s.id,s]))
 selected=D.shops.filter(s=>s.on)
 byProduct=new Map()
 for(const h of D.history){
  if(!byProduct.has(h.pid))byProduct.set(h.pid,new Map())
  const m=byProduct.get(h.pid)
  if(!m.has(h.shop))m.set(h.shop,[])
  m.get(h.shop).push(h)
 }
 for(const m of byProduct.values())for(const a of m.values())a.reverse().sort((a,b)=>b.time-a.time)
 document.documentElement.classList.toggle('dark',D.dark)
}
async function commit(change,full=false){
 if(busy)throw Error('保存中です')
 busy=true
 try{
  const next=full?change:{...D,...change}
  validate(next)
  await save(D,next)
  D=next
  index()
 }finally{busy=false}
}
const logs=(p,s)=>byProduct.get(p.id)?.get(s.id)||[]
function compare(ps,isUnit=false){
 const rows=ps.flatMap(p=>selected.map(s=>{
  const h=logs(p,s)[0],reason=invalid(h)
  return {p,s,h,reason,value:reason?Infinity:isUnit?per(h,p):yen(h)}
 }))
 const valid=rows.filter(r=>!r.reason)
 const min=valid.reduce((a,r)=>Math.min(a,r.value),Infinity)
 const best=valid.filter(r=>Math.abs(r.value-min)<1e-8)
 return {rows,min,best,count:valid.length}
}
const pickBtn=()=>btn('pick',icon('shop')+'比較 '+selected.length+'店'+icon('down'),'pill')
const fav=p=>btn('star '+p.id,icon('heart',p.star),p.star?'liked':'muted','お気に入り切替')
const navs=[['home','商品'],['heart','お気に入り'],['shop','店舗'],['settings','設定']]
function render(){
 $('nav').innerHTML=navs.map(([k,t])=>btn('nav '+k,icon(k)+t,tab===k?'active':'')).join('')
 if(pid)detail()
 else if(tab==='shop')stores()
 else if(tab==='settings')settings()
 else home()
}
function home(){
 main.innerHTML=`<header>${logo}${pickBtn()}</header>
 <div class="search">${icon('search')}<input type="search" aria-label="商品検索" placeholder="商品名・メーカー・キーワードで検索" value="${esc(q)}"></div>
 <div class="row filters"><select aria-label="カテゴリー" id="cat">${opts([['','全カテゴリー'],...D.cats.map((c,i)=>[i,c])],cat)}</select>
 <span class="row">${icon('sort')}<select aria-label="並び替え" id="sort">${opts(['更新順','名前順','安い順','登録順'].map((v,i)=>[i,v]),sort)}</select></span></div>
 <div class="tabs">${['すべて','最近の更新','お気に入り'].map((t,i)=>btn('mode '+i,t,mode===i?'current':'')).join('')}</div>
 <div id="list"></div>${D.products.length||mode||cat||q?btn('product',icon('plus')+'商品追加','float primary'):''}`
 list()
}
function list(){
 const rank=ranker(q),items=[]
 for(const p of D.products){
  if(cat!==''&&p.cat!==+cat||mode===2&&!p.star)continue
  const r=rank(p,D.cats[p.cat])
  if(r===99)continue
  const c=compare([p])
  const time=c.rows.reduce((a,r)=>Math.max(a,r.h?.time||0),0)
  if(mode===1&&(!time||Date.now()-time>=30*86400000))continue
  items.push({p,r,c,time})
 }
 items.sort((a,b)=>a.r-b.r||(sort===0?b.time-a.time:sort===1?a.p.name.localeCompare(b.p.name,'ja'):sort===2?a.c.min-b.c.min:0))
 let html=`<div class="line"><h2>${q?'検索結果':mode===2?'お気に入り':mode===1?'最近30日の更新':'商品一覧'} <small>${items.length}件</small></h2><small>税込価格</small></div>`
 if(!D.products.length&&!q&&!mode&&cat===''){
  const first=!D.shops.length
  html=`<section class="empty">${art}<h2>${first?'いつものお店を登録しましょう':'最初の商品を登録しましょう'}</h2><p>${first?'お店ごとに価格を記録して、<br>お買い得なスーパーをひと目で確認。':'商品を選ぶと、店舗ごとの価格を記録できます。'}</p>${btn(first?'store':'product',icon('plus')+(first?'店舗を追加':'商品を追加'),'primary')}</section>`
 }else if(!items.length)html+='<p>該当する商品がありません</p>'+btn('reset','条件をクリア','pill')
 let group=0
 for(const {p,r,c,time} of items.slice(0,limit)){
  if(r>=4&&group!==r){html+='<h3>'+(r===4?'関連商品':'もしかして')+'</h3>';group=r}
  const b=c.best[0]
  html+=`<article class="card product">${btn('detail '+p.id,`${tile(p.cat)}<span class="grow"><strong>${esc(p.name)}</strong><small>${info(p)}</small></span>`,'open')}${fav(p)}
  ${btn('detail '+p.id,`<span class="grow">${b?shop(b.s)+(c.best.length>1?' ほか'+(c.best.length-1)+'店':''):time?'要更新':'価格未登録'}<small>${time?date(b?.h.time||time)+' 更新':'価格を記録する'}</small></span>
  ${b?`<span class="right">${c.count>1?'<em>最安値</em>':'<small>比較データ不足</small>'}<b>${money(c.min)}</b></span>`:icon('plus')}`,'summary')}</article>`
 }
 $('#list').innerHTML=html+(items.length>limit?btn('more','さらに表示','wide pill'):'')
}
function stores(){
 main.innerHTML=`<header><h1>店舗管理</h1>${btn('store',icon('plus')+'店舗追加','primary')}</header>
 <div class="line"><h3>比較対象 ・ ${selected.length}店</h3>${btn('pick','まとめて選択','pill')}</div>
 ${D.shops.map(s=>`<article class="card row">${btn('toggle '+s.id,(s.on?'☑ 選択中':'□ 対象外')+'　'+shop(s)+'<small>'+esc(s.note)+'</small>','grow left')}${btn('store '+s.id,icon('edit'),'','店舗編集')}</article>`).join('')||'<p>店舗を追加してください。</p>'}`
}
function settings(){
 main.innerHTML=`<header><h1>設定</h1></header>
 <section class="card">${btn('theme','ダークモード　'+(D.dark?'オン':'オフ'),'wide')}
 ${btn('cats','カテゴリー管理　'+D.cats.length+'件','wide')}</section>
 <h3>データ管理</h3><section class="card">
 <p>記録はこの端末のブラウザ内に保存されます。サイトデータの消去や機種変更に備え、定期的にバックアップしてください。</p>
 ${btn('backup','バックアップを保存（JSON）','primary wide')}
 ${btn('restore','バックアップから復元','wide')}
 <input hidden type="file" id="file" accept=".json,application/json">
 ${btn('csv','価格履歴を書き出す（CSV）','wide')}</section>
 <section class="card">${logo}<p>バージョン 1.0 ・ ${navigator.serviceWorker?.controller?'オフライン対応済み':'初回はオンラインで読み込み後に再度開いてください'}<br>税抜価格は税込換算時に1円未満を切り捨てます。更新から30日以上の価格と終了日を過ぎた特売は比較対象外です。</p></section>`
}

function graph(a){
 const vs=a.slice(0,30).reverse().map(yen)
 const max=Math.max(...vs),min=Math.min(...vs)
 const points=vs.map((v,i)=>[8+i*284/(vs.length-1||1),69-55*(v-min)/(max-min||1)])
 return `<small>直近${vs.length}件　${money(min)} 〜 ${money(max)}　古い順 →</small><svg class="chart" viewBox="0 0 300 80"><polyline points="${points.join(' ')}" stroke="currentColor" fill="none" stroke-width="2"/>${points.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3" fill="currentColor"/>`).join('')}</svg>`
}
function history(p,s){
 const a=logs(p,s)
 if(!a.length)return ''
 return `<details class="card" data-id="${s.id}" ${expanded.has(s.id)?'open':''}><summary>${shop(s)} ・ ${a.length}件<small>過去最安 ${money(a.reduce((v,h)=>Math.min(v,yen(h)),Infinity))}</small></summary>
 ${graph(a)}${a.map((h,i)=>{
  const diff=a[i+1]?yen(h)-yen(a[i+1]):null
  return btn('correct '+h.id,`<span class="grow">${date(h.time)}　${money(yen(h))} ${diff===null?'':diff>0?' ↑ +'+diff+'円':diff<0?' ↓ '+diff+'円':' ±0円'}<small>${esc(h.tax)} ${money(h.price)}（${h.rate}%） ${h.sale?'特売 '+h.end:'通常'} ${esc(h.note)}</small></span>${icon('edit')}`,'wide left')
 }).join('')}</details>`
}
function detail(partial=false){
 const p=products.get(pid),u=units[p.unit][0]
 const ps=[p,...(unit?[...extra].map(k=>products.get(k)).filter(v=>v&&units[v.unit][0]===u):[])]
 const {rows,count,min}=compare(ps,unit)
 if(!priceSort)rows.sort((a,b)=>a.value-b.value)
 else rows.sort((a,b)=>selected.indexOf(a.s)-selected.indexOf(b.s))
 const html=`<header>${btn('back',icon('back')+'一覧')}${pickBtn()}</header>
 <section class="card"><div class="row">${tile(p.cat)}<div class="grow"><h2>${esc(p.name)}</h2><small>${info(p)}</small></div>${fav(p)}${btn('product '+pid,icon('edit'),'','商品編集')}</div>${p.note?'<p>'+esc(p.note)+'</p>':''}</section>
 <div class="segment">${btn('total','商品価格',unit?'':'chosen')}${btn('unit','単価 / '+u,unit?'chosen':'')}</div>
 ${unit?btn('others',icon('plus')+'比較する商品を選択（追加 '+(ps.length-1)+'件）','wide pill'):''}
 <section id="offers"><div class="line"><h3>価格比較 <small>税込</small></h3>${btn('order',icon('sort')+(priceSort?'店舗登録順':'安い順'))}</div>
 ${count<2?'<p>比較データ不足 ・ 有効な価格が2件必要です</p>':''}
 ${rows.map(({p,s,h,reason,value})=>{
  const best=count>1&&Math.abs(value-min)<1e-8
  return `<article class="card ${best?'best':''}" data-offer="${p.id}-${s.id}">
  ${unit?'<small>'+esc(p.name)+' ・ '+info(p)+'</small>':''}
  <div class="line"><strong>${shop(s)}</strong>${best?'<em>最安値</em>':!reason&&count>1?'+'+money(value-min):''}</div>
  <div class="line"><div>${reason?'<strong class="warn">'+reason+'</strong>':'<b>'+money(value)+'</b>'}
  ${h?`<small>${unit||reason?'税込 '+money(yen(h))+' ・ ':''}${h.sale?'特売 '+(h.end?h.end+'まで':'終了日未設定'):'通常'}<br>${date(h.time)} 更新 ${esc(h.note)}</small>`:''}</div>
  ${btn('price '+p.id+' '+s.id,icon(h?'edit':'plus')+(h?'更新':'登録'),'pill')}</div></article>`
 }).join('')||btn(D.shops.length?'pick':'store',D.shops.length?'店舗を選択':'店舗を追加','primary wide')}
 <h3>${icon('time')} 価格履歴</h3><small>${esc(p.name)} ・ 全店舗 / 税込</small>
 ${D.shops.map(s=>history(p,s)).join('')||'<p>価格を登録するとここに表示されます。</p>'}</section>`
 if(partial&&$('#offers')){
  const holder=document.createElement('template')
  holder.innerHTML=html
  $('#offers').replaceWith(holder.content.querySelector('#offers'))
 }else main.innerHTML=html
}
function capture(){
 expanded=new Set([...document.querySelectorAll('details[open]')].map(d=>d.dataset.id))
}
function refresh(anchor){
 const y=scrollY
 capture()
 if(anchor&&pid)detail(true)
 else render()
 scrollTo(0,anchor?.scroll??y)
}
let submit,remove
function sheet(title,html,onSave,onDelete,ok='保存'){
 submit=onSave;remove=onDelete
 dlg.innerHTML=`<form><div class="line"><h2>${esc(title)}</h2>${btn('close',icon('close'),'','閉じる')}</div>
 ${html}<div class="error" role="alert"></div>
 <footer>${remove?btn('delete','削除','danger'):''}${submit?'<button class="primary grow">'+ok+'</button>':''}</footer></form>`
 if(!dlg.open)dlg.showModal()
 dlg.scrollTop=0
 const focus=dlg.querySelector('[data-focus]')
 if(focus){focus.focus();focus.select()}
}
const replace=(a,o)=>a.some(v=>v.id===o.id)?a.map(v=>v.id===o.id?o:v):[...a,o]
const clean=v=>Object.fromEntries([...v].map(([k,s])=>[k,s.trim()]))
function editShop(s){
 sheet(s?'店舗を編集':'店舗を追加',input('スーパー名','name',s?.name,'required data-focus')+input('支店名（任意）','branch',s?.branch)+
 '<div class="pair">'+input('識別カラー','color',s?.color||'#15976e','type="color"')+input('アイコン（絵文字）','icon',s?.icon)+'</div>'+input('メモ','note',s?.note)+check('比較対象にする','on',s?.on??true),
 async v=>{
  const o={...clean(v),on:v.has('on'),id:s?.id||id()}
  if(!o.name)throw Error('店舗名を入力してください')
  await commit({shops:replace(D.shops,o)})
 },s&&(()=>commit({shops:D.shops.filter(x=>x!==s),history:D.history.filter(h=>h.shop!==s.id)})))
}
function editProduct(p){
 sheet(p?'商品を編集':'商品を追加',input('商品名','name',p?.name,'required data-focus')+input('メーカー・ブランド','brand',p?.brand)+input('別名・キーワード','keys',p?.keys)+
 field('カテゴリー（自動判定・変更可）',select('cat',D.cats.map((v,i)=>[i,v]),p?.cat??18))+
 '<div class="pair">'+input('内容量','qty',p?.qty??1,'type="number" min="0.001" step="0.001" max="10000000" inputmode="decimal" required')+field('単位',select('unit',Object.keys(units),p?.unit||'個'))+'</div>'+
 input('メモ','note',p?.note)+check('お気に入り','star',p?.star),async v=>{
  const o={...clean(v),qty:+v.get('qty'),cat:+v.get('cat'),star:v.has('star'),id:p?.id||id()}
  if(!o.name)throw Error('商品名を入力してください')
  const rank=ranker(o.name)
  if(D.products.some(x=>x!==p&&rank(x,'')<=1)&&!confirm('同名の商品があります。保存しますか？'))return false
  if(p&&(o.qty!==p.qty||o.unit!==p.unit)&&!confirm('過去の価格も新しい内容量で計算します。変更しますか？'))return false
  await commit({products:replace(D.products,o)})
  if(!p){position=scrollY;pid=o.id;unit=false;extra.clear();expanded.clear();return 'top'}
  extra.clear()
 },p&&(async()=>{
  await commit({products:D.products.filter(x=>x!==p),history:D.history.filter(h=>h.pid!==p.id)})
  pid='';return 'back'
 }),p?'保存':'保存して価格へ')
 const form=$('form')
 let manual=!!p
 form.oninput=e=>{
  if(e.target.name==='cat')manual=true
  if(!manual)form.elements.cat.value=classify(clean(new FormData(form)))
 }
}
function price(p,s,old){
 const startScroll=scrollY
 const h=old||logs(p,s)[0],sale=h?.sale&&!invalid(h)||old?.sale
 sheet(old?'履歴を修正':'価格を記録',`<strong>${esc(p.name)} ・ ${shop(s)}</strong><small>${info(p)} ${old?date(old.time):''}</small>`+
 input('価格（円）','price',h?.price,'type="number" min="1" max="99999999" inputmode="numeric" required data-focus')+
 '<div class="pair">'+field('区分',select('tax',['税込','税抜'],h?.tax))+input('税率（%）','rate',h?.rate??8,'type="number" min="0" max="100" inputmode="numeric" required')+'</div><output></output>'+
 field('価格の種類',select('kind',['通常','特売'],sale?'特売':'通常'))+
 input('特売終了日（任意）','end',sale?h.end:'','type="date"')+input('メモ','note',old?.note),async v=>{
  const sale=v.get('kind')==='特売'
  const o={id:old?.id||id(),pid:p.id,shop:s.id,price:+v.get('price'),rate:+v.get('rate'),tax:v.get('tax'),sale,end:sale?v.get('end'):'',note:v.get('note').trim(),time:old?.time??Date.now()}
  await commit({history:replace(D.history,o)})
  return {scroll:startScroll}
 },old&&(()=>commit({history:D.history.filter(x=>x!==old)})))
 const form=$('form')
 form.oninput=()=>{
  const o=clean(new FormData(form))
  form.elements.end.parentElement.hidden=o.kind!=='特売'
  $('output').textContent=+o.price>0?'税込 '+money(yen({...o,price:+o.price,rate:+o.rate})):'税込 —'
 }
 form.oninput()
}

function picker(other){
 const arr=other?D.products.filter(p=>p.id!==pid&&units[p.unit][0]===units[products.get(pid).unit][0]):D.shops
 if(!other&&!arr.length)return editShop()
 sheet(other?'比較する商品':'比較する店舗',
 (other?'<p>単位を換算できる商品から、同種のものを選んでください。</p><input id="filter" placeholder="商品を検索">':btn('all','全選択','pill')+btn('none','選択解除','pill'))+
 (arr.map(o=>check(other?esc(o.name)+' ・ '+info(o):shop(o),o.id,other?extra.has(o.id):o.on)).join('')||'<p>比較できる別の商品がありません。</p>'),async v=>{
  if(other)extra=new Set(v.keys())
  else await commit({shops:D.shops.map(s=>({...s,on:v.has(s.id)}))})
 },null,'適用')
 if(other)$('#filter').oninput=e=>{
  const rank=ranker(e.target.value)
  dlg.querySelectorAll('label').forEach((l,i)=>l.hidden=rank(arr[i],D.cats[arr[i].cat])===99)
 }
}
function download(json){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([json?JSON.stringify(D):csv(D)],{type:json?'application/json':'text/csv;charset=utf-8'}))
 a.download='kagomemo-'+day()+(json?'.json':'.csv')
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
async function finish(del){
 if(busy||del&&!confirm('削除しますか？ 関連する価格履歴も削除され、元に戻せません。'))return
 const result=await (del?remove():submit(new FormData($('form'))))
 if(result===false)return
 dlg.close()
 if(result==='top'||result==='back'){render();scrollTo(0,result==='top'?0:position)}
 else refresh(result)
 toast(del?'削除しました':'保存しました')
}
function error(e){
 if(dlg.open&&$('.error'))$('.error').textContent=e.message
 else alert(e.message)
}
dlg.onsubmit=e=>{e.preventDefault();if(submit)finish(false).catch(error)}
dlg.oncancel=e=>{if(busy)e.preventDefault()}
document.addEventListener('input',e=>{
 if(e.target.matches('input[type=search]')){q=e.target.value;limit=50;list()}
})
document.addEventListener('change',async e=>{
 const el=e.target
 if(el.id==='sort'||el.id==='cat'){
  if(el.id==='sort')sort=+el.value
  else cat=el.value
  limit=50;list()
 }
 if(el.id==='file'&&el.files.length){
  try{
   const data=validate(JSON.parse(await el.files[0].text()))
   if(confirm('商品 '+data.products.length+'件、店舗 '+data.shops.length+'件、履歴 '+data.history.length+'件で現在の全データを上書きしますか？')){
    await commit(data,true)
    q=cat='';mode=0;render();toast('復元しました')
   }
  }catch(err){alert('復元できません。'+err.message)}
  el.value=''
 }
})
async function action([k,x,y]){
 const p=products.get(x),s=shops.get(x)
 switch(k){
 case 'close':return dlg.close()
 case 'delete':return finish(true)
 case 'nav':
  tab=x;pid='';mode=x==='heart'?2:0;q=cat='';limit=50;break
 case 'reset':q=cat='';mode=0;tab='home';break
 case 'mode':mode=+x;tab=mode===2?'heart':'home';limit=50;break
 case 'more':limit+=50;return list()
 case 'detail':position=scrollY;pid=x;unit=false;expanded.clear();extra.clear();break
 case 'back':pid='';render();return scrollTo(0,position)
 case 'product':return editProduct(p)
 case 'store':return editShop(s)
 case 'pick':return picker(false)
 case 'others':return picker(true)
 case 'all':case 'none':return dlg.querySelectorAll('input').forEach(el=>el.checked=k==='all')
 case 'price':return price(p,shops.get(y))
 case 'correct':{
  const h=D.history.find(o=>o.id===x)
  return price(products.get(h.pid),shops.get(h.shop),h)
 }
 case 'star':await commit({products:replace(D.products,{...p,star:!p.star})});return refresh()
 case 'toggle':await commit({shops:replace(D.shops,{...s,on:!s.on})});return refresh()
 case 'unit':case 'total':unit=k==='unit';return refresh()
 case 'order':priceSort=1-priceSort;return refresh()
 case 'theme':await commit({dark:!D.dark});return refresh()
 case 'cats':return sheet('カテゴリー管理',btn('category',icon('plus')+'追加','primary')+D.cats.map((c,i)=>btn('category '+i,esc(c)+icon('edit'),'wide')).join(''))
 case 'category':return sheet('カテゴリー',input('名称','title',D.cats[x],'required data-focus'),v=>{
  const cats=[...D.cats]
  cats[x??cats.length]=v.get('title').trim()
  if(new Set(cats).size!==cats.length)throw Error('同じ名称があります')
  return commit({cats})
 })
 case 'backup':case 'csv':return download(k==='backup')
 case 'restore':return $('#file').click()
 }
 render();scrollTo(0,0)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]')
 if(b&&!busy)action(b.dataset.do.split(' ')).catch(error)
})
function viewport(){
 const v=visualViewport
 dlg.style.height='auto'
 dlg.style.maxHeight=(v.height-20)+'px'
 dlg.style.bottom=Math.max(0,innerHeight-v.height-v.offsetTop)+'px'
}
if(window.visualViewport){
 viewport()
 visualViewport.addEventListener('resize',viewport)
 visualViewport.addEventListener('scroll',viewport)
}
let last=Date.now()
function aging(){
 if(D&&!dlg.open&&!busy&&!document.hidden&&!$('input:focus')&&(day(last)!==day()||Date.now()-last>=60000)){
  last=Date.now()
  if(pid)refresh()
  else if($('#list'))list()
 }
}
setInterval(aging,60000)
document.addEventListener('visibilitychange',aging)
try{
 D=await open()
 index();render()
 if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>toast('オフライン準備に失敗しました'))
}catch(e){main.textContent='起動できません。ブラウザの保存設定をご確認ください。 '+e.message}



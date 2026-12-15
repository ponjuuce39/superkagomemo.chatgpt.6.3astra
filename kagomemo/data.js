import {categories} from './search.js'
export const units={g:['100g',1],kg:['100g',1000],ml:['100ml',1],L:['100ml',1000],個:['1個',100],枚:['1枚',100],本:['1本',100],袋:['1袋',100],食:['1食',100],パック:['1パック',100]}
export const yen=h=>h.tax==='税込'?h.price:Math.floor(h.price*(100+h.rate)/100)
export const per=(h,p)=>yen(h)*100/(p.qty*units[p.unit][1])
export function day(t=Date.now()){
 const d=new Date(t)
 return new Date(t-d.getTimezoneOffset()*60000).toISOString().slice(0,10)
}
export const invalid=h=>!h?'未登録':h.end&&h.end<day()?'特売終了':Date.now()-h.time>=30*86400000?'30日以上前':''
export const id=()=>crypto.randomUUID()
export const empty=()=>({version:2,cats:[...categories],dark:matchMedia('(prefers-color-scheme:dark)').matches,shops:[],products:[],history:[]})
export function validate(d){
 if(d.version===1&&Array.isArray(d.products)){
  d.products.forEach(p=>p.keys??='')
  d.version=2
 }
 function check(b){if(!b)throw Error('形式・値・重複・参照先を確認してください')}
 const str=s=>typeof s==='string'&&s.length<=2000, name=s=>str(s)&&s.trim()
 const ids=new Set(),unique=o=>name(o.id)&&/^[\w-]{1,80}$/.test(o.id)&&!ids.has(o.id)&&ids.add(o.id)
 check(d.version===2&&typeof d.dark==='boolean'&&Array.isArray(d.cats)&&d.cats.length>=categories.length&&d.cats.every(name)&&new Set(d.cats).size===d.cats.length)
 for(const key of ['products','shops','history'])check(Array.isArray(d[key]))
 const shops=new Set(),prods=new Set()
 for(const s of d.shops){
  check(unique(s)&&name(s.name)&&str(s.branch)&&str(s.icon)&&str(s.note)&&str(s.color)&&/^#[a-f0-9]{6}$/i.test(s.color)&&typeof s.on==='boolean')
  shops.add(s.id)
 }
 for(const p of d.products){
  check(unique(p)&&name(p.name)&&str(p.keys)&&str(p.brand)&&str(p.note)&&typeof p.star==='boolean'&&Number.isInteger(p.cat)&&d.cats[p.cat]&&typeof p.unit==='string'&&Object.hasOwn(units,p.unit)&&Number.isFinite(p.qty)&&p.qty>=.001&&p.qty<=1e7)
  prods.add(p.id)
 }
 for(const h of d.history){
  check(unique(h)&&shops.has(h.shop)&&prods.has(h.pid)&&Number.isInteger(h.price)&&h.price>=1&&h.price<=99999999&&['税込','税抜'].includes(h.tax)&&Number.isInteger(h.rate)&&h.rate>=0&&h.rate<=100&&typeof h.sale==='boolean'&&str(h.note)&&str(h.end)&&(!h.end||h.sale&&/^\d{4}-\d\d-\d\d$/.test(h.end)&&day(new Date(h.end+'T12:00').getTime())===h.end)&&Number.isInteger(h.time)&&h.time>0&&h.time<=Date.now()+60000)
 }
 return d
}
let db,rev=0
const tables=['products','shops','history']
export async function open(){
 db=await new Promise((ok,no)=>{
  const r=indexedDB.open('kago:'+new URL('.',location.href).pathname,1)
  r.onupgradeneeded=()=>['meta',...tables].forEach(k=>r.result.createObjectStore(k))
  r.onsuccess=()=>ok(r.result)
  r.onerror=()=>no(r.error)
 })
 const t=db.transaction(['meta',...tables])
 const [meta,...rows]=await Promise.all(['meta',...tables].map(k=>new Promise((ok,no)=>{
  const r=t.objectStore(k).getAll()
  r.onsuccess=()=>ok(r.result)
  r.onerror=()=>no(r.error)
 })))
 if(!meta.length)return empty()
 rev=meta[0].rev
 const d=meta[0].data
 tables.forEach((k,i)=>{const m=new Map(rows[i].map(o=>[o.id,o]));d[k]=d[k].map(x=>m.get(x))})
 return validate(d)
}
// Immutable records allow individual writes. Metadata preserves insertion order.
export function save(prev,d){
 return new Promise((ok,no)=>{
  const t=db.transaction(['meta',...tables],'readwrite')
  const m=t.objectStore('meta'),r=m.get(1)
  let msg='保存失敗。空き容量を確認してください'
  t.onabort=()=>no(Error(msg))
  t.oncomplete=()=>{rev++;ok()}
  r.onsuccess=()=>{
   if((r.result?.rev||0)!==rev){msg='別画面で変更されました。再読み込みしてください';t.abort();return}
   const data={...d}
   for(const k of tables){
    data[k]=d[k].map(o=>o.id)
    if(d[k]===prev[k])continue
    const store=t.objectStore(k),old=new Map(prev[k].map(o=>[o.id,o]))
    for(const o of d[k]){
     if(old.get(o.id)!==o)store.put(o,o.id)
     old.delete(o.id)
    }
    old.forEach((_,x)=>store.delete(x))
   }
   m.put({rev:rev+1,data},1)
  }
 })
}
export function csv(d){
 const map=k=>new Map(d[k].map(o=>[o.id,o])),ps=map('products'),ss=map('shops')
 const rows=[['商品ID','商品','メーカー','カテゴリー','内容量','単位','店舗','支店','入力価格','区分','税率%','税込円','種別','終了日','記録日時UTC','価格メモ']]
 for(const h of d.history){
  const p=ps.get(h.pid),s=ss.get(h.shop)
  rows.push([p.id,p.name,p.brand,d.cats[p.cat],p.qty,p.unit,s.name,s.branch,h.price,h.tax,h.rate,yen(h),h.sale?'特売':'通常',h.end,new Date(h.time).toISOString(),h.note])
 }
 return '\ufeff'+rows.map(row=>row.map(v=>'"'+String(v).replace(/^(?=\s*[=+@\-＝＋＠－])/,"'").replaceAll('"','""')+'"').join(',')).join('\r\n')
}

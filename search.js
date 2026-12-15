const rules=[
 ['調味料','たれ|タレ|ソース|しょうゆ|醤油|みそ|ドレッシング|ぽん酢|ケチャップ|マヨネーズ|だし|食塩|砂糖|みりん|胡椒|油$|酢$|つゆ$|の素$'],
 ['冷凍食品','冷凍|アイスクリーム|氷菓'],
 ['缶詰・乾物','缶詰|缶$|乾燥|干し|海苔|鰹節|乾物'],
 ['日用品・雑貨','洗剤|ラップ|ティッシュ|シャンプー|石鹸|柔軟剤|ペーパー|スポンジ|袋$|歯磨|歯ブラシ'],
 ['お菓子','菓子|ケーキ|チョコ|ポテトチップ|クッキー|グミ|プリン|せんべい|飴|ビスケット'],
 ['酒類','ビール|ワイン|焼酎|日本酒|サワー|酎ハイ|ウイスキー|発泡酒'],
 ['飲料','ジュース|飲料|コーヒー|茶|天然水|炭酸|ウォーター|豆乳|コーラ|サイダー|^水$'],
 ['惣菜','弁当|唐揚|コロッケ|天ぷら|寿司|サラダ$|カツ$'],
 ['パン','パン|バゲット|クロワッサン|ロール$'],
 ['麺類','麺|そば|うどん|パスタ|ラーメン|そうめん|スパゲ'],
 ['乳製品','牛乳|乳飲料|ミルク|ヨーグルト|バター|チーズ|生クリーム|低脂肪乳'],
 ['加工食品','餃子|焼売|豆腐|納豆|ハム|ソーセージ|ウインナー|ベーコン|ちくわ|かまぼこ|カレー|キムチ|こんにゃく|油揚げ|粉$'],
 ['卵','卵|玉子'],
 ['米・穀類','米|こしひかり|ごはん|麦|オートミール|シリアル|グラノーラ'],
 ['肉類','肉|牛|豚|鶏|ささみ|ミンチ|手羽'],
 ['魚介類','魚|鮭|さば|まぐろ|いわし|あじ$|えび|いか$|たこ$|貝|刺身|ぶり$|しらす|サーモン|ほたて'],
 ['果物','りんご|みかん|ぶどう|いちご|ばなな|もも$|梨$|キウイ|メロン|レモン|オレンジ|すいか|果物'],
 ['野菜・きのこ','野菜|菜|ねぎ|にんじん|とまと|きゃべつ|芋|大根|きゅうり|きのこ|しめじ|えのき|しいたけ|もやし|なす|レタス|ピーマン|ブロッコリー|ごぼう|れんこん|かぼちゃ|にんにく|生姜|アボカド|ほうれん草'],
 ['その他','']
]
export const categories=rules.map(r=>r[0])
const kana=s=>s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/[\s・]/g,'')
const readings='餃子 ぎょうざ ぎょーざ ぎようざ,焼売 しゅうまい しゅーまい,冷凍 れいとう,牛乳 ぎゅうにゅう,卵 たまご 玉子,醤油 しょうゆ しょう油,味噌 みそ,砂糖 さとう,野菜 やさい,玉ねぎ 玉葱 たまねぎ,ねぎ 葱,にんじん 人参,きゃべつ 甘藍,芋 いも,じゃが芋 じゃがいも 馬鈴薯,大根 だいこん,白菜 はくさい,きゅうり 胡瓜,なす 茄子,かぼちゃ 南瓜,ほうれん草 ほうれんそう,りんご 林檎,いちご 苺,みかん 蜜柑,ぶどう 葡萄,米 こめ,ごはん ご飯,肉 にく,牛 ぎゅう,豚 ぶた,鶏 とり 鳥,魚 さかな,鮭 さけ しゃけ,さば 鯖,まぐろ 鮪,えび 海老,納豆 なっとう,豆腐 とうふ,食パン しょくぱん,麺 めん,茶 ちゃ,珈琲 コーヒー,水 みず,海苔 のり,菓子 かし,酒 さけるい'.split(',').map(s=>s.split(' ').map(kana))
const dict=new Map(readings.flatMap(([key,...values])=>values.map(v=>[v,key])))
const pattern=new RegExp([...dict.keys()].sort((a,b)=>b.length-a.length).join('|'),'g')
const norm=s=>kana(s).replace(pattern,m=>dict.get(m))
const tests=rules.slice(0,-1).map(([,s])=>new RegExp(s.split('|').map(norm).join('|')))
export function classify(p){
 for(const s of [p.name,p.keys,p.brand]){
  const v=norm(s||''), i=tests.findIndex(t=>t.test(v))
  if(i>=0)return i
 }
 return categories.length-1
}
const groups=s=>s.split(',').map(g=>g.split(' ').map(norm))
const synonyms=groups('餃子 ギョウザ dumpling,牛乳 ミルク milk,豚 ポーク,鶏 チキン,牛肉 ビーフ,鮭 サーモン,ウインナー ソーセージ,パスタ スパゲティ,卵 エッグ,食塩 塩,バター butter,ティッシュ ティシュ,じゃが芋 ポテト,米 ライス')
const related=groups('餃子 焼売 ラー油,牛乳 ヨーグルト チーズ,パン バター ジャム,納豆 豆腐,パスタ トマトソース,カレー 福神漬')
function near(a,b){
 if(a.length<3||Math.abs(a.length-b.length)>1)return false
 if(a.length>b.length)return near(b,a)
 let i=0
 while(i<a.length&&a[i]===b[i])i++
 return a.slice(i+(a.length===b.length?1:0))===b.slice(i+1)||
 (a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2))
}
const cache=new WeakMap()
export function ranker(query){
 const raw=query.trim(),q=norm(raw)
 const expand=g=>g.filter(a=>a.includes(q)).flat().filter(v=>v!==q)
 const syn=expand(synonyms),rel=expand(related)
 return (p,cat)=>{
  if(!q||p.name===raw)return 0
  if(!cache.has(p))cache.set(p,[norm(p.name),norm(p.brand),norm(p.keys)])
  const [n,b,k]=cache.get(p)
  if(n===q)return 1
  if(n.includes(q))return n.includes(q+'の皮')||n.includes(q+'のたれ')?4:2
  if(b.includes(q)||norm(cat).includes(q))return 2
  if(k.includes(q)||syn.some(s=>n.includes(s)))return 3
  if(rel.some(s=>n.includes(s)))return 4
  return near(kana(raw),kana(p.name))||near(q,n)?5:99
 }
}

const paths={
 home:'M2 10h20l-3 10H5L2 10Zm4 0 4-6m8 6-4-6M10 14v2m4-2v2',
 shop:'M4 13v8h16v-8M5 3h14l3 7q-2.5 5-5 0-2.5 5-5 0-2.5 5-5 0-2.5 5-5 0Z M10 21v-5h4v5',
 heart:'M12 21 3 12C-2 4 7 0 12 7c5-7 14-3 9 5Z',
 settings:'M3 6h3m4 0h11M3 12h11m4 0h3M3 18h4m4 0h10M6 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M14 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 plus:'M5 12h14M12 5v14',back:'M15 5l-7 7 7 7',close:'M6 6l12 12M18 6 6 18',
 edit:'M4 16 17 3l4 4L8 20l-5 1ZM14 6l4 4',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
 sort:'M7 20V4L3 8m14-4v16l4-4',down:'M6 9l6 6 6-6',
 time:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 leaf:'M5 19C-2 6 13 6 21 3c0 11-3 20-16 16ZM3 22l12-12',
 box:'M3 7l9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5m-9 5v10',
 milk:'M8 3h8v3l3 5v10H5V11l3-5ZM8 6h8m-11 5h14M13 21V11l3-5',
 egg:'M20 14a8 8 0 1 1-16 0C4 9 8 2 12 2s8 7 8 12Z',
 fish:'M7 12q7-12 15 0-8 12-15 0ZM7 12 2 8v8ZM16 11h.5',
 bread:'M5 20v-9C-4 2 28 2 19 11v9ZM10 9l-1 3m6-3-1 3',
 bowl:'M2 11h20q-2 10-10 10T2 11ZM8 8l1-4m4 4 1-4m3 4 1-4'
}
export const icon=(k,fill=false)=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
export function tile(i){
 const k='box box box bread box bowl bowl bowl bowl leaf egg bowl milk leaf fish leaf leaf leaf box'.split(' ')[i]||'box'
 return `<span class="tile c${i%5}">${icon(k)}</span>`
}
export const art=`<svg class="art" viewBox="0 0 240 160" aria-hidden="true">
<ellipse cx="119" cy="143" rx="89" ry="8" fill="#74aa87" opacity=".18"/>
<g fill="#deb652"><path d="M25 52q9 0 9-11 0 11 9 11-9 0-9 11 0-11-9-11M192 32q7 0 7-9 0 9 7 9-7 0-7 9 0-9-7-9"/><circle cx="44" cy="104" r="3"/></g>
<g transform="rotate(-24 80 76)"><rect x="64" y="9" width="33" height="96" rx="17" fill="#e79e47"/><path d="M66 31l15-5M65 48l15-5M65 65l15-5" stroke="#ffe3a1" stroke-width="6" stroke-linecap="round"/></g>
<path d="M145 86Q115 3 147 12q16 4 9 44 22-54 32-26 4 14-20 38 41-32 32-5-5 17-55 23" fill="#75ae61"/>
<path d="M156 87l21-50m-20 42 29-18" stroke="#367953" stroke-width="3"/>
<path fill="#fff9df" d="M99 35h32l10 16v43H89V51Z"/><path fill="#96cabe" d="M99 27h32v10H99zM89 51h32v38H89z"/><path fill="#509b90" d="M121 51l10-14 10 14v38h-20Z"/>
<circle cx="152" cy="78" r="21" fill="#f67f57"/><path fill="#195d40" d="M151 62q-16 4-17-10 13-1 17 10"/>
<path d="M49 81H191L178 134Q177 142 167 142H73Q63 142 62 134Z" fill="#188364"/>
<path d="M54 83H186M80 82l28-33m52 33-28-33" stroke="#095944" stroke-width="11" stroke-linecap="round"/>
<path d="M84 102l4 23m16-23 1 23m15-23v23m16-23-1 23m21-23-4 23" stroke="#bde6ba" stroke-width="7" stroke-linecap="round"/>
<circle cx="199" cy="121" r="19" fill="#eaa743"/><path d="M199 105q-3-19 16-16-2 16-16 16" fill="#428656"/></svg>`

const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const catalog=window.REVIEWLENS_DATA, PUBLIC=catalog.release_mode==='public', hotels=catalog.hotels, get=id=>hotels.find(h=>h.hotel_id===id), img=n=>'assets/illustrations/'+({1:'B01_urban_hotel',2:'B02_guesthouse',3:'B03_apartment_hotel',19:'F01_empty_favorites',20:'F02_empty_hotel_selection',21:'F03_empty_comparison',22:'F04_start_ai_chat'}[n]||'D01_review_analysis')+'.png';
const fmt=n=>Number(n).toLocaleString('zh-TW'), labels={positive:'正向',negative:'負向',neutral:'中立',mixed:'混合',undetermined:'未判定'},colors={positive:'#789e9a',negative:'#c77e73',neutral:'#c8bfb4',mixed:'#d5b46a',undetermined:'#a9a3aa'};
let state={fav:[],compare:[],recent:[],selected:null,chats:[],chat:null};const KEY=PUBLIC?'reviewlens-v10-public':'reviewlens-v02-real';
try{Object.assign(state,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
delete state.guide;
state.chats.forEach(c=>{if(c.title==="新對話")c.title="新查詢"});
state.fav=state.fav.filter(id=>get(id));state.compare=state.compare.filter(id=>get(id)).slice(0,4);if(!get(state.selected))state.selected=null;
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}}
const current=()=>state.chats.find(c=>c.id===state.chat), selected=()=>get(state.selected), pages={home:'首頁',explore:'飯店探索',ai:'評論智慧查詢',research:'關於研究'};
let search='',city='',area='',type='',homeTab='總覽',detailTab='總覽',reviewQuery='',revLang='',revPage=0,requestCounter=0;const cache=new Map();
function route(){return location.hash.slice(1)||'home'}function go(p){if(route()===p){render();return}location.hash=p}
function toggle(k,id){if(!get(id))return;if(state[k].includes(id))state[k]=state[k].filter(x=>x!==id);else{if(k==='compare'&&state[k].length>=4){alert('最多比較四間住宿');return}state[k].push(id)}save();if(route()==='home'){if($('count'))$('count').textContent=state.compare.length;refreshHome()}else render()}
function choose(id,p){let h=get(id);if(!h)return;state.selected=id;state.recent=[displayName(h),...state.recent.filter(x=>x!==displayName(h))].slice(0,20);reviewQuery='';revLang='';revPage=0;save();if(p)go(p);else if(route()==='home')refreshHome(true);else render()}
function google(h){return h.google_maps_url||'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(h.hotel_name+' '+h.city)}
function displayName(h){return h.hotel_name_zh||h.hotel_name}
function actions(h,detail=false,homeCard=false){let id=h.hotel_id;return `<div class="hotel-actions ${detail?'detail-actions':''}">${detail?'':`<button class="primary wide" onclick="${homeCard?"choose('"+id+"');showHomeHotel()":"choose('"+id+"','explore')"}">${homeCard?'查看住宿分析':'查看詳情'}</button>`}<button class="secondary" aria-pressed="${state.fav.includes(id)}" onclick="toggle('fav','${id}')">${state.fav.includes(id)?'♥ 已收藏':'♡ 收藏'}</button><button class="secondary" aria-pressed="${state.compare.includes(id)}" onclick="toggle('compare','${id}')">${state.compare.includes(id)?'移除比較':'加入比較'}</button></div>`}
function photoCredit(h){if(!h.image||!h.photo_credit)return '';let c=h.photo_credit;return `<div class="photo-credit"><a href="${esc(c.source_url)}" target="_blank" rel="noopener noreferrer">照片：${esc(c.author)}／原圖</a> · <a href="${esc(c.license_url)}" target="_blank" rel="noopener noreferrer">${esc(c.license)}</a><span>｜已縮小及壓縮</span></div>`}
function clusterInfo(h){let c=h.cluster_model;if(!c)return '';return `<details class="cluster-info"><summary>分群研究資訊</summary><p>採用多語言 MiniLM 384 維向量及平均連結階層式分群，各住宿獨立分析</p><div class="mini-stats"><div><b>${fmt(c.clusters)}</b>群集</div><div><b>${fmt(c.singletons)}</b>單片段群集</div><div><b>${c.silhouette.toFixed(3)}</b>輪廓係數</div></div><p class="muted">正式核定距離門檻 ${c.threshold}，群內語意仍須複核｜輪廓係數不是情緒分類準確率</p></details>`}
function tile(h,select=false){return `<article class="tile hotel-card"><div class="hotel-photo">${h.image?`<img src="${esc(h.image)}" alt="${esc(displayName(h))}">`:'<div class="photo-placeholder"><img class="hotel-fallback-art" src="assets/illustrations/B01_urban_hotel.png" alt="旅宿類型示意插畫"><span>住宿示意｜非實景照片</span></div>'}</div>${photoCredit(h)}<div class="hotel-info"><h3>${esc(displayName(h))}</h3><p class="hotel-en">${esc(h.hotel_name_en)}</p><p class="hotel-meta">${esc(h.city)}・${esc(h.district)}</p><p class="hotel-review-count"><b>${fmt(h.review_count)}</b> 則有效評論</p></div>${actions(h,false,select&&route()==='home')}</article>`}
function empty(n,t){return '<div class="empty"><img src="'+img(n)+'" alt=""><h3>'+t+'</h3><button onclick="go(\'home\')">開始探索</button></div>'}
function filters(){let q=search.trim().toLowerCase();return hotels.filter(h=>(!q||[h.hotel_name,h.hotel_name_zh,h.hotel_name_en,h.city,h.district,h.address].some(x=>String(x||'').toLowerCase().includes(q)))&&(!city||h.city===city)&&(!area||h.district===area)&&(!type||h.accommodation_type===type))}
function opts(vals,v){return '<option value="">全部</option>'+[...new Set(vals)].map(x=>'<option '+(x===v?'selected':'')+' value="'+esc(x)+'">'+esc(x)+'</option>').join('')}
function searchUpdate(){search=$('q').value;city=$('city').value;area=$('area').value;type=$('type').value;showResults()}
function showResults(){let hs=filters();$('match-count').textContent=fmt(hs.length)+' 間住宿';$('results').innerHTML=hs.map(h=>tile(h,true)).join('');if($('search-btn'))$('search-btn').disabled=!hs.length;syncMap()}
function searchSubmit(){searchUpdate();if(search.trim()&&filters().length){state.recent=[search.trim(),...state.recent.filter(x=>x!==search.trim())].slice(0,20);save();render()}}
function recent(i){search=state.recent[i]||'';render()}
function searchBox(){return `<section class="panel search-panel" id="search-panel"><div id="search-controls"><h2>搜尋住宿</h2><div class="filter-row"><label>縣市<select id="city" onchange="filterUpdate(true)">${opts(hotels.map(h=>h.city),city)}</select></label><label>行政區<select id="area" onchange="filterUpdate()">${opts(districtOptions(),area)}</select></label><label>住宿類型<select id="type" onchange="filterUpdate()">${opts(hotels.map(h=>h.accommodation_type),type)}</select></label><button class="secondary clear-filter" onclick="clearFilters()">清空篩選</button></div><form class="search-row" onsubmit="event.preventDefault();searchSubmit()"><label class="search-field">住宿名稱<input class="search" id="q" list="names" placeholder="輸入中文或英文住宿名稱" value="${esc(search)}" oninput="searchUpdate()"></label><datalist id="names">${hotels.flatMap(h=>[h.hotel_name_zh,h.hotel_name_en]).filter(Boolean).map(n=>'<option value="'+esc(n)+'">').join('')}</datalist><button class="primary" id="search-btn" type="submit" ${filters().length?'':'disabled'}>搜尋</button><button type="button" class="secondary" onclick="clearQuery()">清空</button></form><p class="muted">目前研究資料涵蓋臺北市住宿｜住宿細分類待複核</p></div>${state.recent.length?`<div class="recent-row"><span>最近搜尋</span>${state.recent.map((x,i)=>`<span class="recent-item"><button onclick="recent(${i})">${esc(x)}</button><button aria-label="刪除紀錄" onclick="state.recent.splice(${i},1);save();render()">×</button></span>`).join('')}<button class="secondary" onclick="state.recent=[];save();render()">清除全部</button></div>`:''}<p class="result-count" id="match-count">${fmt(filters().length)} 間住宿</p><div class="grid hotel-results" id="results">${filters().map(h=>tile(h,true)).join('')}</div></section>`}
function districtOptions(){return hotels.filter(h=>!city||h.city===city).map(h=>h.district).sort((a,b)=>a.localeCompare(b,'zh-Hant'))}
function filterUpdate(resetArea=false){city=$('city').value;area=resetArea?'':$('area').value;type=$('type').value;search=$('q').value;render()}
function clearFilters(){city=area=type='';render()}
function clearQuery(){search='';render()}
function showHomeHotel(){if(route()==='home')$('home-hotel')?.scrollIntoView?.({behavior:'smooth',block:'start'})}
function stats(h){return `<div class="mini-stats hotel-review-stats"><div><b>${fmt(h.review_count)}</b><span>有效評論</span></div><div><b>${fmt(h.chunk_count)}</b><span>評論片段</span></div><div><b>${fmt(h.classified_chunk_count)}</b><span>已辨識面向的片段</span></div></div><div class="data-info"><p><strong>評論來源：</strong>${Object.entries(h.sources).map(([s,n])=>esc(s)+' '+fmt(n)+' 則').join('、')}</p><p><strong>評論語言：</strong>${Object.entries(h.languages).map(([s,n])=>esc(languageName(s))+' '+fmt(n)+' 則').join('、')}</p><p class="muted">語言由資料前處理的簡易規則辨識，不代表旅客國籍</p><p><strong>評論涵蓋期間：</strong>${h.review_period.join(' 至 ')}</p></div>`}
function languageName(s){return ({en:'英文',zh:'中文或中英混合',other:'其他／未能辨識',unknown:'未能辨識'})[s]||s}
function chart(rows){return '<p class="notice analysis-note">規則式面向統計｜以獨立評論計數，未判定不等於中立</p><div class="line legend">'+Object.entries(labels).map(([k,v])=>'<span><i style="background:'+colors[k]+'"></i>'+v+'</span>').join('')+'</div>'+rows.map(a=>{let n=a.discussion_review_count;return '<div class="chartrow"><div class="line"><strong>'+esc(a.level==='aspect'?a.aspect:a.sub_aspect)+'</strong><small>'+fmt(n)+' 則有面向標註的評論</small></div><div class="stackbar">'+Object.keys(labels).map(k=>n?'<i style="width:'+a[k+'_review_count']/n*100+'%;background:'+colors[k]+'" title="'+labels[k]+' '+a[k+'_review_count']+'"></i>':'').join('')+'</div><small>'+Object.entries(labels).map(([k,v])=>v+' '+fmt(a[k+'_review_count'])).join('｜')+'</small></div>'}).join('')}
function tabs(items,val,fn){return '<div class="line tabs">'+items.map(t=>'<button class="'+(t===val?'selected-tab':'alt')+'" onclick="'+fn+'(\''+t+'\')">'+t+'</button>').join('')+'</div>'}
function setHomeTab(t){homeTab=t;refreshHome(false)}function setDetailTab(t){detailTab=t;reviewPageReset();render()}function reviewPageReset(){revPage=0}
function hotelIntro(h){let id=h.hotel_id,detail=route()==='explore';return `<div class="hotel-hero"><div class="hotel-photo-wrap"><div class="hotel-hero-photo">${h.image?`<img src="${esc(h.image)}" alt="${esc(displayName(h))}">`:'<div class="photo-placeholder"><img class="hotel-fallback-art" src="assets/illustrations/B01_urban_hotel.png" alt="旅宿類型示意插畫"><span>住宿示意｜非實景照片</span></div>'}</div>${photoCredit(h)}</div><div class="hotel-hero-content"><h2>${esc(displayName(h))}</h2><p class="hotel-en">${esc(h.hotel_name_en)}</p><p>${esc(h.city)}・${esc(h.district)}・${esc(h.accommodation_type)}</p><p>${esc(h.address)}</p><div class="external-actions"><a class="buttonlink" target="_blank" rel="noopener noreferrer" href="${esc(google(h))}">Google Maps ↗</a>${h.website_url&&/^https?:\/\//.test(h.website_url)?`<a class="buttonlink" target="_blank" rel="noopener noreferrer" href="${esc(h.website_url)}">住宿官網 ↗</a>`:''}</div><div class="main-hotel-actions"><button class="primary" onclick="openAI('${id}')">查詢評論</button>${detail?'':`<button class="primary" onclick="choose('${id}','explore')">查看詳情</button>`}</div>${actions(h,true)}</div></div>`}
function quick(h){return '<h2>評論智慧查詢</h2><p class="muted">選擇住宿，輸入交通、早餐、清潔等主題，查找既有正反觀點與證據</p>'+(!h?'<p>請先選擇住宿</p>':'<form class="quick-query-form" onsubmit="event.preventDefault();openAI(\''+h.hotel_id+'\',$(&quot;quick-q&quot;).value)"><input id="quick-q" placeholder="例如：交通方便嗎、早餐評價如何"><button class="alt">查詢評論</button></form>')}
function homeDetail(){let h=selected();return h?hotelIntro(h)+'<button class="secondary reset-hotel" onclick="clearSelection()">返回住宿探索</button>':'<div class="empty small-empty"><img src="'+img(20)+'" alt=""><div><h3>尚未選擇住宿</h3><p>點選地圖標記或搜尋住宿，即可查看評論分析</p></div></div>'}
// V0.8: additional research data within existing panels and tabs; no layout changes
function candidateEvidence(list){if(PUBLIC)return list.length?'<p class="muted">僅展示引用索引，完整原文不公開</p>'+list.map(e=>'<p><small>'+esc(e.review_id)+' / '+esc(e.chunk_id)+'</small></p>').join(''):'<p>此方向沒有候選證據</p>';return list.length?list.map(e=>'<details><summary>'+esc(e.review_id)+' / '+esc(e.chunk_id)+'</summary><p>'+esc(e.chunk_text)+'</p><small>原文證據：'+esc(e.source_spans.map(x=>x.text).join('；'))+'</small></details>').join(''):'<p class="muted">此方向沒有候選證據</p>'}
function candidatePanel(d,tab){
 const a=d.candidate_analysis;if(!a||a.status!=='provisional_unvalidated')return '<p>尚無候選分析資料</p>';
 const note='<p class="notice analysis-note"><strong>判讀說明：</strong>以下為規則辨識的正反觀點，並非已確認的實質爭議</p><p class="muted">以下以同一住宿、同一子面向的不同評論計數，正負意見各自去重，混合、中立與未判定另計，不代表飯店品質排名</p>';
 if(tab==='爭議'){const gs=a.groups.filter(g=>g.candidate);return note+'<h3 class="analysis-heading">'+fmt(gs.length)+' 組正反觀點（爭議候選）</h3>'+(gs.length?gs.map(g=>'<details class="tile controversy-tile"><summary><strong class="topic-heading">'+esc(g.sub_aspect)+'</strong><span class="sent-pos">正向 '+fmt(g.positive_review_count)+' 則</span><span class="sent-neg">負向 '+fmt(g.negative_review_count)+' 則</span></summary><p class="muted">候選判定：同一子面向有不同旅客的正負評論，可展開比較實際情境</p><div class="analysis-columns"><div><h4 class="sent-pos">正向評論證據</h4>'+candidateEvidence(g.positive_evidence)+'</div><div><h4 class="sent-neg">負向評論證據</h4>'+candidateEvidence(g.negative_evidence)+'</div></div></details>').join(''):'<p>目前沒有符合候選門檻的子面向</p>')}
 return summaryPanel(d)

}
// V0.9 – original model claims & citations; counts distinguish group and actual citation
const uiText=t=>esc(String(t??'').replace(/[。]+$/u,''));
function summaryPanel(d){
 const a=d.generated_summary;if(!a)return '<p>尚無生成式摘要</p>';
 const opinions=a.groups.flatMap(g=>g.opinions.map(o=>({...o,sub_aspect:g.sub_aspect})));
 const side=(polarity,title)=>'<div class="opinion-column '+polarity+'"><h3>'+title+'</h3>'+opinions.filter(o=>o.polarity===polarity).sort((a,b)=>b.group_rule_review_count-a.group_rule_review_count).map(o=>'<article class="tile opinion-tile"><h4 class="topic-heading">'+esc(o.sub_aspect)+'</h4><p>'+uiText(o.claim)+'</p><p class="muted">規則群組 '+fmt(o.group_rule_review_count)+' 則獨立評論｜引用 '+fmt(o.supporting_cited_review_count)+' 則獨立評論</p><small>'+ (o.generation_method==='source_evidence_fallback'?'原文證據備援（非 AI 生成）':'Gemini 3.1 Flash-Lite 生成')+'</small><details><summary>查看引用證據</summary>'+candidateEvidence(o.evidence)+'</details></article>').join('')+'</div>';
 const grouped={positive:[],negative:[]};
 for(const item of String(a.overall_summary||'').split(/；(?=(?:優點|缺點)：)/u)){
   const m=item.match(/^(優點|缺點)：([\s\S]+)$/u);if(m)grouped[m[1]==='優點'?'positive':'negative'].push(m[2].trim().replace(/[。；]+$/u,''));
 }
 const overview=(polarity,title)=>'<section class="overall-polarity '+polarity+'"><h4>'+title+'</h4><p>'+ (grouped[polarity].length?grouped[polarity].map(uiText).join('；'):'尚無此類摘要')+'</p></section>';
 return '<h3 class="overall-summary-heading">整體評論摘要</h3><div class="summary-pair">'+overview('positive','優點')+overview('negative','缺點')+'</div><p class="muted summary-source">以上為既有觀點摘要整理，非重新生成</p><div class="analysis-columns opinion-groups">'+side('positive','正向觀點')+side('negative','負向觀點')+'</div>';
}
function caseDetails(r,button=true){
 const warn=r.known_issue?'<p class="notice"><strong>已知失敗案例：</strong>'+uiText(r.known_issue.note)+'</p>':'';
 const refs=new Set(r.citations.map(e=>e.chunk_id));
 return warn+'<p class="muted">B 版固定樣本（該飯店 15 則評論）｜Gemini 3.1 Flash-Lite 預先生成｜非即時問答</p><div class="bubble"><strong>'+ (PUBLIC?'原回答內容改寫（保留錯誤）':'原始模型回答')+'</strong><p>'+uiText(r.answer)+'</p></div><p class="muted">初步語意檢查（非正式評分）：'+uiText(r.review_note)+'</p><p class="muted">預期證據人工確認：'+(r.expected_evidence_confirmed?'已確認':'待確認')+'｜回答人工評分：'+esc(r.human_score)+'／'+esc(r.human_score_max)+'（非盲標）</p><p class="muted">人工複核：'+uiText(r.human_review_note)+'</p><details><summary>查看 Top-5 及引用證據</summary>'+r.context.map(e=>'<div class="bubble"><small>'+fmt(e.rank)+'｜'+esc(e.review_id)+' / '+esc(e.chunk_id)+'｜相似度 '+esc(e.score)+(refs.has(e.chunk_id)?'｜回答引用':'｜未引用')+'</small><p>'+(PUBLIC?'原始片段不公開':esc(e.text))+'</p></div>').join('')+'</details>'+(r.known_issue?'<details><summary>人工確認的漏檢證據（不在原 Top-5）</summary><p>'+(PUBLIC?'負向歷史評論證據未進入原 Top-5，原文不公開':esc(r.known_issue.missed_evidence.text))+'</p><small>'+esc(r.known_issue.missed_evidence.review_id)+' / '+esc(r.known_issue.missed_evidence.chunk_id)+'</small></details>':'')+(button?'<button class="secondary" onclick="useRecordedCase(\''+r.hotel_id+'\',\''+r.qa_id+'\')">加入我的查詢紀錄</button>':'');
}
async function useRecordedCase(id,qid){
 const page=route(),chat=page==='ai'?current()?.id:null;
 if(page==='ai'?(current()?.hotels?.length!==1||current().hotels[0]!==id):state.selected!==id)return;
 try{const d=await hotelData(id);if(route()!==page||(page==='ai'?current()?.id!==chat:state.selected!==id))return;const r=d.rag_cases.cases.find(x=>x.qa_id===qid);if(!r)return;
 const c=page==='ai'?current():newChat([id]);if(!c||c.hotels.length!==1||c.hotels[0]!==id)return;
 if(!c.messages.length&&c.title==='新查詢')c.title=r.question.slice(0,22);
 c.messages.push({role:'user',text:r.question},{role:'recorded',text:r.answer,case_id:r.qa_id,hotel_id:id,notice:r.known_issue?r.known_issue.note:'預先生成的 B 版研究案例｜已完成人工評分（非盲標）'});
 save();go('ai')
 }catch(e){alert('無法讀取案例，請確認本機 HTTP 預覽')}
}
function renderMessage(m,c){if(m.role==='status'&&String(m.text).includes('即時 RAG 尚未串接'))return '<div class="bubble status">此題為舊版紀錄，可重新輸入主題查詢</div>';if(m.role==='lookup')return lookupMessage(m,c);if(m.role==='recorded'&&c.hotels.length===1&&m.hotel_id===c.hotels[0])return '<div class="bubble"><p class="notice">'+uiText(m.notice)+'</p><p>'+uiText(m.text)+'</p><small>'+(PUBLIC?'研究案例內容改寫 ':'預先生成案例 ')+esc(m.case_id)+'｜非即時問答；'+(PUBLIC?'引用索引見上方研究案例':'完整證據見上方研究案例')+'</small></div>';return '<div class="bubble '+esc(m.role)+'">'+esc(m.text)+'</div>'}
function retrievalPanel(d){const a=d.retrieval_examples;if(!a||a.status!=='pre_executed_semantic_retrieval_not_generated_answer')return '<p>目前沒有相關評論範例</p>';
 const cases=d.rag_cases?.cases||[];const recorded=cases.length?'<h3>RAG 預先生成研究案例</h3><p class="notice">'+(cases.length?'以下為實際生成的 B 版固定樣本案例，不是即時問答｜'+(PUBLIC?'原回答以改寫呈現，12 題已完成人評（非盲標）':'原始答案保留，12 題已完成人評（非盲標）')+'':'')+'</p>'+cases.map(r=>'<details class="tile"><summary>'+esc(r.qa_id)+'｜'+esc(r.question)+'</summary>'+caseDetails(r)+'</details>').join(''):'';
 return recorded+'<details class="tile"><summary>相關評論搜尋範例</summary><p class="notice retrieval-help">選擇下方問題，看研究時找出的最多 5 筆意思相近的評論片段。片段按相似程度排列，供你參考，不是即時產生的答案，也不保證每筆都能直接回答問題</p>'+a.cases.map(r=>'<details><summary>'+esc(r.question)+'</summary>'+r.context.map((e,i)=>'<div class="bubble retrieval-hit"><p><strong>第 '+fmt(i+1)+' 筆相關片段</strong></p><p>'+(PUBLIC?'公開版保留評論來源索引，原文僅供組內研究':esc(e.chunk_text))+'</p><small>'+esc(e.review_id)+' / '+esc(e.chunk_id)+'｜語意相似度（非正確率） '+esc(e.score)+'</small></div>').join('')+'</details>').join('')+'</details>'
}
async function loadCandidatePanels(){
 const p=route(),h=selected(),c=p==='ai'?current():null;
 const id=p==='ai'?(c?.hotels?.length===1?c.hotels[0]:null):h?.hotel_id;
 if(!id)return;
 const tab=p==='home'?homeTab:detailTab;
 const jobs=[];
 if((p==='home'||p==='explore')&&['優缺點','爭議'].includes(tab))jobs.push([p==='home'?'home-candidate-content':'detail-content',d=>candidatePanel(d,tab)]);
 if(p==='home'||p==='ai')jobs.push([p==='home'?'home-retrieval-example':'ai-retrieval-example',retrievalPanel]);
 if(!jobs.length)return;
 const targets=jobs.map(([key,fn])=>[key,$(key),fn]);
 const valid=()=>route()===p&&(p==='ai'?current()?.id===c?.id&&current()?.hotels?.length===1&&current().hotels[0]===id:state.selected===id&&(p==='home'?homeTab:detailTab)===tab);
 try{const d=await hotelData(id);if(!valid())return;for(const [key,node,fn] of targets)if(node&&$(key)===node)node.innerHTML=fn(d)}
 catch(e){if(valid())for(const [key,node] of targets)if(node&&$(key)===node)node.textContent='資料讀取失敗，請確認本機 HTTP 預覽'}
}
function homeAnalysis(){let h=selected();return `<section class="panel"><h2>旅客評論分析</h2>${h?stats(h)+tabs(['總覽','優缺點','爭議'],homeTab,'setHomeTab')+(homeTab==='總覽'?'<div class="analysis-tab-content">'+chart(h.aspects)+'</div>':'<div id="home-candidate-content" class="analysis-tab-content"><p>載入住宿分析中</p></div>'):'<p>尚未選擇住宿</p>'}</section><section class="panel" id="home-ai">${quick(h)}${h?'<div id="home-retrieval-example"></div>':''}</section>`}
function home(){let h=selected();return `<section class="homepage-hero" id="home-intro"><div class="hero-title"><h1>讓住宿選擇，更有依據</h1><button class="guide-open secondary" onclick="startTour()">使用導覽</button></div><p class="hero-subtitle">透過真實旅客評論，掌握住宿優缺點、不同觀點與你最在意的細節</p><div class="mini-stats homepage-stats" id="home-stats">${[[catalog.totals.hotels,'納入臺北市住宿','間'],[catalog.totals.reviews,'有效評論','則'],[catalog.totals.chunks,'評論片段','筆']].map(([n,t,u])=>`<div><div class="stat-value"><b data-count="${n}">${fmt(n)}</b><span>${u}</span></div><span>${t}</span></div>`).join('')}</div></section><section class="panel map-section" id="map-slot"><h2>台北住宿探索</h2><iframe id="hotel-map" title="台北住宿互動地圖" src="map/index.html" onload="syncMap(true)"></iframe><p class="muted map-disclaimer">手繪地圖為風格化示意，住宿標記依資料組提供座標定位｜目前實際納入臺北市 20 間住宿</p></section>${searchBox()}<section class="panel" id="home-hotel"><h2>住宿資訊</h2><div id="home-hotel-content">${homeDetail()}</div></section><div class="split" id="home-analysis">${homeAnalysis()}</div>`}
function syncMap(focus=false){const frame=$('hotel-map');if(frame?.contentWindow){frame.contentWindow.postMessage({source:'reviewlens-main',type:'sync',ids:filters().map(h=>h.hotel_id),favorites:state.fav,selected:state.selected,focus},location.origin)}}
function refreshHome(focus=false){if(route()!=='home')return;const d=$('home-hotel-content'),a=$('home-analysis');if(d)d.innerHTML=homeDetail();if(a)a.innerHTML=homeAnalysis();showResults();syncMap(focus);loadCandidatePanels()}
function clearSelection(){state.selected=null;save();refreshHome()}
function mapSelect(id,scroll=false){let h=get(id);if(!h)return;state.selected=id;state.recent=[displayName(h),...state.recent.filter(x=>x!==displayName(h))].slice(0,20);reviewQuery='';revLang='';revPage=0;save();refreshHome(false);if(scroll)showHomeHotel()}
window.addEventListener('message',e=>{let frame=$('hotel-map');if(!frame||e.source!==frame.contentWindow||e.origin!==location.origin||e.data?.source!=='reviewlens-map')return;let d=e.data;if(d.type==='ready')syncMap(true);else if(d.type==='select')mapSelect(d.id);else if(d.type==='analysis')mapSelect(d.id,true);else if(d.type==='favorite'&&get(d.id)){state.fav=state.fav.includes(d.id)?state.fav.filter(x=>x!==d.id):[...state.fav,d.id];save();refreshHome()}});
async function hotelData(id){if(!get(id))throw Error('unknown hotel');if(!cache.has(id)){let p=fetch('data/hotels/'+id+'.json').then(r=>{if(!r.ok)throw Error('load failed');return r.json()}).then(x=>{if(x.hotel_id!==id||x.reviews.some(r=>r.hotel_id!==id)||x.evidence.some(r=>r.hotel_id!==id)||x.candidate_analysis?.groups?.some(g=>g.hotel_id!==id||[...g.positive_evidence,...g.negative_evidence].some(e=>e.hotel_id!==id))||x.retrieval_examples?.cases?.some(r=>r.hotel_id!==id||r.context.some(e=>e.hotel_id!==id))||x.generated_summary?.hotel_id!==id||x.generated_summary.groups.some(g=>g.opinions.some(o=>o.evidence.some(e=>e.hotel_id!==id)))||x.rag_cases?.hotel_id!==id||x.rag_cases.cases.some(r=>r.hotel_id!==id||[...r.context,...r.citations].some(e=>e.hotel_id!==id)||r.known_issue&&r.known_issue.missed_evidence.hotel_id!==id))throw Error('hotel isolation');return x}).catch(e=>{cache.delete(id);throw e});cache.set(id,p)}return cache.get(id)}
function explore(){let h=selected();return '<h1>飯店探索</h1>'+(!h?searchBox():'<div class="line"><button onclick="state.selected=null;save();render()">返回住宿清單</button></div><section class="panel">'+hotelIntro(h)+stats(h)+clusterInfo(h)+'</section><section class="panel">'+tabs(['總覽','面向分析','優缺點','爭議','原始評論'],detailTab,'setDetailTab')+'<div id="detail-content" class="analysis-tab-content">'+(detailTab==='總覽'?chart(h.aspects):detailTab==='優缺點'||detailTab==='爭議'?'<p>載入住宿分析中</p>':'<p>載入住宿資料中</p>')+'</div></section>')}
function evidenceList(d){if(PUBLIC)return '<p class="muted">完整評論原文僅供組內研究；公開版可查閱彙整分析與引用索引</p>';return '<h3>候選評論證據（未人工驗證）</h3><p class="muted">僅供研究檢查，不代表正式摘要或爭議判定</p>'+d.evidence.slice(0,18).map(r=>'<details class="tile"><summary>'+esc(r.sub_aspect)+'｜'+esc(labels[r.sentiment.toLowerCase()])+'</summary><p>'+esc(r.evidence_text)+'</p><small>'+esc(r.review_id)+' / '+esc(r.chunk_id)+(r.cluster_id?' / 群集 '+esc(r.cluster_id):'')+'</small></details>').join('')}
function reviewList(d){if(PUBLIC)return '<h3>評論資料來源</h3><p>公開版不提供完整原始評論或批次下載，仍可在優缺點、爭議及問答案例查看證據索引</p><p><a href="https://doi.org/10.17632/z47pkh4x95.1" target="_blank" rel="noopener noreferrer">Mendeley Data 原始資料集 ↗</a></p>';let q=reviewQuery.trim().toLowerCase(),rows=d.reviews.filter(r=>(!q||r.review_text.toLowerCase().includes(q))&&(!revLang||revLang===r.language)),n=Math.max(1,Math.ceil(rows.length/20));revPage=Math.min(revPage,n-1);return '<div class="line"><input id="review-q" placeholder="搜尋原始評論" value="'+esc(reviewQuery)+'" oninput="reviewQuery=this.value;revPage=0;refreshReviews()"><label>語言 <select onchange="revLang=this.value;revPage=0;refreshReviews()">'+'<option value=>全部</option>'+[...new Set(d.reviews.map(x=>x.language))].map(x=>'<option value="'+esc(x)+'" '+(x===revLang?'selected':'')+'>'+esc(languageName(x))+'</option>').join('')+'</select></label></div><div id="review-list">'+reviewRows(rows,n)+'</div>'}
function reviewRows(rows,n){return '<p>'+fmt(rows.length)+' 則評論｜第 '+(revPage+1)+' / '+n+' 頁</p>'+rows.slice(revPage*20,revPage*20+20).map(r=>'<article class="tile"><small>'+esc(r.source)+'・'+esc(r.review_time)+'・'+esc(languageName(r.language))+'｜'+esc(r.review_id)+'</small><p>'+esc(r.review_text)+'</p></article>').join('')+'<div class="line"><button '+(!revPage?'disabled':'')+' onclick="revPage--;refreshReviews()">上一頁</button><button '+(revPage>=n-1?'disabled':'')+' onclick="revPage++;refreshReviews()">下一頁</button></div>'}
async function refreshReviews(){let id=state.selected,d=await hotelData(id);if(id!==state.selected||!$('review-list'))return;let q=reviewQuery.toLowerCase(),rows=d.reviews.filter(r=>(!q||r.review_text.toLowerCase().includes(q))&&(!revLang||r.language===revLang));$('review-list').innerHTML=reviewRows(rows,Math.max(1,Math.ceil(rows.length/20)))}
async function loadDetail(){let h=selected(),tab=detailTab,token=++requestCounter;if(!h||!['面向分析','原始評論'].includes(tab))return;try{let d=await hotelData(h.hotel_id);if(token!==requestCounter||route()!=='explore'||state.selected!==h.hotel_id||detailTab!==tab)return;$('detail-content').innerHTML=tab==='面向分析'?chart(d.sub_aspects)+evidenceList(d):reviewList(d)}catch(e){if(token===requestCounter&&$('detail-content'))$('detail-content').textContent='資料讀取失敗，請透過本機 HTTP 預覽方式開啟'}}
function newChat(scope=state.selected?[state.selected]:[]){let c={id:Date.now().toString()+Math.random().toString(36).slice(2,6),title:'新查詢',hotels:[...scope],messages:[]};state.chats.unshift(c);state.chat=c.id;save();return c}
function openAI(id,q=''){if(!get(id))return;state.selected=id;let c=newChat([id]);if(q.trim())addQuestion(c,q.trim());save();go('ai')}
const queryTopics=[
 ['交通與可達性',/交通|捷運|車站|接駁|公車|步行|機場|transport|station|shuttle|mrt|walk/i],
 ['位置與周邊機能',/位置|地點|周邊|附近|地理|便利商店|location|nearby/i],
 ['房間與公共區清潔',/清潔|衛生|乾淨|髒|蟲|clean|hygiene|dirty/i],
 ['員工態度與協助',/員工|服務|態度|友善|staff|service/i],
 ['入住退房與回應',/入住|退房|櫃檯|check.in|check.out|reception/i],
 ['設施維護與新舊',/老舊|翻新|維護|故障|dated|old|maintenance/i],
 ['衛浴設備',/衛浴|浴室|熱水|淋浴|bathroom|shower/i],
 ['房內與公共設施',/設施|設備|泳池|溫泉|健身|wifi|wi-fi|pool|facility|hot spring/i],
 ['隔音與室內外噪音',/隔音|噪音|安靜|吵|noise|quiet|soundproof/i],
 ['早餐品質與選擇',/早餐|breakfast/i],
 ['餐飲品質與選擇',/餐飲|餐廳|美食|晚餐|午餐|restaurant|food|dinner/i],
 ['房間空間與配置',/房間大小|客房大小|空間|寬敞|狹小|room size|spacious/i],
 ['床鋪與睡眠舒適',/床|睡眠|枕頭|bed|sleep|pillow/i],
 ['景觀與採光',/景觀|窗|採光|夜景|view|window/i],
 ['價格與價值感',/價格|房價|性價比|划算|貴|price|value|expensive/i]];
function queryMatches(q,groups){
 // Do not infer specific policies, availability or precise details from broad topic labels
 if(/寵物|托育|托兒|停車|機場接送|輪椅|無障礙|取消|預訂|訂房|即時房價|pet|childcare|parking|airport transfer|wheelchair|cancel|booking/i.test(q))return [];
 let topics=queryTopics.filter(([,re])=>re.test(q)).map(([t])=>t);
 return groups.filter(g=>topics.includes(g.sub_aspect)||q.includes(g.sub_aspect)||q.includes(g.aspect));
}
async function answerFromAnalysis(c,q,pending){
 try{
  const results=await Promise.all(c.hotels.map(async id=>{
   let d=await hotelData(id),exact=d.rag_cases.cases.find(r=>r.question.trim()===q.trim());
   if(exact)return {hotel_id:id,case_id:exact.qa_id,answer:exact.answer,case_refs:exact.citations.map(e=>({review_id:e.review_id,chunk_id:e.chunk_id})),known_note:exact.known_issue?.note||''};
   const groups=queryMatches(q,d.generated_summary.groups);
   const findings=groups.slice(0,5).map(g=>({topic:g.sub_aspect,opinions:g.opinions.map(o=>({polarity:o.polarity,claim:o.claim,refs:o.evidence.map(e=>({review_id:e.review_id,chunk_id:e.chunk_id,...(!PUBLIC&&e.chunk_text?{excerpt:e.chunk_text}:{})}))}))}));
   return {hotel_id:id,findings};
  }));
  if(state.chats.includes(c)){pending.role='lookup';pending.results=results;pending.text='既有評論分析查詢';save();if(route()==='ai'&&current()===c)render()}
 }catch(e){if(state.chats.includes(c)){pending.role='status';pending.text='評論資料讀取失敗，請稍後重新查詢';save();if(route()==='ai'&&current()===c)render()}}
}
function addQuestion(c,q){if(!c.messages.length&&c.title==='新查詢')c.title=q.slice(0,22);const pending={role:'status',text:'查找評論觀點中'};c.messages.push({role:'user',text:q},pending);return answerFromAnalysis(c,q,pending)}
function send(){let c=current(),q=$('question').value.trim();if(!c||!q||!c.hotels.length)return;addQuestion(c,q);save();render()}
function lookupMessage(m,c){
 return '<div class="bubble"><strong>評論分析查詢結果</strong><p class="muted">依既有分析與證據搜尋，未重新生成 AI 回答</p>'+m.results.filter(r=>c.hotels.includes(r.hotel_id)).map(r=>'<section class="lookup-hotel"><h3>'+esc(displayName(get(r.hotel_id)))+'</h3>'+(r.case_id?'<p><strong>預先生成案例 '+esc(r.case_id)+'</strong></p><p>'+uiText(r.answer)+'</p>'+(r.known_note?'<p class="notice">'+uiText(r.known_note)+'</p>':'')+'<small>'+r.case_refs.map(e=>esc(e.review_id)+' / '+esc(e.chunk_id)).join('｜')+'</small>':r.findings.length?r.findings.map(g=>'<article class="tile opinion-tile"><h4 class="topic-heading">'+esc(g.topic)+'</h4>'+g.opinions.map(o=>'<p><strong class="'+(o.polarity==='positive'?'sent-pos':'sent-neg')+'">'+(o.polarity==='positive'?'正向':'負向')+'</strong> '+uiText(o.claim)+'</p><details><summary>查看引用索引</summary>'+o.refs.map(e=>'<p><small>'+esc(e.review_id)+' / '+esc(e.chunk_id)+'</small></p>'+(!PUBLIC&&e.excerpt?'<p>'+esc(e.excerpt)+'</p>':'')).join('')+'</details>').join('')+'</article>').join(''):'<p>目前既有分析沒有足夠的對應證據，無法回答此問題</p>')+'</section>').join('')+'</div>'
}
function rename(){let c=current();if(!c)return;let q=prompt('查詢名稱',c.title);if(q?.trim()){c.title=q.trim();save();render()}}
function delChat(){if(!confirm('刪除此查詢紀錄？'))return;state.chats=state.chats.filter(c=>c.id!==state.chat);state.chat=state.chats[0]?.id;save();render()}
function exportChat(){let c=current();if(!c)return;let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(c,null,2)],{type:'application/json'}));a.download='ReviewLens-chat.json';a.click();URL.revokeObjectURL(a.href)}
function selectChatHotel(id){if(!get(id))return;state.selected=id;newChat([id]);render()}
function compareChat(){if(!state.compare.includes(state.selected))state.selected=null;newChat(state.compare);current().title='住宿比較';save();go('ai')}
function ai(){let c=current();if(!c&&state.selected)c=newChat();if(c&&state.selected&&c.hotels.length===1&&c.hotels[0]!==state.selected&&!c.messages.length)c.hotels=[state.selected];return '<h1>評論智慧查詢</h1><div class="chat"><aside class="panel history"><h2>我的查詢紀錄</h2><p class="muted chat-help">為不同旅程或住宿建立獨立查詢，可隨時重新命名及查閱</p><button class="new-chat" onclick="newChat();render()">＋ 新增查詢</button>'+state.chats.map(x=>'<button onclick="state.chat=\''+x.id+'\';state.selected=current().hotels.length===1?current().hotels[0]:state.selected;save();render()">'+esc(x.title)+'</button>').join('')+'</aside><section class="panel"><p class="notice"><strong>使用方式</strong></p><p class="query-help">選擇住宿，輸入想了解的主題，例如交通、早餐、清潔或隔音，查看既有正反觀點與引用證據</p><p class="muted query-limit">此功能搜尋已完成的評論分析，不會即時生成新答案；若找不到對應主題，將提示資料不足｜記錄保存在此瀏覽器</p><label class="chat-hotel-picker">選擇住宿 <select onchange="if(this.value)selectChatHotel(this.value)"><option value="">選擇住宿</option>'+hotels.map(h=>'<option value="'+h.hotel_id+'">'+esc(displayName(h))+'</option>').join('')+'</select></label>'+(!c?'<div class="empty"><img src="'+img(22)+'" alt=""><h2>開始評論查詢</h2><p>先選擇住宿</p></div>':'<h2>'+esc(c.title)+'</h2><div class="line chat-actions"><button onclick="rename()">重新命名</button><button onclick="delChat()">刪除</button><button onclick="exportChat()">匯出</button></div><div class="chat-scope"><p><strong>目前查詢住宿：</strong>'+(c.hotels.map(id=>esc(get(id)?displayName(get(id)):'')).join('、')||'尚未選擇住宿')+'</p><p class="muted">切換住宿會建立新查詢，避免混用不同住宿的評論</p></div>'+'<div class="line query-input"><input id="question" class="search" placeholder="例如：交通方便嗎、早餐評價如何" onkeydown="if(event.key===\'Enter\')send()"><button '+(!c.hotels.length?'disabled':'')+' onclick="send()">查詢評論</button></div><div class="query-results">'+c.messages.map(m=>renderMessage(m,c)).join('')+'</div>'+(c.hotels.length===1?'<details class="tile query-research"><summary>查看研究實驗案例</summary><div id="ai-retrieval-example"></div></details>':''))+'</section></div>'}
function compare(){let hs=state.compare.map(get).filter(Boolean);return '<h1>住宿比較</h1><p>最多四間住宿｜目前 '+hs.length+' 間</p>'+(hs.length?'<div class="grid">'+hs.map(h=>tile(h)).join('')+'</div>':empty(21,'尚未加入比較'))+(hs.length>=2?'<section class="panel"><p class="notice">各面向以提及該面向的獨立評論為分母｜未判定表示情緒無法可靠辨識，不等於中立｜不同資料量及期間不宜直接排名</p><div class="scroll"><table><thead><tr><th>比較項目</th>'+hs.map(h=>'<th>'+esc(h.hotel_name)+'</th>').join('')+'</tr></thead><tbody>'+['有效評論','評論片段','來源','期間',...hs[0].aspects.map(a=>a.aspect),'優缺點／爭議'].map((t,i)=>'<tr><th>'+esc(t)+'</th>'+hs.map(h=>{let a=h.aspects.find(v=>v.aspect===t);return '<td>'+(i===0?fmt(h.review_count):i===1?fmt(h.chunk_count):i===2?Object.entries(h.sources).map(([k,v])=>esc(k)+' '+fmt(v)).join('<br>'):i===3?h.review_period.join(' 至 '):a?fmt(a.discussion_review_count)+' 則<br>'+Object.entries(labels).map(([k,v])=>'<span class="compare-sent '+(k==='positive'?'sent-pos':k==='negative'?'sent-neg':'')+'">'+v+' '+fmt(a[k+'_review_count'])+' 則（'+(a.discussion_review_count?(100*a[k+'_review_count']/a.discussion_review_count).toFixed(1):'0.0')+'%）</span>').join('<br>'):'<strong class="sent-pos">優點：</strong>'+(h.summary_highlights?.advantages||[]).map(uiText).join('；')+'<br>缺點：'+(h.summary_highlights?.disadvantages||[]).map(uiText).join('；')+'<br>正反觀點（爭議候選） '+fmt(h.candidate_controversy_count)+' 組')+'</td>'}).join('')+'</tr>').join('')+'</tbody></table></div><button onclick="compareChat()">查詢多間住宿評論</button></section>':'')}
function favorites(){return '<h1>我的收藏</h1><p>'+state.fav.length+' 間住宿</p>'+(state.fav.length?'<div class="grid">'+state.fav.map(get).filter(Boolean).map(h=>tile(h)).join('')+'</div>':empty(19,'尚無收藏'))}
function research(){return '<h1>關於研究</h1><section class="panel"><h2>研究目的</h2><p>透過自然語言處理及評論分析，呈現住宿評論中的多元觀點</p><h2>照片來源</h2><p>7 間住宿照片採用附有作者及授權標示的 Wikimedia Commons 素材，其他 13 間使用品牌住宿示意插畫，並非實景照片</p>'+hotels.filter(h=>h.photo_credit).map(h=>'<details class="photo-credit-full"><summary>'+esc(displayName(h))+'</summary><p>'+esc(h.photo_credit.attribution)+'</p>'+photoCredit(h)+'</details>').join('')+'<h2>資料範圍</h2><p>Mendeley Data 的 Agoda 與 Trip.com 臺北觀光飯店評論，清理去重後納入 20 間、16,526 則評論、58,398 筆評論片段，每間至少 300 則有效評論</p><p>本批資料未涵蓋新北市；住宿位置依資料組提供座標呈現，手繪底圖為示意，地址與連結待複核</p><h2>方法與限制</h2><p>多語言 MiniLM 向量（384 維）及各飯店平均連結階層式分群已完成對接，距離門檻 0.45 已由蘇核定（2026/12/27）｜20 間住宿共 14,169 群，其中 7,491 群僅一個評論片段；各飯店平均輪廓係數約 0.133，群間分離有限</p><p>8 面向、15 子面向；37,920／58,398 片段至少辨識一個面向（64.93%）；77,562 標註列中 49,616 未判定（63.97%）｜300 組飯店子面向中有 265 組爭議候選，非正式 E03 評估</p><p>全站摘要：563 筆 Gemini 生成觀點、1 筆原文備援、1,459 筆來源引用；B 版 3 店各 15 則，共 45 則評論、105 片段、15 則人工抽查｜12 題 RAG 原始回答、60 筆 Top-5 片段、35 筆引用，非即時生成</p><h2>實驗結果與限制</h2><p>全站摘要已核對引用來源，未逐筆人工驗證語意；爭議候選依規則辨識同一子面向正負評論，不能視為已驗證的實質爭議。評論查詢是既有面向摘要的主題搜尋，非即時 RAG；無對應資訊不代表飯店沒有該服務</p><p>15 則非盲標人工抽查診斷：主要面向 F1 90.91%、子面向 78.69%、情緒集合 51.43%、子面向×情緒 41.79%</p><p>E01 六份實際 Gemini 摘要共 31 項主張，10 項人工複核、21 項 AI 初評：S0／S1 完全引用支持 62.50%／73.33%，面向涵蓋 66.67%／80.95%；共同 Gemini 設定於 12/28 事後核定（書具名回報全組同意，非逐人簽名）</p><p>E02：原關鍵字／新增雙語關鍵字／語意檢索 P@5 分別 0%／42.22%／35.56%，Hit@5 0%／100%／100%；9 題有已列直接證據（30 筆），分母 45；3 題資訊不足另列｜已知證據微平均 Recall@5 為 0%／63.33%／53.33%，非完整相關性真值；蘇獨立排名與既有 Top-5 一致 60/60，石為回放；雙語基準為事後新增，不代表全面更優｜固定 24 筆人審完成，初判與 AI 一致 19/24（79.17%）；Q02 裁決後 20/24（83.33%，非獨立初判）；V2 人審敏感度 P@5 0%／44.44%／33.33%，V3 裁決後 0%／44.44%／35.56%，已知 Recall 0%／66.67%／53.33%；71 組候選未全面人審</p><p>E03：45 組樣本，7 組人工裁決＋38 組混合參考，TP0、FP2、FN4、TN39，F1 0%；人工15＋AI A30／AI B30 參考 F1 分別 25%／0%，非完整人工真值</p><p>E04：12 題實際生成，35 筆引用來源核對正確；人工評分 45/54（83.33%），逐題等權 85.42%；單面向 95.83%、爭議 66.67%、資訊不足 83.33%；AI 初評 41/54（75.93%）為同批答案的歷史評分，非模型提升；題面及概要與已列原文證據確認 12/12、回答人評 12/12（書 10、蘇 2，非獨立盲標），非全站準確率；Q07 5/6，仍有池型推定和漏述限制</p><p>E05：61 情境、431 筆回傳，0 跨飯店錯誤；書綜合口徑 32 通過、5 特色目標未命中、24 未驗證；石語意精確命中口徑 16 客觀通過、45 待語意審查；兩者不可混用，非完整問答品質評分</p><p>Q03 已知失敗：B 版清潔問題有正反評論，Top-5 漏檢負向證據，原回答過度概括（人工 2/6，漏檢負評排名 15/39）；於問答案例保留原答與人工確認，並非住宿現況判定</p><p>'+(PUBLIC?'公開版僅提供衍生統計、改寫摘要及引用索引，不提供完整原始評論':'本版含原始評論，僅限組內研究或課程驗收，不可直接公開部署')+'</p><h2>資料來源與授權</h2><p>Li, Ping (2026), Online review dataset from Agoda and Trip.com for tourist hotels in Taipei, Mendeley Data, V1｜<a href="https://doi.org/10.17632/z47pkh4x95.1" target="_blank" rel="noopener noreferrer">DOI 10.17632/z47pkh4x95.1</a>｜<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a></p><p>團隊進行清理去重、切分、向量化、分類與衍生分析；依石交付之來源查證採保守公開政策，第三方原文不隨公開版散布</p></section>'}
function render(){let p=route();++requestCounter;$('nav').innerHTML=Object.entries(pages).map(([k,v])=>'<a class="'+(p===k?'active':'')+'" '+(p===k?'aria-current="page"':'')+' href="#'+k+'">'+v+'</a>').join('');$('count').textContent=state.compare.length;$('app').innerHTML=({home,explore,ai,research,compare,favorites}[p]||home)();if(p==='explore')loadDetail();if(p==='home')animateStats();loadCandidatePanels()}

let animatedOnce=false;
function animateStats(){if(animatedOnce||typeof document.querySelectorAll!=='function')return;animatedOnce=true;if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||typeof window.requestAnimationFrame!=='function')return;const els=[...document.querySelectorAll('[data-count]')];const start=performance.now();const draw=t=>{let f=Math.min(1,(t-start)/1000);for(const el of els)el.textContent=fmt(Math.round(Number(el.dataset.count)*(1-Math.pow(1-f,3))));if(f<1)window.requestAnimationFrame(draw)};window.requestAnimationFrame(draw)}
const TOUR=[
  {title:'歡迎使用 ReviewLens',desc:`從真實旅客評論掌握住宿的不同觀點｜目前涵蓋 ${fmt(catalog.totals.hotels)} 間台北住宿、${fmt(catalog.totals.reviews)} 則有效評論與 ${fmt(catalog.totals.chunks)} 筆評論片段，片段為評論切分後的分析單位`,target:'home-intro'},
  {title:'在地圖探索住宿',desc:'放大、縮小或拖曳地圖，點選住宿標記即可查看該住宿的資訊與評論分析',target:'map-slot'},
  {title:'搜尋適合你的住宿',desc:'依縣市、行政區、住宿類型篩選，也可以輸入住宿名稱搜尋，再選擇住宿分析',target:'search-controls'},
  {title:'使用評論智慧查詢',desc:'選擇住宿後，輸入交通、早餐等主題，查找既有評論觀點與證據，也可前往評論智慧查詢頁管理查詢紀錄',target:'home-ai'}
];
let tourStep=0,tourPrevious=null,tourY=0,tourPositioning=false,tourFrame=0,entryReturnRoute=null;
const tourIsOpen=()=>$('tour')?.hidden===false;
function startTour(){if(route()!=='home')return;tourStep=0;tourPrevious=document.activeElement;document.documentElement.classList.add('tour-active');$('app').inert=true;document.querySelector('header').inert=true;document.querySelector('footer').inert=true;showTour()}
function showTour(){
 const node=$('tour');if(!node)return;const st=TOUR[tourStep];
 node.hidden=false;node.innerHTML=`<div class="tour-shade" aria-hidden="true"></div><div class="tour-dialog" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-desc"><p class="tour-step">使用導覽　${tourStep+1} / ${TOUR.length}</p><h2 id="tour-title">${st.title}</h2><p id="tour-desc">${st.desc}</p><div class="tour-actions"><button class="secondary" onclick="tourMove(-1)" ${tourStep===0?'disabled':''}>上一步</button><button class="primary" onclick="tourMove(1)">${tourStep===TOUR.length-1?'開始探索':'下一步'}</button><button class="tour-close secondary" onclick="endTour()">關閉</button></div></div>`;
 positionTourHole();document.querySelector('.tour-dialog .primary')?.focus({preventScroll:true});
 // Recompute after fonts and embedded map finish sizing.
 cancelAnimationFrame(tourFrame);tourFrame=requestAnimationFrame(positionTourHole);
}
function guideGeometry(rect,dialog,vw,vh){
 const maxY=Math.min(vh-6,dialog.top-12);
 const left=Math.max(6,rect.left-5),right=Math.min(vw-6,rect.right+5);
 const top=Math.max(6,rect.top-5),bottom=Math.min(maxY,rect.bottom+5);
 return {left,top,width:Math.max(0,right-left),height:Math.max(0,bottom-top)};
}
function positionTourHole(){
 if(!tourIsOpen())return;
 const target=$(TOUR[tourStep].target),hole=document.querySelector('.tour-shade'),dialog=document.querySelector('.tour-dialog'),root=document.documentElement;
 if(!target||!hole||!dialog)return;
 tourPositioning=true;
 const dr=dialog.getBoundingClientRect(),available=Math.max(60,dr.top-32);
 root.style.setProperty('--tour-dock-space',(window.innerHeight-dr.top+32)+'px');
 root.classList.toggle('tour-map-focus',tourStep===1);
 // Use the actual iframe space rather than letting a long map extend behind the dialog.
 if(tourStep===1){const frame=$('hotel-map');const extra=target.getBoundingClientRect().height-frame.getBoundingClientRect().height;root.style.setProperty('--tour-map-height',Math.max(100,available-extra)+'px')}
 const r=target.getBoundingClientRect();
 const desired=r.height<available?Math.max(16,(available-r.height)/2+12):16;
 window.scrollTo({top:Math.max(0,window.scrollY+r.top-desired),behavior:'instant'});
 tourY=window.scrollY;
 const g=guideGeometry(target.getBoundingClientRect(),dialog.getBoundingClientRect(),window.innerWidth,window.innerHeight);
 Object.assign(hole.style,Object.fromEntries(Object.entries(g).map(([k,v])=>[k,v+'px'])));
 tourPositioning=false;
}
window.addEventListener('resize',()=>{if(tourIsOpen())positionTourHole()});
window.addEventListener('scroll',()=>{if(tourIsOpen()&&!tourPositioning&&Math.abs(window.scrollY-tourY)>1)window.scrollTo({top:tourY,behavior:'instant'})},{passive:true});
const stopTourScroll=e=>{if(tourIsOpen()&&!e.target?.closest?.('.tour-dialog'))e.preventDefault()};
window.addEventListener('wheel',stopTourScroll,{passive:false,capture:true});
window.addEventListener('touchmove',stopTourScroll,{passive:false,capture:true});
function tourMove(delta){if(tourStep+delta>=TOUR.length){endTour();return}tourStep=Math.max(0,tourStep+delta);showTour()}
function endTour(restoreEntry=true){
 const node=$('tour');if(!node||node.hidden)return;
 node.hidden=true;cancelAnimationFrame(tourFrame);
 const root=document.documentElement;root.classList.remove('tour-active','tour-map-focus');root.style.removeProperty('--tour-dock-space');root.style.removeProperty('--tour-map-height');
 $('app').inert=false;document.querySelector('header').inert=false;document.querySelector('footer').inert=false;
 const destination=entryReturnRoute;entryReturnRoute=null;
 if(restoreEntry&&destination){history.replaceState(null,'','#'+destination);lastRoute=route();render();window.scrollTo(0,0);return}
 (tourPrevious&&tourPrevious!==document.body?tourPrevious:document.querySelector('.guide-open'))?.focus({preventScroll:true});
}
window.addEventListener('keydown',e=>{
 if(!tourIsOpen())return;
 if(e.key==='Escape'){endTour();return}
 if(['PageUp','PageDown','Home','End','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)||(e.key===' '&&!e.target?.closest?.('button'))){e.preventDefault();return}
 if(e.key==='Tab'){const buttons=[...document.querySelectorAll('.tour-dialog button:not(:disabled)')];if(e.shiftKey&&document.activeElement===buttons[0]){e.preventDefault();buttons.at(-1)?.focus({preventScroll:true})}else if(!e.shiftKey&&document.activeElement===buttons.at(-1)){e.preventDefault();buttons[0]?.focus({preventScroll:true})}}
});
let lastRoute=route();window.addEventListener('hashchange',()=>{if(tourIsOpen())endTour(false);if(route()==='ai'&&['home','explore'].includes(lastRoute)&&state.selected&&(!current()||current().hotels.length!==1||current().hotels[0]!==state.selected))newChat([state.selected]);lastRoute=route();render();window.scrollTo(0,0)});render();
function entryTour(){if(typeof document.querySelector!=='function')return; if(route()!=='home'){entryReturnRoute=route();history.replaceState(null,'','#home');lastRoute=route();render()}startTour()}
entryTour();
window.addEventListener('pageshow',e=>{if(e.persisted&&!tourIsOpen())entryTour()});

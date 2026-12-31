const $=s=>document.querySelector(s);
const COLORS={ash_beige:['애쉬 베이지','beige','cool','#a99e8c'],beige:['베이지','beige','warm','#c2a47c'],ash_brown:['애쉬 브라운','brown','cool','#6d6259'],choco:['초코 브라운','brown','warm','#5a3a29'],ash_gray:['애쉬 그레이','gray','cool','#8d9096'],red:['레드 브라운','red','warm','#7c3028']};
const LV=['#0e0c0b','#1c1411','#2e1f18','#453022','#60432d','#7d5a3a','#9c764c','#bb9766','#d6b888','#ecd9b0'];
const MT={low:'낮음',normal:'보통',high:'높음'};
let level=null;
const api=async(url,body)=>{const r=await fetch(url,body&&{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});if(!r.ok)throw new Error(r.status);return r.json()};
const num=v=>v===''||v==null?null:Number(v);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');

const pic=(src,level,label)=>/^https:\/\//.test(src||'')?`<img src="${esc(src)}" alt="${label} 사진">`:`<div style="background:${LV[level-1]||'#888'}"><span>${label} 레벨 ${level??'모름'}</span></div>`;
const show=c=>`<article><h2>${esc(COLORS[c.result_color]?.[0]||'색상 모름')} (유사도 ${c.score}점)</h2>
<div class="pics">${pic(c.before_image,c.start_level,'전')}${pic(c.after_image,c.result_level,'후')}</div>
<p>탈색 ${c.bleach_count??'모름'}회, 방문 ${c.visit_count??'모름'}회, 관리 난이도 ${MT[c.maintenance_level]||'모름'}<br>
${c.completion_status==='done'?'목표 색상 달성':c.completion_status==='partial'?'<b>목표 색상에 도달하지 못한 사례</b>':'달성 여부 모름'}<br>${esc(c.process_summary)}</p>
${c.missing.length?`<p><b>확인 불가: ${c.missing.join(', ')}</b></p>`:''}<small>${esc(c.case_id)}, 출처: ${esc(c.source)}</small></article>`;

$('#chart').innerHTML=LV.map((h,i)=>`<button type="button" aria-pressed="false" data-l="${i+1}" style="background-image:linear-gradient(${h},${h})">${i+1}</button>`).join('')+'<button type="button" aria-pressed="true" data-l="">모름</button>';
$('#chart').onclick=e=>{const b=e.target.closest('button');if(!b)return;level=num(b.dataset.l);for(const x of $('#chart').children)x.setAttribute('aria-pressed',x===b)};
const opts=Object.entries(COLORS).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('');
$('[name=target_color]').innerHTML=opts;

$('#q').onsubmit=async e=>{e.preventDefault();
  const q=Object.fromEntries(new FormData(e.target));
  for(const k of['past_bleach_count','months_since_last','max_bleach','max_visits'])q[k]=num(q[k]);
  q.current_level=level;
  let r;
  try{r=await api('/api/recommend',q)}catch(e){$('#out').innerHTML='<p>검색하지 못했습니다. 서버 상태와 입력값을 확인해 주세요.</p>';return}
  const b=r.blocked;
  $('#out').innerHTML=`<h2>조건을 충족한 사례 ${r.ok.length}건</h2>${r.ok.map(show).join('')||'<p>조건에 맞는 사례가 없습니다. 아래 제외 사유를 확인하고 미용사와 상의해 주세요.</p>'}
<p class="sub">제외: 탈색 횟수 초과 ${b.bleach}건, 방문 횟수 초과 ${b.visit}건, 흑색 염색 이력 불일치 ${b.black}건 (중복 포함)</p>
${r.unknown.length?`<h2>조건 충족을 확인할 수 없는 사례</h2>${r.unknown.map(show).join('')}`:''}`;
  $('#out').scrollIntoView();
};

const F=[['source','출처','text'],['start_level','시술 전 레벨 (1~10)','number'],['past_bleach_count','과거 탈색 횟수','number'],['black_dye_history','흑색 염색 이력',[['yes','있음'],['no','없음']]],['months_since_last','직전 시술 후 개월','number'],['target_color','고객이 원한 색상',0],['result_color','완성 색상',0],['result_level','완성 레벨 (1~10)','number'],['bleach_count','이번 탈색 횟수','number'],['visit_count','방문 횟수','number'],['maintenance_level','관리 난이도',Object.entries(MT)],['completion_status','목표 달성',[['done','달성'],['partial','미달']]],['process_summary','시술 과정 요약','text'],['maintenance_details','필요한 유지 관리','text'],['before_image','전 사진 주소 (https)','url'],['after_image','후 사진 주소 (https)','url']];
$('#c').innerHTML=F.map(([n,l,t])=>`<label>${l}${typeof t==='string'?`<input name="${n}" type="${t}" ${t==='number'?`min="${n.includes('level')||n==='visit_count'?1:0}" ${n.includes('level')?'max="10"':''}`:''}>`:`<select name="${n}"><option value="">모름</option>${t?t.map(o=>`<option value="${o[0]}">${o[1]}</option>`).join(''):opts}</select>`}</label>`).join('')+'<button class="go">사례 저장</button>';
$('#c').onsubmit=async e=>{e.preventDefault();
  const form=e.target,c=Object.fromEntries(new FormData(form));
  for(const[n,,t]of F)c[n]=t==='number'?num(c[n]):c[n]||null;
  try{const s=await api('/api/cases',c);$('#msg').textContent=`저장했습니다. 입력률 ${s.data_completeness}%`;form.reset()}
  catch(x){$('#msg').textContent='저장하지 못했습니다. 입력값과 서버 상태를 확인해 주세요.'}
};
$('#exp').onclick=async()=>{try{$('#json').value=JSON.stringify(await api('/api/cases'),null,1);$('#json').select()}catch(e){$('#msg').textContent='불러오지 못했습니다.'}};
$('#imp').onclick=async()=>{let n=0;try{for(const c of JSON.parse($('#json').value)){await api('/api/cases',c);n++}$('#msg').textContent=`${n}건을 가져왔습니다.`}
  catch(e){$('#msg').textContent=`${n}건 저장 후 중단했습니다. JSON 형식을 확인해 주세요.`}};
const tab=a=>{$('#find').hidden=a;$('#add').hidden=!a;$('#t1').setAttribute('aria-pressed',!a);$('#t2').setAttribute('aria-pressed',a)};
$('#t1').onclick=()=>tab(false);$('#t2').onclick=()=>tab(true);

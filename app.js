(() => {
  'use strict';
  const STORAGE_KEY = 'moa-question-bank-v1';
  const starter = [
    {id:'sample-1',category:'네트워크',drawer:'네트워크',question:'OSI 7계층 중 라우팅과 논리 주소 지정을 담당하는 계층은?',options:['물리 계층','데이터 링크 계층','네트워크 계층','전송 계층'],answer:2,explanation:'네트워크 계층은 IP 같은 논리 주소를 사용해 패킷의 경로를 선택하고 라우팅합니다.'},
    {id:'sample-2',category:'정보보안',drawer:'정보보안',question:'암호화와 복호화에 서로 다른 키를 사용하는 방식은?',options:['대칭키 암호','공개키 암호','해시 함수','단순 치환'],answer:1,explanation:'공개키 암호는 공개키와 개인키 한 쌍을 사용합니다.'},
    {id:'sample-3',category:'운영체제',drawer:'운영체제',question:'프로세스가 CPU를 점유하는 시간을 일정 단위로 나눠 순서대로 실행하는 스케줄링 방식은?',options:['FCFS','SJF','라운드 로빈','우선순위 스케줄링'],answer:2,explanation:'라운드 로빈은 각 프로세스에 동일한 시간 할당량을 주고 순환하며 실행합니다.'},
    {id:'sample-4',category:'네트워크',drawer:'네트워크',question:'TCP 연결을 시작할 때 사용하는 절차는?',options:['3-way handshake','2-way handshake','ARP 요청','DNS 질의'],answer:0,explanation:'TCP는 SYN, SYN-ACK, ACK의 3단계로 연결을 설정합니다.'}
  ];
  const $ = (selector, root=document) => root.querySelector(selector);
  const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
  let state = loadState();
  let view='home', filter='전체', drawerFilter='전체 서랍', search='';
  let session=[], sessionIndex=0, selected=null, checked=false, revealPreview=false, score=0, toastTimer, generatedDrafts=[];

  function loadState(){
    try {
      const saved=JSON.parse(localStorage.getItem(STORAGE_KEY));
      if(saved&&Array.isArray(saved.questions)&&saved.progress){
        if(!Array.isArray(saved.drawers))saved.drawers=[];
        saved.questions.forEach(q=>{q.drawer=q.drawer||q.category||'미분류';if(!saved.drawers.includes(q.drawer))saved.drawers.push(q.drawer)});
        return saved;
      }
    } catch {}
    return {questions:starter.map(q=>({...q})),drawers:[...new Set(starter.map(q=>q.drawer))],wrong:[],progress:{},attempts:0,correct:0};
  }
  function save(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state))}catch{notify('저장 공간을 사용할 수 없어요. JSON으로 백업해 주세요.')}}
  function esc(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
  function drawerName(q){return q.drawer||q.category||'미분류'}
  function notify(message){const toast=$('#toast');toast.textContent=message;toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),2400)}
  function updateHeader(){$('#wrong-nav-count').textContent=state.wrong.length}
  function setView(next){view=next;$$('.view').forEach(el=>el.classList.add('hidden'));$(`#${next}-view`).classList.remove('hidden');$$('.nav-link').forEach(el=>el.classList.toggle('active',el.dataset.view===next));window.scrollTo({top:0,behavior:'smooth'});if(next==='home')renderHome();if(next==='drawers')renderDrawers();if(next==='library')renderLibrary();if(next==='wrong')renderWrong()}
  function record(q,isCorrect){state.attempts++;if(isCorrect)state.correct++;state.progress[q.id]={attempts:(state.progress[q.id]?.attempts||0)+1,lastCorrect:isCorrect,lastAt:new Date().toISOString()};if(isCorrect)state.wrong=state.wrong.filter(id=>id!==q.id);else if(!state.wrong.includes(q.id))state.wrong.push(q.id);save();updateHeader()}

  function drawerCard(name,index){const questions=state.questions.filter(q=>drawerName(q)===name);const studied=questions.map(q=>state.progress[q.id]?.lastAt).filter(Boolean).sort().pop();const date=studied?new Date(studied).toLocaleDateString('ko-KR',{month:'short',day:'numeric'}):'아직 풀이 전';return `<button class="drawer-card" data-drawer-open="${esc(name)}"><span class="drawer-icon drawer-tone-${index%4}">${['▤','✦','⌁','◌'][index%4]}</span><span class="drawer-main"><b>${esc(name)}</b><small>${questions.length}문제 · ${date}</small></span><span class="drawer-arrow">↗</span></button>`}
  function allDrawerNames(){state.drawers=[...new Set([...(state.drawers||[]),...state.questions.map(drawerName)])];return state.drawers}
  function connectDrawerCards(){ $$('[data-drawer-open]').forEach(el=>el.onclick=()=>{drawerFilter=el.dataset.drawerOpen;filter='전체';setView('library')});$$('[data-open-lecture]').forEach(el=>el.onclick=openLecture) }
  function renderHome(){
    $('#stat-total').textContent=state.questions.length;
    $('#stat-rate').textContent=state.attempts?`${Math.round(state.correct/state.attempts*100)}%`:'—';
    $('#stat-attempts').textContent=state.attempts?`${state.attempts}회 풀이`:'아직 풀이 전';
    $('#stat-wrong').textContent=state.wrong.length;updateHeader();
    const drawers=allDrawerNames();
    $('#home-drawer-grid').innerHTML=drawers.length?drawers.slice(0,4).map(drawerCard).join(''):`<div class="empty-state" style="grid-column:1/-1;padding:24px"><b>첫 공부 서랍을 만들어볼까요?</b>강의안을 넣으면 과목과 공부한 내용이 서랍에 모여요.<br><button class="button primary" data-open-lecture>강의안으로 만들기 ✦</button></div>`;
    connectDrawerCards();
  }
  function renderDrawers(){
    const drawers=allDrawerNames();
    $('#drawer-grid').innerHTML=drawers.length?drawers.map(drawerCard).join(''):`<div class="empty-state" style="grid-column:1/-1"><b>아직 공부 서랍이 없어요.</b>강의안을 넣어 첫 서랍을 만들어보세요.<br><button class="button primary" data-open-lecture>강의안으로 만들기 ✦</button></div>`;
    connectDrawerCards();
  }
  function visibleQuestions(){return state.questions.filter(q=>(drawerFilter==='전체 서랍'||drawerName(q)===drawerFilter)&&(filter==='전체'||q.category===filter)&&(!search||`${q.question} ${q.category} ${drawerName(q)} ${(q.options||[]).join(' ')}`.toLowerCase().includes(search.toLowerCase())))}
  function renderLibrary(){
    const drawers=['전체 서랍',...allDrawerNames()];
    $('#drawer-filters').innerHTML=drawers.map(name=>`<button class="filter-chip ${name===drawerFilter?'active':''}" data-drawer-filter="${esc(name)}">${esc(name)}</button>`).join('');
    $$('[data-drawer-filter]').forEach(button=>button.onclick=()=>{drawerFilter=button.dataset.drawerFilter;filter='전체';renderLibrary()});
    const categories=['전체',...new Set(state.questions.filter(q=>drawerFilter==='전체 서랍'||drawerName(q)===drawerFilter).map(q=>q.category))];
    $('#category-filters').innerHTML=categories.map(name=>`<button class="filter-chip ${name===filter?'active':''}" data-filter="${esc(name)}">${esc(name)}</button>`).join('');
    $$('#category-filters .filter-chip').forEach(button=>button.onclick=()=>{filter=button.dataset.filter;renderLibrary()});
    $('#search-input').value=search;$('#search-input').oninput=e=>{search=e.target.value;renderQuestionList('#question-list',visibleQuestions(),false)};
    renderQuestionList('#question-list',visibleQuestions(),false);
  }
  function renderWrong(){const questions=state.wrong.map(id=>state.questions.find(q=>q.id===id)).filter(Boolean);renderQuestionList('#wrong-list',questions,true);$('#review-wrong').disabled=!questions.length;$('#review-wrong').style.opacity=questions.length?1:.5}
  function renderQuestionList(selector,questions,isWrong){
    const list=$(selector);
    list.innerHTML=questions.length?questions.map(q=>`<article class="question-row"><div><div class="question-meta"><span class="category-pill">${esc(q.category)}</span><span class="category-pill">${esc(drawerName(q))}</span><span>${q.options.length}개 선택지</span>${state.progress[q.id]?`<span>· ${state.progress[q.id].attempts}회 풀이</span>`:''}</div><h3>${esc(q.question)}</h3><p>${esc(q.explanation||'해설이 아직 없어요.')}</p></div><div class="row-actions"><button class="mini-button" data-practice="${esc(q.id)}">풀어보기</button>${isWrong?`<button class="mini-button" data-remove-wrong="${esc(q.id)}">오답 해제</button>`:`<button class="mini-button" data-delete="${esc(q.id)}" aria-label="문제 삭제">삭제</button>`}</div></article>`).join(''):`<div class="empty-state"><b>${isWrong?'오답 노트가 비어 있어요.':'아직 등록된 문제가 없어요.'}</b>${isWrong?'문제를 풀다 틀리면 여기 자동으로 모여요.':'강의안으로 문제를 만들거나 JSON 문제 세트를 가져오세요.'}<br>${isWrong?'':`<button class="button primary" data-open-lecture>강의안으로 만들기 ✦</button>`}</div>`;
    $$('[data-practice]',list).forEach(button=>button.onclick=()=>startPractice([button.dataset.practice]));
    $$('[data-delete]',list).forEach(button=>button.onclick=()=>{if(confirm('이 문제를 삭제할까요?')){const id=button.dataset.delete;state.questions=state.questions.filter(q=>q.id!==id);state.wrong=state.wrong.filter(x=>x!==id);delete state.progress[id];save();renderLibrary();renderHome()}});
    $$('[data-remove-wrong]',list).forEach(button=>button.onclick=()=>{state.wrong=state.wrong.filter(x=>x!==button.dataset.removeWrong);save();renderWrong();renderHome()});
    $$('[data-open-lecture]',list).forEach(button=>button.onclick=openLecture);
  }

  function startPractice(ids,mode='전체 문제'){
    let questions=ids?.length?ids.map(id=>state.questions.find(q=>q.id===id)).filter(Boolean):[...state.questions];
    if(!questions.length){notify('먼저 강의안으로 문제를 만들어주세요.');openLecture();return}
    if(mode==='랜덤 연습')questions.sort(()=>Math.random()-.5);
    session=questions;sessionIndex=0;score=0;$('#practice-label').textContent=mode;setView('practice');renderPractice();
  }
  function renderPractice(){
    selected=null;checked=false;revealPreview=false;const q=session[sessionIndex];
    $('#practice-progress').textContent=`${sessionIndex+1} / ${session.length}`;$('#progress-bar').style.width=`${sessionIndex/session.length*100}%`;
    const letters=['A','B','C','D','E','F','G','H'];
    $('#practice-card').innerHTML=`<span class="practice-category">${esc(q.category)} · ${esc(drawerName(q))}</span><h2>${esc(q.question)}</h2><div class="answer-list">${q.options.map((option,index)=>`<button class="answer-option" data-option="${index}"><span class="option-letter">${letters[index]||index+1}</span><span>${esc(option)}</span></button>`).join('')}</div><div id="feedback-slot"></div><div class="practice-actions"><span class="keyboard-hint"><kbd>Alt+Enter</kbd> 정답 보기/숨기기 · <kbd>Alt+←/→</kbd> 이동</span><button id="check-answer" class="button primary">정답 확인 <span>✓</span></button></div>`;
    $$('.answer-option').forEach(button=>button.onclick=()=>{if(checked||revealPreview)return;selected=Number(button.dataset.option);$$('.answer-option').forEach(option=>option.classList.toggle('selected',option===button))});
    $('#check-answer').onclick=()=>{
      if(!checked){if(selected===null){notify('선택지를 먼저 골라주세요.');return}checked=true;const correct=selected===q.answer;if(correct)score++;record(q,correct);$$('.answer-option').forEach((button,index)=>{if(index===q.answer)button.classList.add('correct');if(index===selected&&!correct)button.classList.add('incorrect')});$('#feedback-slot').innerHTML=`<div class="answer-feedback ${correct?'good':'bad'}"><b>${correct?'정답이에요! 잘 기억했네요.':'아쉬워요. 정답을 확인해봐요.'}</b>${q.explanation?`<br>${esc(q.explanation)}`:''}</div>`;$('#check-answer').innerHTML=sessionIndex===session.length-1?'결과 보기 <span>→</span>':'다음 문제 <span>→</span>';$('#progress-bar').style.width=`${(sessionIndex+1)/session.length*100}%`}
      else{sessionIndex++;if(sessionIndex>=session.length)renderCompletion();else renderPractice()}
    };
  }
  function toggleAnswerPreview(){
    if(view!=='practice')return;const q=session[sessionIndex];
    if(checked){checked=false;selected=null;$('#feedback-slot').innerHTML='';$$('.answer-option').forEach(button=>button.classList.remove('correct','incorrect','selected'));$('#check-answer').innerHTML='정답 확인 <span>✓</span>';return}
    revealPreview=!revealPreview;
    $$('.answer-option').forEach((button,index)=>{button.classList.toggle('selected',!revealPreview&&index===selected);button.classList.toggle('correct',revealPreview&&index===q.answer);button.classList.toggle('incorrect',revealPreview&&selected!==null&&selected!==q.answer&&index===selected)});
    if(!revealPreview){selected=null;$$('.answer-option').forEach(button=>button.classList.remove('selected','correct','incorrect'))}
    $('#feedback-slot').innerHTML=revealPreview?`<div class="answer-feedback good"><b>정답: ${esc(q.options[q.answer])}</b>${q.explanation?`<br>${esc(q.explanation)}`:''}</div>`:'';
  }
  function movePractice(delta){if(view!=='practice')return;const next=sessionIndex+delta;if(next<0){notify('첫 번째 문제예요.');return}if(next>=session.length){renderCompletion();return}sessionIndex=next;renderPractice()}
  function renderCompletion(){
    $('#practice-progress').textContent=`${session.length} / ${session.length}`;$('#progress-bar').style.width='100%';
    $('#practice-card').innerHTML=`<div class="completion-card"><div class="completion-mark">✓</div><p class="eyebrow">SESSION COMPLETE</p><h2>오늘 공부를 마쳤어요!</h2><p>${session.length}문제를 풀었어요. 틀린 문제는 오답 노트에서 다시 만날 수 있어요.</p><div class="completion-score">${score} <span style="font-size:14px;font-weight:500;color:#89938b">/ ${session.length} 정답</span></div><div style="display:flex;justify-content:center;gap:9px;margin-top:20px"><button class="button secondary" id="completion-home">홈으로</button><button class="button primary" id="completion-wrong">오답 복습 <span>↗</span></button></div></div>`;
    $('#completion-home').onclick=()=>setView('home');$('#completion-wrong').onclick=()=>{const ids=state.wrong.slice();if(ids.length)startPractice(ids,'오답 복습');else{notify('오답이 없어요. 멋져요!');setView('home')}};
  }

  function addOptionField(value=''){
    const wrapper=document.createElement('div');wrapper.className='option-field';wrapper.innerHTML=`<input class="option-input" required maxlength="240" placeholder="선택지 ${$$('.option-input').length+1}" value="${esc(value)}"><button type="button" class="close-button remove-option" aria-label="선택지 제거">−</button>`;$('#option-fields').append(wrapper);
    wrapper.querySelector('.remove-option').onclick=()=>{if($$('.option-input').length<=2){notify('선택지는 최소 2개 필요해요.');return}wrapper.remove();refreshAnswerRadios()};refreshAnswerRadios();
  }
  function refreshAnswerRadios(){const count=$$('.option-input').length;const previous=$('input[name="answer"]:checked')?.value||'0';const selectedIndex=Math.min(Number(previous),count-1);$('#answer-select').innerHTML=$$('.option-input').map((_,i)=>`<label class="correct-choice"><input type="radio" name="answer" value="${i}" ${i===selectedIndex?'checked':''}> 선택지 ${i+1}가 정답</label>`).join('')}
  function openModal(){const form=$('#question-form');form.reset();$('#option-fields').innerHTML='';addOptionField();addOptionField();$('#question-modal').classList.remove('hidden');setTimeout(()=>form.elements.category.focus(),20)}
  function closeModal(){$('#question-modal').classList.add('hidden')}
  $('#option-fields').insertAdjacentHTML('afterend','<div id="answer-select" style="display:flex;gap:6px;flex-wrap:wrap"></div>');
  $('#question-form').onsubmit=event=>{event.preventDefault();const form=event.currentTarget,options=$$('.option-input').map(input=>input.value.trim()),category=form.elements.category.value.trim(),drawer=form.elements.drawer.value.trim()||category;const question={id:crypto.randomUUID?crypto.randomUUID():`q-${Date.now()}`,category,drawer,question:form.elements.question.value.trim(),options,answer:Number($('input[name="answer"]:checked')?.value||0),explanation:form.elements.explanation.value.trim()};state.questions.unshift(question);if(!state.drawers.includes(drawer))state.drawers.unshift(drawer);save();closeModal();renderHome();if(view==='library')renderLibrary();notify('새 문제가 저장됐어요.')};
  $('#add-option').onclick=()=>addOptionField();$$('[data-close-modal]').forEach(button=>button.onclick=closeModal);$('#add-question-library').onclick=openModal;

  function ensureScript(src){return new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=src;script.onload=resolve;script.onerror=()=>reject(new Error('문서 읽기 도구를 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.'));document.head.appendChild(script)})}
  async function readLectureFile(file){const extension=file.name.split('.').pop().toLowerCase();if(['txt','md','csv'].includes(extension))return await file.text();if(['html','htm'].includes(extension)){const doc=new DOMParser().parseFromString(await file.text(),'text/html');return doc.body.innerText}if(extension==='pdf'){const pdfjs=await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs');pdfjs.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';const pdf=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;const parts=[];for(let pageNumber=1;pageNumber<=pdf.numPages;pageNumber++){const page=await pdf.getPage(pageNumber);const content=await page.getTextContent();parts.push(content.items.map(item=>item.str).join(' '))}return parts.join('\n')}if(extension==='docx'){if(!window.mammoth)await ensureScript('https://cdn.jsdelivr.net/npm/mammoth@1.9.0/mammoth.browser.min.js');return(await window.mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()})).value}throw new Error('TXT, MD, CSV, HTML, PDF, DOCX 파일을 사용할 수 있어요.')}
  function sourceSentences(text){return[...new Set(text.replace(/\r/g,'\n').split(/\n+/).flatMap(line=>line.split(/(?<=[.!?。！？])\s+/)).map(sentence=>sentence.replace(/^\s*(?:[-*•▪◦]+|\d+[.)、])\s*/,'').replace(/\s+/g,' ').trim()).filter(sentence=>sentence.length>=20&&sentence.length<=320&&!/^\d{1,3}$/.test(sentence)&&!/^제?\s*\d+\s*[장절]/.test(sentence)))].slice(0,250)}
  function makeDrafts(text,category,drawer,count){const sentences=sourceSentences(text);if(sentences.length<4)throw new Error('문제 생성을 위해 문장 4개 이상이 필요해요. 강의안 내용을 더 넣어주세요.');const pool=[...sentences].sort(()=>Math.random()-.5);return pool.slice(0,Math.min(count,pool.length)).map((statement,index)=>{const wrong=pool.filter(sentence=>sentence!==statement).sort(()=>Math.random()-.5).slice(0,3);const answer=Math.floor(Math.random()*(wrong.length+1)),options=[...wrong];options.splice(answer,0,statement);return{id:`draft-${Date.now()}-${index}`,category,drawer,question:'강의안의 내용과 일치하는 설명을 고르세요.',options,answer,explanation:`강의안에서 추출한 내용: ${statement}`}})}
  function renderDrafts(){const list=$('#generated-list');list.innerHTML=generatedDrafts.map((question,index)=>`<article class="generated-item" data-draft="${index}"><div class="generated-top"><input class="draft-include" type="checkbox" checked aria-label="문제 ${index+1} 저장"><b>문제 ${index+1}</b></div><input class="draft-question" type="text" value="${esc(question.question)}" aria-label="문제 ${index+1} 내용"><div class="generated-options">${question.options.map((option,optionIndex)=>`<label class="generated-option"><input type="radio" name="draft-answer-${index}" value="${optionIndex}" ${optionIndex===question.answer?'checked':''}><input type="text" class="draft-option" value="${esc(option)}" aria-label="선택지 ${optionIndex+1}"></label>`).join('')}</div><p class="generated-explanation">해설: ${esc(question.explanation)}</p></article>`).join('');$$('.draft-include',list).forEach(input=>input.onchange=()=>input.closest('.generated-item').classList.toggle('unselected',!input.checked));$('#generation-summary').textContent=`문제 초안 ${generatedDrafts.length}개`}
  async function generateFromNotes(){const files=[...$('#lecture-file').files],typed=$('#lecture-text').value.trim();try{const button=$('#generate-questions');button.disabled=true;button.textContent='강의안을 읽고 있어요…';const parts=[];if(typed)parts.push(typed);for(const file of files)parts.push(`[${file.name}]\n${await readLectureFile(file)}`);const text=parts.join('\n\n');if(!text)throw new Error('강의안 파일을 고르거나 내용을 붙여넣어 주세요.');const category=$('#lecture-category').value.trim()||(files.length?files[0].name.replace(/\.[^.]+$/,''):'강의안 복습'),drawer=$('#lecture-drawer').value.trim()||category;generatedDrafts=makeDrafts(text,category,drawer,Number($('#lecture-count').value));renderDrafts();$('#lecture-input-area').classList.add('hidden');$('#generation-results').classList.remove('hidden')}catch(error){alert(error.message)}finally{const button=$('#generate-questions');button.disabled=false;button.innerHTML='문제 초안 만들기 <span>✦</span>'}}
  function openLecture(){generatedDrafts=[];$('#lecture-category').value='';$('#lecture-drawer').value='';$('#lecture-file').value='';$('#lecture-text').value='';$('#lecture-input-area').classList.remove('hidden');$('#generation-results').classList.add('hidden');$('#lecture-modal').classList.remove('hidden');setTimeout(()=>$('#lecture-category').focus(),20)}
  $('#generate-hero').onclick=openLecture;$('#generate-drawer').onclick=openLecture;$('#generate-library').onclick=openLecture;$('#generate-questions').onclick=generateFromNotes;$('#regenerate-questions').onclick=()=>{$('#generation-results').classList.add('hidden');$('#lecture-input-area').classList.remove('hidden')};$$('[data-close-lecture]').forEach(button=>button.onclick=()=>$('#lecture-modal').classList.add('hidden'));$('#cancel-generated').onclick=()=>$('#lecture-modal').classList.add('hidden');
  $('#save-generated').onclick=()=>{const items=$$('.generated-item').filter(item=>$('.draft-include',item).checked);if(!items.length){notify('저장할 문제를 먼저 선택해 주세요.');return}for(const item of items){const index=Number(item.dataset.draft),draft=generatedDrafts[index],options=$$('.draft-option',item).map(input=>input.value.trim()),answer=Number($(`input[name="draft-answer-${index}"]:checked`,item)?.value??draft.answer);if(options.some(option=>!option)){notify('선택지를 모두 입력해 주세요.');return}state.questions.unshift({...draft,id:crypto.randomUUID?crypto.randomUUID():`q-${Date.now()}-${index}`,question:$('.draft-question',item).value.trim(),options,answer})}state.drawers=[...new Set([...(state.drawers||[]),...items.map(item=>generatedDrafts[Number(item.dataset.draft)].drawer)])];save();$('#lecture-modal').classList.add('hidden');renderHome();if(view==='drawers')renderDrawers();if(view==='library')renderLibrary();notify(`${items.length}개 문제가 서랍에 저장됐어요.`)};

  function exportBank(){const payload={format:'moa-question-bank',version:1,exportedAt:new Date().toISOString(),drawers:state.drawers,questions:state.questions};const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),anchor=document.createElement('a');anchor.href=URL.createObjectURL(blob);anchor.download=`moa-questions-${new Date().toISOString().slice(0,10)}.json`;anchor.click();setTimeout(()=>URL.revokeObjectURL(anchor.href),1000);notify('문제 세트 JSON을 내보냈어요.')}
  $('#export-btn').onclick=exportBank;$('#import-btn').onclick=()=>$('#file-input').click();$('#file-input').onchange=async event=>{const file=event.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text()),incoming=Array.isArray(data)?data:data.questions;if(!Array.isArray(incoming))throw new Error('문제 배열을 찾을 수 없습니다');const normalized=incoming.map((question,index)=>{if(!question.question||!Array.isArray(question.options)||question.options.length<2||!Number.isInteger(question.answer)||question.answer<0||question.answer>=question.options.length)throw new Error(`${index+1}번 문제 형식이 올바르지 않습니다`);return{id:question.id||`import-${Date.now()}-${index}`,category:String(question.category||'미분류').slice(0,40),drawer:String(question.drawer||question.category||'미분류').slice(0,60),question:String(question.question).slice(0,1000),options:question.options.map(String),answer:question.answer,explanation:String(question.explanation||'')}});const existing=new Set(state.questions.map(question=>question.id)),fresh=normalized.filter(question=>!existing.has(question.id));state.questions=[...fresh,...state.questions];state.drawers=[...new Set([...(state.drawers||[]),...(Array.isArray(data.drawers)?data.drawers:[]),...fresh.map(drawerName)])];save();renderHome();if(view==='drawers')renderDrawers();if(view==='library')renderLibrary();notify(`${fresh.length}개 문제를 가져왔어요.`)}catch(error){alert(`가져오기에 실패했어요. ${error.message}`)}finally{event.target.value=''}};

  $('#study-all').onclick=()=>startPractice();$('#study-random').onclick=()=>startPractice(null,'랜덤 연습');$('#review-wrong').onclick=()=>{const ids=state.wrong.slice();if(ids.length)startPractice(ids,'오답 복습')};$('#exit-practice').onclick=()=>setView('home');$$('[data-view]').forEach(button=>button.onclick=()=>setView(button.dataset.view));$('#add-question-library').onclick=openModal;
  window.addEventListener('keydown',event=>{if(!$('#lecture-modal').classList.contains('hidden')||!$('#question-modal').classList.contains('hidden')||view!=='practice')return;if(event.altKey&&(event.code==='Enter'||event.key==='Enter')){event.preventDefault();event.stopPropagation();toggleAnswerPreview();return}if(event.altKey&&event.key==='ArrowRight'){event.preventDefault();event.stopPropagation();movePractice(1);return}if(event.altKey&&event.key==='ArrowLeft'){event.preventDefault();event.stopPropagation();movePractice(-1)}},true);
  updateHeader();renderHome();
})();


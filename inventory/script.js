/* inventory.js */
'use strict';
(()=>{
  const {$,esc,fmt}=UI;let selectedId=FB.data.products.find(p=>!p.deleted)?.id||'',historyVersion='';
  const selected=()=>FB.data.products.find(p=>p.id===selectedId);
  function categories(){const value=$('categoryFilter').value;$('categoryFilter').innerHTML=UI.options([['','전체 포장 유형'],...FB.data.productCategories.map(f=>[f,f])],value);}
  function render(){UI.applyAccess();categories();const q=$('search').value.toLowerCase(),family=$('categoryFilter').value;
    const list=FB.data.products.filter(p=>!p.deleted&&(!p.archived||$('inventoryArchived').checked)&&(family===''||p.category===family)&&(p.name.toLowerCase().includes(q)||p.id.toLowerCase().includes(q)));
    if(!list.some(p=>p.id===selectedId)){selectedId=list[0]?.id||'';historyVersion='';}const p=selected();
    $('materialCount').textContent=list.length+'종';$('products').innerHTML=list.map(p=>`<button type="button" class="product ${p.id===selectedId?'active':''}" aria-pressed="${p.id===selectedId}" data-material="${esc(p.id)}"><strong>${esc(p.name)}</strong><span>${esc(p.id)} · ${p.sample?'샘플':'본품'} · ${esc(p.category)}${p.archived?' · 단종':''}</span></button>`).join('')||'<p class="empty">검색 결과가 없습니다.</p>';
    $('inventoryContent').hidden=!p;$('inventoryEmpty').hidden=!!p;if(!p)return;
    $('materialKind').textContent=p.sample?'샘플':'본품';$('productName').textContent=p.name;$('productCode').textContent=p.id+(p.archived?' · 단종':'');$('total').textContent=fmt(p.finished)+'개';const visible=p.versions.filter(v=>!v.deleted&&(!$('hideStoppedVersions').checked||v.state==='사용'));
    $('visibleVersionCount').textContent='총 '+visible.length+'개 버전';
    $('productVersions').innerHTML=visible.map(v=>`<tr><th scope="row">${esc(v.id)}</th><td><span class="state ${FB.versionStatus(v)==='중단'?'blocked':''}">${esc(FB.versionStatus(v))}</span></td><td class="num inventory-version-qty">${fmt(v.qty)}<small> 개</small></td><td><div class="inventory-workflow">${UI.productVersionActions(p,v)}<button type="button" class="version-history-button" data-version-history="${esc(v.id)}" aria-label="${esc(v.id)} 생산·출고 내역">내역</button></div></td><td>${UI.versionActions('product',p.id,v.id)}</td></tr>`).join('')||'<tr><td colspan="5" class="empty">표시할 버전이 없습니다.</td></tr>';
    const productions=FB.data.productions.filter(x=>x.pid===p.id),shipments=FB.data.transactions.filter(t=>t.pid===p.id&&t.type==='완제품 출고');
    $('available').textContent=fmt(productions.filter(x=>!x.cancelled).reduce((n,x)=>n+x.q,0))+'개';$('versionCount').textContent=fmt(shipments.reduce((n,x)=>n+x.qty,0))+'개';
    const rows=[...productions.map(x=>({date:x.date,type:x.cancelled?'생산 취소':'생산 완료',versionId:x.vid||'V01',vid:(x.vid||'V01')+' · '+x.lot,qty:x.q,person:x.person,note:x.id+' · '+(x.note||'')})),...shipments.map(t=>({...t,versionId:t.vid||'V01'}))].sort((a,b)=>a.date.localeCompare(b.date));
    const versionIds=[...new Set([...p.versions.map(v=>v.id),...rows.map(r=>r.versionId)])];
    if(historyVersion&&!versionIds.includes(historyVersion))historyVersion='';
    $('historyVersion').innerHTML=UI.options([['','전체 버전'],...versionIds.map(v=>[v,v])],historyVersion);
    $('historyContext').textContent=p.name+' · '+(historyVersion||'전체 버전')+'의 생산·출고 내역';
    $('history').innerHTML=rows.filter(t=>(!historyVersion||t.versionId===historyVersion)&&(!$('historyType').value||t.type===$('historyType').value)).reverse().map(t=>`<tr><td>${esc(t.date)}</td><td>${esc(t.type)}</td><td>${esc(t.vid)}</td><td class="num">${t.type==='완제품 출고'?'−':t.type==='생산 취소'?'':'＋'}${fmt(t.qty)}</td><td>${esc(t.person)}</td><td>${esc(t.note)}</td></tr>`).join('')||'<tr><td colspan="6" class="empty">생산·출고 기록이 없습니다.</td></tr>';
    $('editSelectedProduct').disabled=!FB.canAdmin();$('deleteSelectedProduct').disabled=!FB.canAdmin();
    UI.applyAccess();$('addProductVersion').disabled=!FB.canAdmin()||!!p.archived;
  }
  function openOut(vid){if(!UI.allowShipping())return;const p=selected();$('outProduct').textContent=p.name+' · '+vid;$('outVersion').innerHTML=UI.options(p.versions.filter(v=>!v.deleted&&v.state==='사용'&&v.id===vid).map(v=>[v.id,v.id+' · '+fmt(v.qty)+'개']),vid);$('outVersion').disabled=true;$('outQty').value='';$('outNote').value='';$('outDate').value=FB.day();$('outPerson').value=FB.user()?.name||'';$('outError').textContent='';$('outDialog').showModal();}
  $('historyType').onchange=render;$('resetCatalog').onclick=()=>{$('search').value='';$('categoryFilter').value='';$('inventoryArchived').checked=false;render();};
  $('inventoryArchived').onchange=render;$('search').oninput=render;$('categoryFilter').onchange=render;
  $('products').onclick=e=>{const b=e.target.closest('[data-material]');if(b){selectedId=b.dataset.material;historyVersion='';$('historyType').value='';$('productMore').open=false;render();}};
  $('editSelectedProduct').onclick=()=>{if(UI.allowWrite())CatalogEditor.open(selectedId);};
  $('deleteSelectedProduct').onclick=()=>{if(!UI.allowWrite())return;$('productMore').open=false;CatalogEditor.remove(selectedId);};
  function showTab(history){$('versionsPanel').hidden=history;$('historyPanel').hidden=!history;for(const [id,active] of [['versionsTab',!history],['historyTab',history]]){$(id).setAttribute('aria-selected',String(active));$(id).tabIndex=active?0:-1;}}
  $('versionsTab').onclick=()=>showTab(false);$('historyTab').onclick=()=>showTab(true);
  for(const id of ['versionsTab','historyTab'])$(id).addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const history=e.key==='End'||(e.key!=='Home'&&id==='versionsTab');showTab(history);$(history?'historyTab':'versionsTab').focus();}});
  $('historyVersion').onchange=()=>{historyVersion=$('historyVersion').value;render();};
  $('clearHistoryFilter').onclick=()=>{historyVersion='';$('historyType').value='';render();};
  $('productVersions').addEventListener('click',e=>{const button=e.target.closest('[data-version-history]');if(!button)return;historyVersion=button.dataset.versionHistory;$('historyType').value='';render();showTab(true);$('historyTab').focus();});
  $('closeOut').onclick=()=>$('outDialog').close();
  $('outForm').onsubmit=e=>{e.preventDefault();try{FB.shipProduct({pid:selectedId,vid:$('outVersion').value,qty:Number($('outQty').value),date:$('outDate').value,person:$('outPerson').value,note:$('outNote').value});$('outDialog').close();UI.toast('완제품 출고와 재고를 반영했습니다.');}catch(err){$('outError').textContent=err.message;render();}};
  let versionTarget='';
  $('addProductVersion').onclick=()=>{if(!FB.canAdmin()){UI.toast('발주팀 권한으로 버전을 추가할 수 있습니다.');return;}const p=selected();if(!p||p.archived){UI.toast('사용 중인 완제품을 선택하세요.');return;}versionTarget=p.id;$('productVersionName').textContent=p.name;$('newProductVersion').value='';$('productVersionError').textContent='';$('productVersionDialog').showModal();};
  $('closeProductVersion').onclick=()=>$('productVersionDialog').close();$('productVersionForm').onsubmit=e=>{e.preventDefault();try{FB.addProductVersion(versionTarget,$('newProductVersion').value);$('productVersionDialog').close();UI.toast('완제품 버전을 추가했습니다.');}catch(err){$('productVersionError').textContent=err.message;}};
  CatalogEditor.bind({kind:'product',selected,saved:id=>{$('search').value='';$('categoryFilter').value='';$('inventoryArchived').checked=!!FB.data.products.find(p=>p.id===id)?.archived;selectedId=id;render();}});
  let bomEditing=false;
  function bomMode(edit,viewOnly=false){
    const editing=edit&&FB.canAdmin(),isBom=edit||viewOnly;
    bomEditing=editing;
    $('productionDialog').classList.toggle('bom-readonly-mode',isBom);
    $('productionDialog').classList.toggle('bom-settings-mode',isBom);
    $('productionTitle').textContent=isBom?'BOM':'생산 등록';
    $('productionInput').hidden=isBom;
    $('bomEditControls').hidden=!editing;
    $('bomManageHeading').hidden=false;
    $('bomManageHeading').style.visibility=editing?'visible':'hidden';
    $('toggleBomEdit').hidden=!isBom;$('toggleBomEdit').disabled=!FB.canAdmin();$('toggleBomEdit').title=FB.canAdmin()?'':'발주팀 권한이 필요합니다.';
    $('toggleBomEdit').textContent=editing?'수정 완료':'수정';
    $('toggleBomEdit').setAttribute('aria-pressed',String(editing));
    document.querySelectorAll('.production-histories').forEach(el=>el.hidden=isBom);
    document.querySelector('[form="productionForm"]').hidden=isBom;
    BOMView.bind(editing);
  }
  
  $('toggleBomEdit').onclick=()=>{if(!UI.allowWrite())return;bomMode(!bomEditing,true);};
  $('hideStoppedVersions').onchange=render;
  UI.bindVersionManagement('productVersions','product');
  BOMView.bind(false);
  function history(){
    $('productionHistory').innerHTML=FB.data.productions.slice().reverse().map(r=>`<tr><td>${r.id}</td><td>${esc(r.name)}<br><small>${esc(r.bom)}</small></td><td>${fmt(r.q)}</td><td>${esc(r.date)}</td><td>${esc(r.lot)}</td><td>${esc(r.person)}</td><td>${esc(r.note)||'—'}</td><td>${r.cancelled?'취소됨':`완료 <button ${FB.canAdmin()?'':'disabled'} data-cancel="${r.id}">생산 취소</button>`}</td></tr>`).join('')||'<tr><td colspan="8" class="empty">생산을 등록하면 내역이 표시됩니다.</td></tr>';
    $('productionTransactions').innerHTML=FB.data.transactions.filter(t=>t.production).slice().reverse().map(t=>`<tr><td>${esc(t.date)}</td><td>${esc(t.type)}</td><td>${esc(t.slot)} · ${esc(t.name)}</td><td>${esc(t.vid)}</td><td class="num">${UI.minus(t.type)?'−':'＋'}${fmt(t.qty)}</td><td>${esc(t.production)}</td></tr>`).join('')||'<tr><td colspan="6" class="empty">생산 시 부자재 사용 내역이 생성됩니다.</td></tr>';
  }
  function openProduction(vid){if(!UI.allowWrite())return;try{bomMode(false);BOMView.select(selectedId,vid);$('productionDate').value=FB.day();$('productionPerson').value=FB.user()?.name||'';$('productionError').textContent='';history();$('productionDialog').showModal();}catch(err){UI.toast('생산 화면을 열 수 없습니다. '+err.message);}}
  $('productVersions').addEventListener('click',e=>{const b=e.target.closest('[data-version-workflow]');if(!b||b.disabled)return;const vid=b.dataset.vid,p=selected(),v=p?.versions.find(v=>v.id===vid&&!v.deleted);if(!v)return;const action=b.dataset.versionWorkflow;if(action==='bom'){bomMode(false,true);BOMView.select(selectedId,vid);$('productionDialog').showModal();}else if(!p.archived){if(action==='produce')openProduction(vid);else if(action==='ship'&&FB.versionStatus(v)!=='중단')openOut(vid);}});
  for(const id of ['closeProduction','cancelProductionDialog'])$(id).onclick=()=>$('productionDialog').close();
  $('productionForm').onsubmit=e=>{e.preventDefault();try{FB.produce({pid:BOMView.pid,index:BOMView.index,vid:$('productionVersion').value,qty:Number($('productionQty').value),date:$('productionDate').value,lot:$('productionLot').value,person:$('productionPerson').value,note:$('productionNote').value});$('productionError').textContent='';$('productionDialog').close();UI.toast('생산과 부자재 사용을 등록했습니다.');}catch(err){$('productionError').textContent=err.message;render();BOMView.render();}};
  $('productionHistory').onclick=e=>{const b=e.target.closest('[data-cancel]');if(!b)return;if(!UI.allowWrite())return;if(!confirm('이 생산을 취소할까요? 완제품 재고를 되돌리고 사용한 부자재를 복원합니다.'))return;try{FB.cancelProduction(b.dataset.cancel);UI.toast('생산을 취소하고 재고를 복원했습니다.');}catch(err){$('productionError').textContent=err.message;}};
  window.addEventListener('fb-data',()=>{render();history();if($('productionDialog').open)BOMView.render();});render();history();
})();




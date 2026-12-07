'use strict';
const form=document.querySelector('form'), output=document.querySelector('output'), button=form.querySelector('button');
form.addEventListener('submit',async event=>{
 event.preventDefault();
 const id=form.employee.value.trim(), password=form.password.value;
 if(!/^(?:\d{4,20}|fireballadmin)$/.test(id)){output.textContent='사번 또는 관리자 아이디를 확인해 주세요.';return;}
 const {url,key}=window.FB_AUTH_CONFIG;
 button.disabled=true;output.textContent='확인 중…';
 try{
  const r=await fetch(url+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({email:id+'@staff.fireball.invalid',password}),cache:'no-store',redirect:'error'});
  if(!r.ok){
   const error=await r.json().catch(()=>({}));
   const messages={email_not_confirmed:'계정의 이메일 확인이 완료되지 않았습니다. 수파베이스 사용자 목록에서 확인 상태를 확인해 주세요.',invalid_credentials:'사번 또는 수파베이스에 설정한 비밀번호가 일치하지 않습니다.',email_provider_disabled:'수파베이스의 이메일 로그인 기능이 꺼져 있습니다.',user_banned:'이 계정은 정지 상태입니다.',captcha_failed:'수파베이스에 추가 인증 설정이 필요합니다.'};
   output.textContent=(Object.hasOwn(messages,error.error_code)?messages[error.error_code]:'')||(r.status===429?'잠시 후 다시 시도해 주세요.':r.status>=500?'수파베이스 서비스 오류입니다.':'로그인이 거절되었습니다.');
   const code=error.error_code;
   if(typeof code==='string'&&/^[a-z_]{1,60}$/.test(code))output.textContent+=' ('+code+')';
   return;
  }
  const data=await r.json(), staff=data.user?.app_metadata?.fireball_staff;
  const valid=!!data.access_token&&staff?.employee_id===id&&(id!=='fireballadmin'||staff.role==='admin')&&['user','manager','admin'].includes(staff.role);
  let databaseStatus='';
  if(valid && new URL(location.href).searchParams.get('database')==='1'){
   try{
    const probe=crypto.randomUUID();
    const id=data.user.id;
    const endpoint=url+'/rest/v1/fireball_connection_check';
    const headers={apikey:key,Authorization:'Bearer '+data.access_token};
    const write=await fetch(endpoint+'?on_conflict=user_id',{method:'POST',headers:{...headers,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({user_id:id,probe}),cache:'no-store',redirect:'error'});
    if(!write.ok) throw new Error('write');
    const read=await fetch(endpoint+'?select=probe&user_id=eq.'+encodeURIComponent(id),{headers,cache:'no-store',redirect:'error'});
    if(!read.ok || (await read.json())[0]?.probe!==probe) throw new Error('read');
    databaseStatus=' 수파베이스 데이터 저장 및 조회 확인 완료.';
   }catch{databaseStatus=' 로그인은 성공했지만 데이터 저장·조회는 확인하지 못했습니다. 테스트용 SQL이 적용됐는지 확인해 주세요.';}
  }
  if(data.access_token){
   try{await fetch(url+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+data.access_token},redirect:'error'});}catch{}
  }
  output.textContent=valid?'사번 로그인 확인 완료. 운영 포털 로그인은 변경되지 않았습니다.'+databaseStatus:'인증은 됐지만 포털 사번 또는 권한 설정을 확인해야 합니다.';
 }catch{output.textContent='수파베이스에 연결하지 못했습니다.';}
 finally{form.password.value='';button.disabled=false;}
});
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
  if(data.access_token){
   try{await fetch(url+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+data.access_token},redirect:'error'});}catch{}
  }
  output.textContent=valid?'사번 로그인 확인 완료. 운영 포털 로그인은 변경되지 않았습니다.':'인증은 됐지만 포털 사번 또는 권한 설정을 확인해야 합니다.';
 }catch{output.textContent='수파베이스에 연결하지 못했습니다.';}
 finally{form.password.value='';button.disabled=false;}
});
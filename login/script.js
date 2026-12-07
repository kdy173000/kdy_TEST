function toggleTheme() {
  const h = document.documentElement;
  const dark = h.dataset.theme === 'dark';
  h.dataset.theme = dark ? 'light' : 'dark';
  document.getElementById('t-ico').textContent = '◐';
  document.getElementById('t-lbl').textContent = dark ? '다크 모드' : '라이트 모드';
}

let pending=false;
async function doLogin() {
  if(pending)return;
  const id=document.getElementById('userId').value.trim();
  const password=document.getElementById('userPw').value;
  const err=document.getElementById('errMsg');
  const cfg=window.FB_AUTH_CONFIG;
  if(!id||!password){err.textContent='사번과 비밀번호를 입력해 주세요.';return;}
  if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(cfg?.url||'')||!/^sb_publishable_[\w-]+$/.test(cfg?.key||'')){
    err.textContent='공용 로그인 연결 설정이 필요합니다.';return;
  }
  if(!/^(?:\d{4,20}|fireballadmin)$/.test(id)){err.textContent='사번 또는 관리자 아이디를 확인해 주세요.';return;}
  pending=true;err.textContent='';
  try {
    const response=await fetch(cfg.url+'/auth/v1/token?grant_type=password',{
      method:'POST',headers:{apikey:cfg.key,'Content-Type':'application/json'},
      body:JSON.stringify({email:id+'@staff.fireball.invalid',password}),cache:'no-store'
    });
    if(response.status===429){err.textContent='잠시 후 다시 시도해 주세요.';return;}
    if(!response.ok){err.textContent=response.status>=500?'로그인 서비스에 일시적인 문제가 있습니다.':'사번 또는 비밀번호를 확인해 주세요.';return;}
    const data=await response.json();
    const staff=data.user?.app_metadata?.fireball_staff;
    if(!data.access_token||staff?.employee_id!==id||(id==='fireballadmin'&&staff.role!=='admin')||!['user','manager','admin'].includes(staff.role)){
      err.textContent='직원 계정 설정을 관리자에게 확인해 주세요.';return;
    }
    window.FBSession.start({id,name:typeof staff.name==='string'?staff.name:id,role:staff.role,
      perms:Array.isArray(staff.perms)?staff.perms.filter(x=>typeof x==='string'):[]});
    window.location.href=staff.role==='admin'?'../admin/main/index.html':'../main/index.html';
  }catch{err.textContent='로그인 서비스에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.';}
  finally{pending=false;}
}

{
  const input = document.getElementById('userPw');
  const button = document.getElementById('passwordVisibility');
  if (input && button) button.addEventListener('click', () => {
    const visible = input.type === 'password';
    input.type = visible ? 'text' : 'password';
    button.setAttribute('aria-pressed', String(visible));
    button.title = visible ? '비밀번호 숨기기' : '비밀번호 보기';
  });
}


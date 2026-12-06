function toggleTheme() {
  const h = document.documentElement;
  const dark = h.dataset.theme === 'dark';
  h.dataset.theme = dark ? 'light' : 'dark';
  document.getElementById('t-ico').textContent = '◐';
  document.getElementById('t-lbl').textContent = dark ? '다크 모드' : '라이트 모드';
}

const FIXED_ACCOUNTS = [
  { id: 'fireballadmin', pw: 'adminfireball', role: 'admin', redirect: '../admin/main/index.html' },
  { id: '23060801', pw: '940214', role: 'manager', name: '김다영', redirect: '../main/index.html' },
];

function getAllAccounts() {
  const raw = localStorage.getItem('fb_accounts');
  let stored;
  try { stored = raw === null ? [] : JSON.parse(raw); }
  catch { throw new Error('저장된 계정 정보를 읽지 못했습니다. 데이터를 삭제하지 말고 관리자에게 문의해 주세요.'); }
  if (!Array.isArray(stored) || stored.some(a => !a || typeof a !== 'object' || a.id == null || a.pw == null)) {
    throw new Error('저장된 계정 정보의 형식을 확인해야 합니다. 데이터를 삭제하지 말고 관리자에게 문의해 주세요.');
  }
  const accounts = new Map(FIXED_ACCOUNTS.map(a => [String(a.id), {...a}]));
  const adminPassword = localStorage.getItem('admin_account_pw');
  if (adminPassword !== null) accounts.get('fireballadmin').pw = adminPassword;
  // Saved account edits replace the original entry, including its password and permissions.
  for (const account of stored) accounts.set(String(account.id), {...account, id:String(account.id)});
  return [...accounts.values()];
}

function doLogin() {
  const id = document.getElementById('userId').value.trim();
  const pw = document.getElementById('userPw').value;
  const err = document.getElementById('errMsg');
  err.textContent = '';
  if (!id) { err.textContent = '아이디를 입력해 주세요.'; return; }
  if (!pw) { err.textContent = '비밀번호를 입력해 주세요.'; return; }
  try {
    const account = getAllAccounts().find(a => a.id === id && String(a.pw) === pw);
    if (!account) {
      err.textContent = '아이디 또는 비밀번호가 올바르지 않습니다. 직접 등록한 계정은 등록했던 브라우저에서만 사용할 수 있습니다.';
      return;
    }
    const perms = Array.isArray(account.perms) ? account.perms.filter(p => typeof p === 'string') : [];
    const isAdmin = account.role === 'admin' || perms.includes('관리자');
    if (!window.FBSession?.start) throw new Error('로그인 기능을 불러오지 못했습니다. 새로고침 후 다시 시도해 주세요.');
    window.FBSession.start({ id: account.id, role: isAdmin ? 'admin' : (account.role || 'user'), name: account.name || account.id, perms });
    window.location.href = isAdmin ? '../admin/main/index.html' : '../main/index.html';
  } catch (error) {
    err.textContent = error.name === 'SecurityError' || error.name === 'QuotaExceededError'
      ? '브라우저 저장소를 사용할 수 없어 로그인하지 못했습니다. 사이트 데이터 저장 허용 여부를 확인해 주세요.'
      : error.message || '로그인을 처리하지 못했습니다. 새로고침 후 다시 시도해 주세요.';
  }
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


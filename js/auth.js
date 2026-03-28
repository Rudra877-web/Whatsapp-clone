let selectedAvatar = '😀';

function showTab(tab) {
  document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(tab === 'login' ? 'loginForm' : 'registerForm').classList.add('active');
  document.querySelectorAll('.tab-btn')[tab === 'login' ? 0 : 1].classList.add('active');
}

function pickAv(el) {
  document.querySelectorAll('.av-opt').forEach(a => a.classList.remove('selected'));
  el.classList.add('selected');
  selectedAvatar = el.textContent;
}

function togglePass(id, btn) {
  const inp = document.getElementById(id);
  inp.type = inp.type === 'password' ? 'text' : 'password';
  btn.textContent = inp.type === 'password' ? '👁' : '🙈';
}

function getUsers() { return JSON.parse(localStorage.getItem('cw_users') || '{}'); }
function saveUsers(u) { localStorage.setItem('cw_users', JSON.stringify(u)); }

function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value.trim().toLowerCase();
  const pass = document.getElementById('loginPass').value;
  const users = getUsers();
  if (!users[email]) { shake('loginForm'); alert('No account with this email.'); return; }
  if (users[email].password !== btoa(pass)) { shake('loginForm'); alert('Wrong password.'); return; }
  localStorage.setItem('cw_current', email);
  window.location.href = 'chat.html';
}

function handleRegister(e) {
  e.preventDefault();
  const name = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim().toLowerCase();
  const pass = document.getElementById('regPass').value;
  const users = getUsers();
  if (users[email]) { shake('registerForm'); alert('Email already registered.'); return; }
  users[email] = { name, email, password: btoa(pass), avatar: selectedAvatar, status: 'Hey there! I am using ChatWave 👋', createdAt: Date.now() };
  saveUsers(users);
  localStorage.setItem('cw_current', email);
  window.location.href = 'chat.html';
}

function shake(id) {
  const el = document.getElementById(id);
  el.style.animation = 'none';
  setTimeout(() => { el.style.animation = 'shake .4s ease'; }, 10);
}

const s = document.createElement('style');
s.textContent = `@keyframes shake{0%,100%{transform:translateX(0)}20%{transform:translateX(-8px)}40%{transform:translateX(8px)}60%{transform:translateX(-6px)}80%{transform:translateX(6px)}}`;
document.head.appendChild(s);

const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const tabLogin = document.getElementById('tabLogin');
const tabRegister = document.getElementById('tabRegister');
const btnLogin = document.getElementById('btnLogin');
const btnRegister = document.getElementById('btnRegister');

function show(element) { element.classList.remove('hidden'); }
function hide(element) { element.classList.add('hidden'); }

function setAuthMessage(text, ok = false) {
  const msg = document.getElementById('authMessage');
  msg.style.color = ok ? 'green' : '#bb2525';
  msg.textContent = text;
}

function switchTab(tab) {
  if (tab === 'login') {
    tabLogin.classList.add('active');
    tabRegister.classList.remove('active');
    show(loginForm);
    hide(registerForm);
  } else {
    tabRegister.classList.add('active');
    tabLogin.classList.remove('active');
    show(registerForm);
    hide(loginForm);
  }
}

tabLogin.onclick = () => switchTab('login');
tabRegister.onclick = () => switchTab('register');

btnRegister.onclick = async () => {
  const name = document.getElementById('registerName').value.trim();
  const email = document.getElementById('registerEmail').value.trim();
  const password = document.getElementById('registerPassword').value;

  if (!name || !email || !password) {
    setAuthMessage('Please fill in all fields');
    return;
  }

  const res = await fetch('/api/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password })
  });
  const data = await res.json();

  if (!res.ok) {
    setAuthMessage(data.error);
    return;
  }

  setAuthMessage('Account created successfully! Please login.', true);
  switchTab('login');
};

btnLogin.onclick = async () => {
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;

  if (!email || !password) {
    setAuthMessage('Please enter email and password');
    return;
  }

  const res = await fetch('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();

  if (!res.ok) {
    setAuthMessage(data.error);
    return;
  }

  // Store user data in localStorage
  localStorage.setItem('currentUser', JSON.stringify(data));
  localStorage.setItem('isLoggedIn', 'true');

  // Redirect to main page
  window.location.href = 'index.html';
};
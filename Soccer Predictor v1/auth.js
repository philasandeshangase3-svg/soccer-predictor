// auth.js
const ageModal = document.getElementById('ageModal');
const ageInput = document.getElementById('ageInput');
const ageCheckBtn = document.getElementById('ageCheckBtn');
const ageError = document.getElementById('ageError');

const authContainer = document.getElementById('authContainer');
const authTitle = document.getElementById('authTitle');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const authBtn = document.getElementById('authBtn');
const switchAuth = document.getElementById('switchAuth');
const authError = document.getElementById('authError');

const mainApp = document.getElementById('mainApp');

let isLogin = true;

// -------------------------
// Age Verification
// -------------------------
ageCheckBtn.addEventListener('click', () => {
  const age = parseInt(ageInput.value);
  if (isNaN(age) || age < 18) {
    ageError.textContent = 'You must be 18 or older to enter.';
    return;
  }
  ageModal.style.display = 'none';
  authContainer.classList.remove('hidden');
});

// -------------------------
// Toggle Login/Signup
// -------------------------
switchAuth.addEventListener('click', () => {
  isLogin = !isLogin;
  authTitle.textContent = isLogin ? 'Login' : 'Signup';
  authBtn.textContent = isLogin ? 'Login' : 'Signup';
  switchAuth.textContent = isLogin ? 'Signup' : 'Login';
});

// -------------------------
// Login / Signup Handler
// -------------------------
authBtn.addEventListener('click', async () => {
  const username = usernameInput.value.trim();
  const password = passwordInput.value.trim();
  if (!username || !password) {
    authError.textContent = 'Please enter username and password';
    return;
  }

  const endpoint = isLogin ? '/api/auth/login' : '/api/auth/signup';

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();

    if (!data.success) {
      authError.textContent = data.message || data.error || 'Error';
      return;
    }

    // Login successful
    authContainer.classList.add('hidden');
    mainApp.classList.remove('hidden');
  } catch (err) {
    authError.textContent = 'Network error';
  }
});

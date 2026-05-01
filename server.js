// AETHER Backend — Register / Login + Static files
// Запуск: node server.js

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const USERS_FILE = path.join(__dirname, 'users.json');

app.use(cors());
app.use(express.json());

// ─── Отдаём статические файлы (index.html, favicon.svg) ───────────────────
app.use(express.static(__dirname));

// ─── Helpers ───────────────────────────────────────────────────────────────
function loadUsers() {
  if (!fs.existsSync(USERS_FILE)) return {};
  try { return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8')); }
  catch { return {}; }
}

function saveUsers(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
}

function hashPassword(password, email) {
  return crypto.createHash('sha256').update(password + email).digest('hex');
}

// ─── API: Регистрация ──────────────────────────────────────────────────────
app.post('/api/register', (req, res) => {
  const { email, password } = req.body;

  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'Введи корректный email' });
  }
  if (!password || password.length < 6) {
    return res.status(400).json({ error: 'Пароль должен быть минимум 6 символов' });
  }

  const users = loadUsers();

  if (users[email]) {
    return res.status(409).json({ error: 'Этот email уже зарегистрирован. Войди в аккаунт.' });
  }

  users[email] = {
    email,
    password: hashPassword(password, email),
    created: new Date().toISOString()
  };

  saveUsers(users);
  res.json({ success: true, message: 'Регистрация успешна!' });
});

// ─── API: Вход ─────────────────────────────────────────────────────────────
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Заполни все поля' });
  }

  const users = loadUsers();

  if (!users[email]) {
    return res.status(404).json({ error: 'Пользователь не найден. Зарегистрируйся.' });
  }

  if (users[email].password !== hashPassword(password, email)) {
    return res.status(401).json({ error: 'Неверный пароль' });
  }

  res.json({ success: true, message: 'Вход выполнен!' });
});

// ─── SPA fallback: любой незнакомый путь → index.html ─────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`AETHER запущен на http://localhost:${PORT}`);
});

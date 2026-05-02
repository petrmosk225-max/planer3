// AETHER Backend - Email Verification Server
// Запуск: node server.js

const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Временное хранилище кодов (в продакшене использовать Redis или БД)
const verificationCodes = new Map();

// Настройка email транспорта (замени на свои данные)
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: 'your-email@gmail.com', // Замени на свой email
    pass: 'your-app-password'      // Замени на пароль приложения Gmail
  }
});

// Эндпоинт для отправки кода
app.post('/api/send-code', async (req, res) => {
  const { email } = req.body;

  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'Некорректный email' });
  }

  // Генерация 6-значного кода
  const code = Math.floor(100000 + Math.random() * 900000).toString();

  // Сохранение кода на 10 минут
  verificationCodes.set(email, {
    code,
    expires: Date.now() + 10 * 60 * 1000
  });

  // Отправка email
  try {
    await transporter.sendMail({
      from: '"AETHER Planner" <your-email@gmail.com>',
      to: email,
      subject: 'Код подтверждения AETHER',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h1 style="color: #2C2C2C; font-size: 32px; margin-bottom: 20px;">AETHER</h1>
          <p style="color: #4A4A4A; font-size: 16px; line-height: 1.6;">
            Твой код подтверждения:
          </p>
          <div style="background: #F5F0E8; padding: 20px; border-radius: 12px; text-align: center; margin: 20px 0;">
            <span style="font-size: 36px; font-weight: bold; color: #2C2C2C; letter-spacing: 8px;">
              ${code}
            </span>
          </div>
          <p style="color: #8C8680; font-size: 14px;">
            Код действителен 10 минут.
          </p>
        </div>
      `
    });

    res.json({ success: true, message: 'Код отправлен' });
  } catch (error) {
    console.error('Ошибка отправки email:', error);
    res.status(500).json({ error: 'Не удалось отправить код' });
  }
});

// Эндпоинт для проверки кода
app.post('/api/verify-code', (req, res) => {
  const { email, code } = req.body;

  const stored = verificationCodes.get(email);

  if (!stored) {
    return res.status(400).json({ error: 'Код не найден' });
  }

  if (Date.now() > stored.expires) {
    verificationCodes.delete(email);
    return res.status(400).json({ error: 'Код истёк' });
  }

  if (stored.code !== code) {
    return res.status(400).json({ error: 'Неверный код' });
  }

  // Код верный - удаляем его
  verificationCodes.delete(email);

  res.json({ success: true, message: 'Вход выполнен' });
});

// Очистка истёкших кодов каждые 5 минут
setInterval(() => {
  const now = Date.now();
  for (const [email, data] of verificationCodes.entries()) {
    if (now > data.expires) {
      verificationCodes.delete(email);
    }
  }
}, 5 * 60 * 1000);

app.listen(PORT, () => {
  console.log(`AETHER Backend запущен на http://localhost:${PORT}`);
});

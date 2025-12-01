import { VK } from 'vk-io';
import dotenv from 'dotenv';
import express from 'express';
import { storage } from './storage.js';
import { IpManager } from './ip-manager.js';
import { messages } from './messages.js';

// Загрузка переменных окружения
dotenv.config();

const VK_TOKEN = process.env.VK_TOKEN;
const VK_GROUP_ID = process.env.VK_GROUP_ID;
const VK_ADMIN_CHAT_ID = process.env.VK_ADMIN_CHAT_ID;
const API_URL = process.env.API_URL || 'http://localhost:5000';
const BOT_SECRET = process.env.BOT_SECRET || 'default-secret';
const BOT_PORT = parseInt(process.env.BOT_PORT || '5001');
const MAX_IPS_PER_WEEK = parseInt(process.env.MAX_IPS_PER_WEEK || '1');

if (!VK_TOKEN || !VK_GROUP_ID) {
    console.error('❌ Ошибка: VK_TOKEN и VK_GROUP_ID должны быть указаны в .env файле');
    process.exit(1);
}

// Инициализация VK API
const vk = new VK({
    token: VK_TOKEN,
    pollingGroupId: parseInt(VK_GROUP_ID),
});

// Инициализация IP менеджера
const ipManager = new IpManager(API_URL, BOT_SECRET);

// Инициализация Express сервера для приема уведомлений
const app = express();
app.use(express.json());

console.log('🤖 VK бот запускается...');
console.log(`📊 Лимит IP: ${MAX_IPS_PER_WEEK} в неделю`);
console.log(`🌐 API URL: ${API_URL}`);

/**
 * Эндпоинт для уведомлений о результатах теста
 */
app.post('/internal/notify-result', async (req, res) => {
    try {
        const { nickname, ip, result, vkUserId, vkName } = req.body;

        if (!VK_ADMIN_CHAT_ID) {
            console.warn('⚠️ Получен результат теста, но VK_ADMIN_CHAT_ID не настроен');
            return res.status(200).json({ success: true, warning: 'No admin chat configured' });
        }

        const message = messages.adminResultNotification(nickname || 'Неизвестно', ip, result, vkUserId, vkName);

        await vk.api.messages.send({
            peer_id: parseInt(VK_ADMIN_CHAT_ID),
            message: message,
            random_id: Date.now(),
        });

        console.log(`🔔 Уведомление о результате отправлено в чат ${VK_ADMIN_CHAT_ID}`);
        res.json({ success: true });
    } catch (error) {
        console.error('Ошибка при отправке уведомления админу:', error);
        res.status(500).json({ error: 'Internal bot error' });
    }
});

/**
 * Обработчик приветствия новых участников в беседе
 */
vk.updates.on('chat_invite_user', async (context) => {
    try {
        const invitedUserId = context.eventMemberId;

        // Получаем информацию о пользователе
        const [user] = await vk.api.users.get({
            user_ids: [invitedUserId!.toString()],
        });

        if (!user) {
            return;
        }

        const greetingMessage = messages.greeting(user.first_name)
            .replace('{groupId}', VK_GROUP_ID);

        await context.send(greetingMessage);

        console.log(`👋 Приветствие отправлено для ${user.first_name} ${user.last_name} (ID: ${user.id})`);
    } catch (error) {
        console.error('Ошибка при отправке приветствия:', error);
    }
});

/**
 * Обработчик личных сообщений
 */
vk.updates.on('message_new', async (context) => {
    try {
        // Игнорируем сообщения из бесед
        if (context.isChat) {
            return;
        }

        const userId = context.senderId;
        const messageText = context.text || '';

        console.log(`📩 Получено сообщение от пользователя ${userId}: "${messageText}"`);

        // Приветствие при первом сообщении или команде /start
        if (messageText.toLowerCase() === '/start' || messageText.toLowerCase() === 'привет') {
            await context.send(messages.privateGreeting);
            return;
        }

        // Парсинг сообщения (Ник + IP)
        const parsed = ipManager.parseMessage(messageText);

        if (!parsed) {
            await context.send(messages.invalidFormat);
            console.log(`❌ Неверный формат сообщения от пользователя ${userId}`);
            return;
        }

        const { nickname, ip } = parsed;
        console.log(`🔍 Обнаружен IP: ${ip}, Ник: ${nickname} от пользователя ${userId}`);

        // Проверка, был ли IP уже добавлен
        if (storage.hasIpBeenAdded(userId, ip)) {
            await context.send(messages.ipAlreadyAdded(ip));
            console.log(`ℹ️ IP ${ip} уже был добавлен пользователем ${userId}`);
            return;
        }

        // Проверка лимита
        if (!storage.canAddIp(userId, MAX_IPS_PER_WEEK)) {
            await context.send(messages.limitReached);
            console.log(`⛔ Пользователь ${userId} достиг лимита`);
            return;
        }

        // Получаем информацию о пользователе из VK
        let vkName = 'Unknown';
        try {
            const [user] = await vk.api.users.get({
                user_ids: [userId.toString()],
            });
            if (user) {
                vkName = `${user.first_name} ${user.last_name}`;
            }
        } catch (vkError) {
            console.error('Ошибка получения данных пользователя VK:', vkError);
        }

        // Добавление IP в whitelist через API
        const success = await ipManager.addToWhitelist(ip, nickname, userId, vkName);

        if (success) {
            // Сохраняем в локальное хранилище
            storage.addIp(userId, ip);

            const remaining = storage.getRemainingAttempts(userId, MAX_IPS_PER_WEEK);
            const successMessage = messages.ipAdded(ip, nickname);

            await context.send(successMessage);
            console.log(`✅ IP ${ip} успешно добавлен для пользователя ${userId} (${vkName}). Осталось попыток: ${remaining}`);
        } else {
            await context.send(messages.error);
            console.log(`❌ Ошибка при добавлении IP ${ip} через API`);
        }
    } catch (error) {
        console.error('Ошибка обработки сообщения:', error);

        try {
            await context.send(messages.error);
        } catch (sendError) {
            console.error('Ошибка отправки сообщения об ошибке:', sendError);
        }
    }
});

/**
 * Запуск бота и сервера
 */
async function start() {
    try {
        // Запуск Express сервера
        app.listen(BOT_PORT, () => {
            console.log(`🚀 Внутренний сервер бота запущен на порту ${BOT_PORT}`);
        });

        // Запуск Long Poll
        await vk.updates.start();
        console.log('✅ VK бот успешно запущен и прослушивает события!');
        console.log('📝 Ожидание сообщений...\n');
    } catch (error) {
        console.error('❌ Ошибка запуска:', error);
        process.exit(1);
    }
}

// Обработка завершения процесса
process.on('SIGINT', () => {
    console.log('\n👋 Остановка бота...');
    vk.updates.stop();
    process.exit(0);
});

process.on('SIGTERM', () => {
    console.log('\n👋 Остановка бота...');
    vk.updates.stop();
    process.exit(0);
});

// Запуск
start();

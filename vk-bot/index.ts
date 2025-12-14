import { VK, Keyboard } from 'vk-io';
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

// ID бесед для разных типов тестов (массив - нужно быть хотя бы в одной из бесед)
const TEST_CHAT_IDS: Record<string, number[]> = {
    watcher: [2000000005],              // Следящие
    leader: [2000000004, 2000000006],   // Лидеры (пример: 2 беседы)
    admin: [2000000002],              // Админы
};

/**
 * Проверяет, в каких тестовых беседах состоит пользователь
 */
async function checkUserChats(userId: number): Promise<string[]> {
    const allowedTests: string[] = [];
    console.log(`🔍 Проверяем членство пользователя ${userId} в беседах...`);

    for (const [testType, chatIds] of Object.entries(TEST_CHAT_IDS)) {
        let hasAccess = false;

        for (const chatId of chatIds) {
            try {
                console.log(`  📋 Проверяем беседу ${chatId} для теста "${testType}"...`);
                const members = await vk.api.messages.getConversationMembers({
                    peer_id: chatId,
                });

                console.log(`  👥 Получено ${members.profiles?.length || 0} участников в беседе ${chatId}`);

                const isMember = members.profiles?.some(p => p.id === userId) || false;
                console.log(`  ${isMember ? '✅' : '❌'} Пользователь ${userId} ${isMember ? 'найден' : 'НЕ найден'} в беседе ${chatId}`);

                if (isMember) {
                    hasAccess = true;
                    break; // Достаточно быть в одной из бесед
                }
            } catch (error: any) {
                // Может быть ошибка если бот не админ в беседе
                console.warn(`⚠️ Не удалось проверить членство в беседе ${chatId}: ${error.message || error}`);
            }
        }

        if (hasAccess) {
            allowedTests.push(testType);
            console.log(`  ✅ Доступ к тесту "${testType}" ПРЕДОСТАВЛЕН`);
        } else {
            console.log(`  ❌ Доступ к тесту "${testType}" ОТКЛОНЁН`);
        }
    }

    console.log(`🎯 Итоговые доступные тесты: [${allowedTests.join(', ')}]`);
    return allowedTests;
}

/**
 * Эндпоинт для проверки членства пользователя в беседах
 * Вызывается сервером при check-access
 */
app.post('/internal/check-membership', async (req, res) => {
    try {
        const { vkUserId } = req.body;

        if (!vkUserId) {
            return res.status(400).json({ success: false, error: 'vkUserId is required' });
        }

        const allowedTests = await checkUserChats(vkUserId);
        res.json({ success: true, allowedTests });
    } catch (error) {
        console.error('Ошибка проверки членства:', error);
        res.status(500).json({ success: false, error: 'Internal error', allowedTests: [] });
    }
});

/**
 * Эндпоинт для уведомлений о результатах теста
 */
app.post('/internal/notify-result', async (req, res) => {
    try {
        const { nickname, ip, result, vkUserId, vkName, quizType } = req.body;

        if (!VK_ADMIN_CHAT_ID) {
            console.warn('⚠️ Получен результат теста, но VK_ADMIN_CHAT_ID не настроен');
            return res.status(200).json({ success: true, warning: 'No admin chat configured' });
        }

        const message = messages.adminResultNotification(nickname || 'Неизвестно', ip, result, vkUserId, vkName, quizType);

        await vk.api.messages.send({
            peer_id: parseInt(VK_ADMIN_CHAT_ID),
            message: message,
            keyboard: Keyboard.builder()
                .callbackButton({
                    label: '🗑️ Удалить результат',
                    payload: { command: 'delete_result', ip: ip, vkUserId: vkUserId },
                    color: 'secondary'
                })
                .inline(),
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
        const messageText = context.text || '';

        // Команда для получения ID беседы
        if (messageText.toLowerCase() === '/thereid') {
            await context.send(`ID этой беседы: ${context.peerId}`);
            return;
        }

        // Игнорируем сообщения из бесед
        if (context.isChat) {
            return;
        }

        const userId = context.senderId;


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

        // Проверяем, в каких беседах состоит пользователь
        const allowedTests = await checkUserChats(userId);

        if (allowedTests.length === 0) {
            await context.send(messages.noAccessToTests);
            console.log(`⛔ Пользователь ${userId} не состоит ни в одной тестовой беседе`);
            return;
        }

        // Добавление IP в whitelist через API с указанием доступных тестов
        const success = await ipManager.addToWhitelist(ip, nickname, userId, vkName, allowedTests);

        if (success) {
            // Сохраняем в локальное хранилище
            storage.addIp(userId, ip);

            const remaining = storage.getRemainingAttempts(userId, MAX_IPS_PER_WEEK);
            const successMessage = messages.ipAdded(ip, nickname, allowedTests);

            await context.send(successMessage);
            console.log(`✅ IP ${ip} успешно добавлен для пользователя ${userId} (${vkName}). Тесты: ${allowedTests.join(', ')}. Осталось попыток: ${remaining}`);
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
 * Обработчик событий клавиатуры (callback кнопок)
 */
vk.updates.on('message_event', async (context) => {
    try {
        const payload = context.eventPayload as any;

        if (payload && payload.command === 'delete_result') {
            const ip = payload.ip;

            if (!ip) {
                await context.answer({
                    type: 'show_snackbar',
                    text: '❌ Ошибка: IP не найден'
                });
                return;
            }

            // Удаляем результат на сервере
            const success = await ipManager.deleteTestResult(ip);

            if (success) {
                // Получаем текущее сообщение, чтобы сохранить текст
                const { items } = await vk.api.messages.getByConversationMessageId({
                    peer_id: context.peerId,
                    conversation_message_ids: [context.conversationMessageId]
                });

                const originalMessage = items && items.length > 0 ? items[0].text : '';
                const newMessage = `${originalMessage}\n\n✅ РЕЗУЛЬТАТ УДАЛЕН, ИГРОК МОЖЕТ ПРОЙТИ ТЕСТ ЕЩЁ РАЗ`;

                // Редактируем сообщение
                await vk.api.messages.edit({
                    peer_id: context.peerId,
                    conversation_message_id: context.conversationMessageId,
                    message: newMessage,
                    keyboard: Keyboard.builder().inline() // Убираем клавиатуру
                });

                // Показываем уведомление пользователю
                await context.answer({
                    type: 'show_snackbar',
                    text: '✅ Результат удален'
                });

                // Отправляем сообщение игроку, если есть ID
                if (payload.vkUserId) {
                    try {
                        await vk.api.messages.send({
                            peer_id: payload.vkUserId,
                            message: 'Ваш результат удален, можете пройти тест ещё раз(Последний), для этого просто обновите страницу с тестом и проходите',
                            random_id: Date.now()
                        });
                        console.log(`📩 Отправлено уведомление об удалении результата пользователю ${payload.vkUserId}`);
                    } catch (dmError) {
                        console.error(`❌ Ошибка отправки ЛС пользователю ${payload.vkUserId}:`, dmError);
                    }
                }
            } else {
                await context.answer({
                    type: 'show_snackbar',
                    text: '❌ Ошибка при удалении на сервере'
                });
            }
        }
    } catch (error) {
        console.error('Ошибка при обработке callback кнопки:', error);
        try {
            await context.answer({
                type: 'show_snackbar',
                text: '❌ Ошибка при удалении'
            });
        } catch (e) {
            // Игнорируем ошибку ответа, если сообщение уже удалено или что-то пошло не так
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

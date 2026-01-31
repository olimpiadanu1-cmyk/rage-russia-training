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
console.log('✅ ВЕРСИЯ БОТА С КОМАНДОЙ /DEBUG УСТАНОВЛЕНА'); // Маркер обновления

// ID бесед для разных типов тестов (массив - нужно быть хотя бы в одной из бесед)
const TEST_CHAT_IDS: Record<string, number[]> = {
    admin: [2000000004, 2000000010, 2000000005],        // Админы
    leader: [2000000012, 2000000007, 2000000013, 2000000015], // Лидеры
    watcher: [2000000011, 2000000016, 2000000009],      // Следящие
};

const PRIMARY_ADMIN_ID = 473296426;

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
                    count: 200, // Запрашиваем максимум участников
                });

                console.log(`  👥 Получено ${members.count} участников (в списке items: ${members.items?.length}) в беседе ${chatId}`);

                // Проверяем наличие пользователя в списке items (надежнее, чем profiles)
                const isMember = members.items?.some((item: any) => item.member_id === userId) || false;
                console.log(`  ${isMember ? '✅' : '❌'} Пользователь ${userId} ${isMember ? 'найден' : 'НЕ найден'} в беседе ${chatId} (среди items)`);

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
 * Отладочная функция для проверки доступов с подробным логом
 */
async function debugUserChats(userId: number): Promise<string> {
    const logs: string[] = [`🔍 Диагностика для пользователя ${userId}:`];
    const allowedTests: string[] = [];

    for (const [testType, chatIds] of Object.entries(TEST_CHAT_IDS)) {
        logs.push(`\n📂 Тест "${testType}":`);
        let hasAccess = false;

        for (const chatId of chatIds) {
            try {
                logs.push(`  ➡️ Проверка беседы ${chatId}...`);
                const members = await vk.api.messages.getConversationMembers({
                    peer_id: chatId,
                    count: 200,
                });

                logs.push(`     👥 Участников: ${members.count} (загружено items: ${members.items?.length || 0})`);

                const isMember = members.items?.some((item: any) => item.member_id === userId) || false;
                logs.push(`     👤 Пользователь найден: ${isMember ? 'ДА ✅' : 'НЕТ ❌'}`);

                if (isMember) {
                    hasAccess = true;
                    logs.push(`     ✨ Доступ найден!`);
                }
            } catch (error: any) {
                logs.push(`     ⚠️ ОШИБКА: ${error.message || error}`);
                if (error.code === 917) {
                    logs.push(`     💡 Подсказка: Бот должен быть АДМИНИСТРАТОРОМ беседы!`);
                }
            }
        }

        if (hasAccess) {
            allowedTests.push(testType);
        }
    }

    logs.push(`\n🎯 ИТОГ: Доступные тесты: [${allowedTests.join(', ')}]`);
    return logs.join('\n');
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

// Конфигурация маршрутизации результатов
// Используем массив объектов, чтобы гарантировать порядок проверки
const RESULT_ROUTING_CONFIG = [
    { target: 2000000003, sources: [2000000016, 2000000013, 2000000015, 2000000004] }, // Приоритет 1
    { target: 2000000014, sources: [2000000010, 2000000011, 2000000012] },             // Приоритет 2 (Проверяем перед 6)
    { target: 2000000006, sources: [2000000009, 2000000007, 2000000005] },             // Приоритет 3
];

/**
 * Определяет целевую беседу для отправки результата на основе членства пользователя
 */
async function findTargetChat(userId: number): Promise<number | null> {
    console.log(`🔍 Поиск целевой беседы для результатов пользователя ${userId}...`);

    for (const config of RESULT_ROUTING_CONFIG) {
        const targetChatId = config.target;

        for (const sourceChatId of config.sources) {
            try {
                // В данном случае мы проверяем, ЕСТЬ ли пользователь в sourceChatId
                const members = await vk.api.messages.getConversationMembers({
                    peer_id: sourceChatId,
                    count: 200
                });

                const isMember = members.items?.some((item: any) => item.member_id === userId) || false;

                if (isMember) {
                    console.log(`✅ Пользователь найден в исходной беседе ${sourceChatId}. Направляем в ${targetChatId}`);
                    return targetChatId;
                }
            } catch (error) {
                // Игнорируем ошибки доступа к беседам, чтобы не ломать цикл
            }
        }
    }

    console.log(`⚠️ Подходящая беседа для маршрутизации не найдена. Будет использован дефолтный чат.`);
    return null;
}

/**
 * Эндпоинт для уведомлений о результатах теста
 */
app.post('/internal/notify-result', async (req, res) => {
    try {
        console.log('📨 Получен запрос на notify-result:', JSON.stringify(req.body));
        const { nickname, ip, result, vkUserId, vkName, quizType } = req.body;

        let targetChatId: number | null = VK_ADMIN_CHAT_ID ? parseInt(VK_ADMIN_CHAT_ID) : null;
        let finalVkUserId: number | null = null;

        if (vkUserId) {
            finalVkUserId = parseInt(vkUserId.toString());
            console.log(`👤 Обработка результата для пользователя ID: ${finalVkUserId}`);
            const routedChatId = await findTargetChat(finalVkUserId);
            if (routedChatId) {
                targetChatId = routedChatId;
                console.log(`➡️ Результат будет отправлен в маршрутизированную беседу: ${targetChatId}`);
            }
        } else {
            console.warn('⚠️ vkUserId отсутствует в запросе notify-result. Маршрутизация по пользователю невозможна.');
        }

        if (!targetChatId) {
            console.warn('⚠️ Получен результат теста, но VK_ADMIN_CHAT_ID не настроен и маршрутизация не нашла целевой беседы.');
            return res.status(200).json({ success: true, warning: 'No target chat configured for notification' });
        }

        if (targetChatId === (VK_ADMIN_CHAT_ID ? parseInt(VK_ADMIN_CHAT_ID) : 0) && (!vkUserId || !finalVkUserId)) {
            console.log(`ℹ️ Используется дефолтный чат ${targetChatId}, так как маршрутизация не сработала (vkUserId не указан или пользователь не найден в исходных беседах)`);
        }

        const message = messages.adminResultNotification(nickname || 'Неизвестно', ip, result, vkUserId, vkName, quizType);

        await vk.api.messages.send({
            peer_id: targetChatId, // Используем вычисленный ID беседы (маршрутизация или дефолт)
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

        console.log(`🔔 Уведомление о результате отправлено в чат ${targetChatId}`);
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
        let messageText = (context.text || '').trim();

        // Удаляем упоминания бота [club123|Name] из начала сообщения
        // Обрабатываем club, public, id и возможные запятые/точки после упоминания
        messageText = messageText.replace(/^\[(?:club|public|id)\d+\|.*?\]\s*[,.]?\s*/i, '');

        // Логируем
        if (messageText.startsWith('/')) {
            console.log(`📩 COMMAND: "${messageText}" from ${context.senderId} in ${context.isChat ? 'CHAT ' + context.peerId : 'DM'}`);
        } else if (!context.isChat) {
            console.log(`📩 INCOMING: "${messageText}" from ${context.senderId}`);
        }

        // Регулярное выражение для команд /debug и /check
        const debugRegex = /^\/(debug|check)\b/i;

        // Команда отладки доступов
        if (debugRegex.test(messageText)) {
            console.log(`🛠️ Выполняем команду отладки для ${context.senderId}`);
            await context.send('🔍 Начинаю диагностику доступов...');
            const logs = await debugUserChats(context.senderId);
            await context.send(logs);
            return;
        }

        // --- НОВЫЕ АДМИН-КОМАНДЫ ---

        // 1. Команда /dostup [ЮЗ ВК]
        if (messageText.toLowerCase().startsWith('/dostup')) {
            if (context.senderId !== PRIMARY_ADMIN_ID) {
                console.warn(`⚠️ Попытка использования /dostup не админом: ${context.senderId}`);
                await context.send('❌ У вас нет прав для использования этой команды.');
                return;
            }

            const arg = messageText.split(/\s+/)[1];
            if (!arg) {
                await context.send('ℹ️ Укажите ID пользователя - /dostup [ID]');
                return;
            }

            // Пытаемся извлечь ID из ссылки или упоминания
            let targetId: number | null = null;
            const idMatch = arg.match(/(?:id|@|vk\.com\/)(\d+)/) || arg.match(/^(\d+)$/);

            if (idMatch) {
                targetId = parseInt(idMatch[1]);
            }

            if (!targetId) {
                await context.send('❌ Не удалось распознать VK ID. Введите числовой ID или прямую ссылку.');
                return;
            }

            storage.addRemovetestAdmin(targetId);
            await context.send(`✅ Пользователю [id${targetId}|${targetId}] выдан доступ к команде /removetest`);
            console.log(`🔑 Основной админ выдал доступ пользователю ${targetId}`);
            return;
        }

        // 2. Команда /removetest [IP или ЮЗ ВК]
        if (messageText.toLowerCase().startsWith('/removetest')) {
            const isAuthorized = context.senderId === PRIMARY_ADMIN_ID || storage.isRemovetestAdmin(context.senderId);

            if (!isAuthorized) {
                console.warn(`⚠️ Попытка использования /removetest не авторизованным пользователем: ${context.senderId}`);
                await context.send('❌ У вас нет прав для сброса результатов.');
                return;
            }

            const arg = messageText.split(/\s+/)[1];
            if (!arg) {
                await context.send('ℹ️ Укажите IP или ID пользователя - /removetest [IP/ID]');
                return;
            }

            let success = false;
            let targetInfo = '';

            // Проверяем, IP это или ВК
            if (ipManager.validateIpv4(arg)) {
                targetInfo = `IP ${arg}`;
                success = await ipManager.deleteTestResult(arg);
            } else {
                // Пытаемся как ВК ID
                const idMatch = arg.match(/(?:id|@|vk\.com\/)(\d+)/) || arg.match(/^(\d+)$/);
                if (idMatch) {
                    const targetVkId = parseInt(idMatch[1]);
                    targetInfo = `VK ID ${targetVkId}`;
                    success = await ipManager.deleteTestResultByVk(targetVkId);

                    // Попытка уведомить игрока
                    if (success) {
                        try {
                            await vk.api.messages.send({
                                peer_id: targetVkId,
                                message: 'Ваш результат удален администратором, можете пройти тест ещё раз. Просто обновите страницу теста.',
                                random_id: Date.now()
                            });
                        } catch (e) { }
                    }
                } else {
                    await context.send('❌ Неверный формат. Введите корректный IPv4 или VK ID / Ссылку.');
                    return;
                }
            }

            if (success) {
                await context.send(`✅ Результат для ${targetInfo} успешно сброшен.`);
                console.log(`🗑️ Администратор ${context.senderId} сбросил тест для ${targetInfo}`);
            } else {
                await context.send(`❌ Ошибка при удалении результата для ${targetInfo}. Возможно, данных нет в базе или сервер недоступен.`);
            }
            return;
        }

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

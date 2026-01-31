import axios from 'axios';

/**
 * Менеджер для работы с IP адресами
 */

export class IpManager {
    private apiUrl: string;
    private botSecret: string;

    constructor(apiUrl: string, botSecret: string) {
        this.apiUrl = apiUrl;
        this.botSecret = botSecret;
    }

    /**
     * Валидация IPv4 адреса
     */
    validateIpv4(ip: string): boolean {
        const ipv4Regex = /^((25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
        return ipv4Regex.test(ip.trim());
    }

    /**
     * Парсинг сообщения (Ник + IP)
     */
    parseMessage(text: string): { nickname: string, ip: string } | null {
        const lines = text.trim().split('\n').map(line => line.trim()).filter(line => line.length > 0);

        if (lines.length < 2) {
            return null;
        }

        // Предполагаем, что первая строка - ник, вторая (или какая-то из следующих) - IP
        const nickname = lines[0];
        let ip = '';

        // Ищем IP в оставшихся строках
        for (let i = 1; i < lines.length; i++) {
            if (this.validateIpv4(lines[i])) {
                ip = lines[i];
                break;
            }
        }

        if (!ip) {
            // Попытка найти IP регуляркой во всем тексте, если не нашли в отдельной строке
            const ipv4Regex = /((25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)/;
            const match = text.match(ipv4Regex);
            if (match && this.validateIpv4(match[0])) {
                ip = match[0];
            }
        }

        if (nickname && ip) {
            return { nickname, ip };
        }

        return null;
    }

    /**
     * Добавить IP в whitelist через API
     */
    async addToWhitelist(ip: string, nickname: string, vkUserId: number, vkName: string, allowedTests: string[] = []): Promise<boolean> {
        try {
            const response = await axios.post(
                `${this.apiUrl}/api/bot/add-ip`,
                { ip, nickname, vkUserId, vkName, allowedTests },
                {
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${this.botSecret}`,
                    },
                    timeout: 5000,
                }
            );

            return response.data.success === true;
        } catch (error) {
            console.error('Ошибка при добавлении IP в whitelist:', error);
            return false;
        }
    }

    /**
     * Удалить результат теста через API
     */
    async deleteTestResult(ip: string): Promise<boolean> {
        try {
            const response = await axios.delete(
                `${this.apiUrl}/api/bot/test-result/${encodeURIComponent(ip)}`,
                {
                    headers: {
                        'Authorization': `Bearer ${this.botSecret}`,
                    },
                    timeout: 5000,
                }
            );

            return response.data.success === true;
        } catch (error) {
            console.error('Ошибка при удалении результата теста:', error);
            return false;
        }
    }

    /**
     * Удалить результат теста по VK ID через API
     */
    async deleteTestResultByVk(vkUserId: number): Promise<boolean> {
        try {
            const response = await axios.delete(
                `${this.apiUrl}/api/bot/test-result-by-vk/${vkUserId}`,
                {
                    headers: {
                        'Authorization': `Bearer ${this.botSecret}`,
                    },
                    timeout: 5000,
                }
            );

            return response.data.success === true;
        } catch (error) {
            console.error('Ошибка при удалении результата теста по VK ID:', error);
            return false;
        }
    }
}

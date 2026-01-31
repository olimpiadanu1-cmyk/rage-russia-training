/**
 * In-memory хранилище для отслеживания лимитов пользователей
 */

export interface UserIpData {
    userId: number;
    count: number;
    weekStart: Date;
    ips: string[];
}

export class BotStorage {
    private users: Map<number, UserIpData>;
    private removetestAdmins: Set<number>;

    constructor() {
        this.users = new Map();
        this.removetestAdmins = new Set();
    }

    /**
     * Получить данные пользователя
     */
    getUserData(userId: number): UserIpData | undefined {
        return this.users.get(userId);
    }

    /**
     * Проверить, нужно ли сбросить счётчик (новая неделя)
     */
    private shouldResetWeek(weekStart: Date): boolean {
        const now = new Date();
        const weekStartCopy = new Date(weekStart);

        // Сброс каждый понедельник
        const daysSinceWeekStart = Math.floor(
            (now.getTime() - weekStartCopy.getTime()) / (1000 * 60 * 60 * 24)
        );

        return daysSinceWeekStart >= 7;
    }

    /**
     * Получить начало текущей недели (понедельник)
     */
    private getWeekStart(): Date {
        const now = new Date();
        const day = now.getDay();
        const diff = day === 0 ? -6 : 1 - day; // Если воскресенье (0), то -6, иначе 1 - день недели
        const monday = new Date(now);
        monday.setDate(now.getDate() + diff);
        monday.setHours(0, 0, 0, 0);
        return monday;
    }

    /**
     * Проверить, может ли пользователь добавить ещё IP
     */
    canAddIp(userId: number, maxIpsPerWeek: number): boolean {
        let userData = this.users.get(userId);

        if (!userData) {
            return true; // Новый пользователь
        }

        // Проверяем, не началась ли новая неделя
        if (this.shouldResetWeek(userData.weekStart)) {
            // Сбрасываем счётчик
            userData = {
                userId,
                count: 0,
                weekStart: this.getWeekStart(),
                ips: [],
            };
            this.users.set(userId, userData);
            return true;
        }

        return userData.count < maxIpsPerWeek;
    }

    /**
     * Проверить, был ли IP уже добавлен этим пользователем на этой неделе
     */
    hasIpBeenAdded(userId: number, ip: string): boolean {
        const userData = this.users.get(userId);
        if (!userData) {
            return false;
        }

        // Если началась новая неделя, IP не считается добавленным
        if (this.shouldResetWeek(userData.weekStart)) {
            return false;
        }

        return userData.ips.includes(ip);
    }

    /**
     * Добавить IP для пользователя
     */
    addIp(userId: number, ip: string): void {
        let userData = this.users.get(userId);

        if (!userData) {
            userData = {
                userId,
                count: 0,
                weekStart: this.getWeekStart(),
                ips: [],
            };
        } else if (this.shouldResetWeek(userData.weekStart)) {
            // Сбрасываем данные для новой недели
            userData = {
                userId,
                count: 0,
                weekStart: this.getWeekStart(),
                ips: [],
            };
        }

        // Добавляем IP, если его ещё нет
        if (!userData.ips.includes(ip)) {
            userData.ips.push(ip);
            userData.count++;
            this.users.set(userId, userData);
        }
    }

    /**
     * Получить количество оставшихся попыток
     */
    getRemainingAttempts(userId: number, maxIpsPerWeek: number): number {
        const userData = this.users.get(userId);

        if (!userData || this.shouldResetWeek(userData.weekStart)) {
            return maxIpsPerWeek;
        }

        return Math.max(0, maxIpsPerWeek - userData.count);
    }

    /**
     * Получить все данные (для отладки)
     */
    getAllData(): UserIpData[] {
        return Array.from(this.users.values());
    }

    /**
     * Добавить администратора для удаления тестов
     */
    addRemovetestAdmin(userId: number): void {
        this.removetestAdmins.add(userId);
    }

    /**
     * Проверить, является ли пользователь администратором для удаления тестов
     */
    isRemovetestAdmin(userId: number): boolean {
        return this.removetestAdmins.has(userId);
    }
}

export const storage = new BotStorage();

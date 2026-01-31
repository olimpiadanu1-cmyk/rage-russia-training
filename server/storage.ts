import { type User, type InsertUser, type IpWhitelist, type TestResult } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // IP Whitelist methods
  isIpWhitelisted(ip: string): Promise<boolean>;
  getWhitelistEntry(ip: string): Promise<IpWhitelist | undefined>;
  getAllWhitelistedIps(): Promise<IpWhitelist[]>;
  addIpToWhitelist(ip: string, nickname?: string, vkUserId?: number, vkName?: string, allowedTests?: string[]): Promise<IpWhitelist>;
  removeIpFromWhitelist(ip: string): Promise<void>;

  // Test Results methods
  saveTestResult(result: TestResult): Promise<void>;
  getTestResult(ip: string): Promise<TestResult | undefined>;
  getAllTestResults(): Promise<TestResult[]>;
  deleteTestResult(ip: string): Promise<void>;
  deleteTestResultsByVk(vkUserId: number): Promise<void>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private ipWhitelist: Map<string, IpWhitelist>;
  private testResults: Map<string, TestResult>;

  constructor() {
    this.users = new Map();
    this.ipWhitelist = new Map();
    this.testResults = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async isIpWhitelisted(ip: string): Promise<boolean> {
    return this.ipWhitelist.has(ip);
  }

  async getWhitelistEntry(ip: string): Promise<IpWhitelist | undefined> {
    return this.ipWhitelist.get(ip);
  }

  async getAllWhitelistedIps(): Promise<IpWhitelist[]> {
    return Array.from(this.ipWhitelist.values());
  }

  async addIpToWhitelist(ip: string, nickname?: string, vkUserId?: number, vkName?: string, allowedTests?: string[]): Promise<IpWhitelist> {
    const whitelistEntry: IpWhitelist = {
      ip,
      nickname,
      vkUserId,
      vkName,
      allowedTests: allowedTests || [],
      addedAt: new Date().toISOString(),
    };
    this.ipWhitelist.set(ip, whitelistEntry);
    return whitelistEntry;
  }

  async removeIpFromWhitelist(ip: string): Promise<void> {
    this.ipWhitelist.delete(ip);
  }

  async saveTestResult(result: TestResult): Promise<void> {
    this.testResults.set(result.ip, result);
  }

  async getTestResult(ip: string): Promise<TestResult | undefined> {
    return this.testResults.get(ip);
  }

  async getAllTestResults(): Promise<TestResult[]> {
    return Array.from(this.testResults.values());
  }

  async deleteTestResult(ip: string): Promise<void> {
    this.testResults.delete(ip);
  }

  async deleteTestResultsByVk(vkUserId: number): Promise<void> {
    // Collect all IPs associated with this VK user ID
    const userIps = Array.from(this.ipWhitelist.values())
      .filter(entry => entry.vkUserId === vkUserId)
      .map(entry => entry.ip);

    // Delete test results for all those IPs
    for (const ip of userIps) {
      this.testResults.delete(ip);
    }
  }
}

export const storage = new MemStorage();

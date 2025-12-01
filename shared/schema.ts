import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, jsonb, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Question type for quiz
export interface Question {
  id: number;
  question: string;
  options: string[];
  correctAnswer: number;
  points: number;
  hasImage?: boolean;
  imagePath?: string;
}

// User's answer to a question
export interface UserAnswer {
  questionId: number;
  selectedAnswer: number;
  isCorrect: boolean;
}

// IP Whitelist
export interface IpWhitelist {
  ip: string;
  nickname?: string;
  vkUserId?: string;
  vkName?: string;
  addedAt: string;
}

// Test Result
export interface TestResult {
  ip: string;
  nickname?: string;
  vkUserId?: string;
  vkName?: string;
  score: number;
  maxScore: number;
  timeSpent: number;
  completedAt: string;
  answers: Array<{
    questionId: number;
    correct: boolean;
    timeSpent: number;
  }>;
}

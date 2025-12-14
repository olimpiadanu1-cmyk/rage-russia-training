import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import session from "express-session";
import crypto from "crypto";

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";
const SESSION_SECRET = process.env.SESSION_SECRET || "quiz-app-secret-key-change-in-production";
const BOT_SECRET = process.env.BOT_SECRET || "admin123";

// Helper to get client IP
function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

// Rate limiting for admin auth
const authAttempts = new Map<string, { count: number; lastAttempt: number }>();
const MAX_AUTH_ATTEMPTS = 5;
const AUTH_TIMEOUT = 15 * 60 * 1000; // 15 minutes

export async function registerRoutes(app: Express): Promise<Server> {
  // Session middleware
  app.use(
    session({
      secret: SESSION_SECRET,
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: false, // Set to true if using HTTPS
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
      },
    })
  );

  // Check IP access
  app.get("/api/check-access", async (req, res) => {
    const clientIp = getClientIp(req);
    const quizType = req.query.quizType as string | undefined;

    const whitelistEntry = await storage.getWhitelistEntry(clientIp);
    const isAllowed = !!whitelistEntry;
    const testResult = await storage.getTestResult(clientIp);

    // Динамически проверяем членство в беседах через бота
    let allowedTests: string[] = [];
    if (whitelistEntry?.vkUserId) {
      try {
        const response = await fetch(`http://localhost:${process.env.BOT_PORT || 5001}/internal/check-membership`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ vkUserId: whitelistEntry.vkUserId })
        });
        const data = await response.json();
        if (data.success && data.allowedTests) {
          allowedTests = data.allowedTests;
        }
      } catch (error) {
        console.error('Failed to check membership via bot:', error);
        // Fallback to stored allowedTests
        allowedTests = whitelistEntry.allowedTests || [];
      }
    }

    // Проверяем доступ к конкретному типу теста
    let testTypeAllowed = true;
    if (quizType) {
      testTypeAllowed = allowedTests.includes(quizType);
    }

    res.json({
      allowed: isAllowed,
      testTypeAllowed,
      allowedTests,
      ip: clientIp,
      hasCompletedTest: !!testResult,
      testResult: testResult || null,
    });
  });

  // Bot endpoint to add IP to whitelist
  app.post("/api/bot/add-ip", async (req, res) => {
    try {
      // Check authorization
      const authHeader = req.headers['authorization'];
      const token = authHeader?.replace('Bearer ', '');

      if (!token || token !== BOT_SECRET) {
        return res.status(401).json({ success: false, error: "Unauthorized" });
      }

      const { ip, nickname, vkUserId, vkName, allowedTests } = req.body;

      if (!ip || typeof ip !== 'string') {
        return res.status(400).json({ success: false, error: "Invalid IP address" });
      }

      // Add IP to whitelist with allowed test types
      await storage.addIpToWhitelist(ip, nickname, vkUserId, vkName, allowedTests || []);

      res.json({ success: true, ip, allowedTests });
      console.log(`🤖 Bot added IP to whitelist: ${ip} (Nickname: ${nickname}, VK: ${vkName}, Tests: ${(allowedTests || []).join(', ')})`);
    } catch (error) {
      console.error('Error in bot add-ip endpoint:', error);
      res.status(500).json({ success: false, error: "Internal server error" });
    }
  });

  // Bot endpoint to delete test result
  app.delete("/api/bot/test-result/:ip", async (req, res) => {
    try {
      // Check authorization
      const authHeader = req.headers['authorization'];
      const token = authHeader?.replace('Bearer ', '');

      if (!token || token !== BOT_SECRET) {
        return res.status(401).json({ success: false, error: "Unauthorized" });
      }

      const { ip } = req.params;
      const decodedIp = decodeURIComponent(ip);

      await storage.deleteTestResult(decodedIp);

      res.json({ success: true });
      console.log(`🤖 Bot deleted test result for IP: ${decodedIp}`);
    } catch (error) {
      console.error('Error in bot delete-test-result endpoint:', error);
      res.status(500).json({ success: false, error: "Internal server error" });
    }
  });

  // Submit test result
  app.post("/api/test-result", async (req, res) => {
    const clientIp = getClientIp(req);
    const { score, maxScore, timeSpent, answers, quizType } = req.body;

    if (!await storage.isIpWhitelisted(clientIp)) {
      return res.status(403).json({ error: "Access denied" });
    }

    // Find nickname and VK info for this IP
    const entry = await storage.getWhitelistEntry(clientIp);

    const testResult = {
      ip: clientIp,
      nickname: entry?.nickname,
      vkUserId: entry?.vkUserId,
      vkName: entry?.vkName,
      quizType,
      score,
      maxScore,
      timeSpent,
      completedAt: new Date().toISOString(),
      answers,
    };

    await storage.saveTestResult(testResult);

    // Notify bot about test result
    try {
      await fetch(`http://localhost:${process.env.BOT_PORT || 5001}/internal/notify-result`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nickname: entry?.nickname,
          vkUserId: entry?.vkUserId,
          vkName: entry?.vkName,
          ip: clientIp,
          quizType,
          result: { score, maxScore, timeSpent }
        })
      });
    } catch (error) {
      console.error('Failed to notify bot about test result:', error);
      // Don't fail the request if notification fails
    }

    res.json({ success: true });
  });

  // Admin authentication
  app.post("/api/admin/auth", async (req, res) => {
    const { password } = req.body;
    const clientIp = getClientIp(req);

    // Rate limiting check
    const attempts = authAttempts.get(clientIp);
    if (attempts) {
      if (attempts.count >= MAX_AUTH_ATTEMPTS) {
        const timeSinceLastAttempt = Date.now() - attempts.lastAttempt;
        if (timeSinceLastAttempt < AUTH_TIMEOUT) {
          return res.status(429).json({
            error: "Too many authentication attempts. Please try again later."
          });
        } else {
          authAttempts.delete(clientIp);
        }
      }
    }

    if (password === ADMIN_PASSWORD) {
      // Generate CSRF token
      const csrfToken = crypto.randomBytes(32).toString('hex');

      // Store in session
      (req.session as any).isAdmin = true;
      (req.session as any).csrfToken = csrfToken;

      authAttempts.delete(clientIp);
      res.json({ authenticated: true, csrfToken });
    } else {
      const currentAttempts = authAttempts.get(clientIp) || { count: 0, lastAttempt: 0 };
      authAttempts.set(clientIp, {
        count: currentAttempts.count + 1,
        lastAttempt: Date.now(),
      });
      res.status(401).json({ error: "Invalid password" });
    }
  });

  // Check admin session status
  app.get("/api/admin/status", (req, res) => {
    const isAdmin = (req.session as any).isAdmin === true;
    res.json({ authenticated: isAdmin });
  });

  // Get CSRF token
  app.get("/api/admin/csrf", (req, res) => {
    if (!(req.session as any).isAdmin) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    res.json({ token: (req.session as any).csrfToken });
  });

  // Middleware to check admin auth and CSRF
  const requireAdmin = (req: Request, res: any, next: any) => {
    if (!(req.session as any).isAdmin) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    // Check CSRF token for state-changing operations
    if (['POST', 'PUT', 'DELETE'].includes(req.method)) {
      const csrfToken = req.headers['x-csrf-token'];
      if (!csrfToken || csrfToken !== (req.session as any).csrfToken) {
        return res.status(403).json({ error: "Invalid CSRF token" });
      }
    }

    next();
  };

  // Get all test results (admin only)
  app.get("/api/admin/test-results", requireAdmin, async (req, res) => {
    const results = await storage.getAllTestResults();
    res.json(results);
  });

  // Delete test result (admin only)
  app.delete("/api/admin/test-results/:ip", requireAdmin, async (req, res) => {
    const { ip } = req.params;
    await storage.deleteTestResult(decodeURIComponent(ip));
    res.json({ success: true });
  });

  // Get whitelist (admin only)
  app.get("/api/admin/whitelist", requireAdmin, async (req, res) => {
    const whitelist = await storage.getAllWhitelistedIps();
    res.json(whitelist);
  });

  // Add IP to whitelist (admin only)
  app.post("/api/admin/whitelist", requireAdmin, async (req, res) => {
    const { ip } = req.body;

    if (!ip || typeof ip !== 'string') {
      return res.status(400).send("Invalid IP address");
    }

    const entry = await storage.addIpToWhitelist(ip);
    res.json(entry);
  });

  // Remove IP from whitelist (admin only)
  app.delete("/api/admin/whitelist/:ip", requireAdmin, async (req, res) => {
    const { ip } = req.params;
    await storage.removeIpFromWhitelist(decodeURIComponent(ip));
    res.json({ success: true });
  });

  // Get leader questions
  app.get("/api/leader-questions", async (req, res) => {
    try {
      const fs = await import('fs');
      const path = await import('path');

      const filePath = path.join(process.cwd(), '150_questions.txt');
      const content = fs.readFileSync(filePath, 'utf-8');
      const lines = content.split('\n');

      const questions: any[] = [];
      let currentQuestion: any = null;
      let idCounter = 1;

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();

        // Новый формат: "1. Какой вопрос?"
        const questionMatch = line.match(/^(\d+)\.\s+(.+)$/);
        if (questionMatch) {
          // Сохраняем предыдущий вопрос если он есть
          if (currentQuestion && currentQuestion.options.length === 4) {
            questions.push(currentQuestion);
          }

          currentQuestion = {
            id: idCounter++,
            question: questionMatch[2],
            points: 1,
            options: [],
            correctAnswer: 0
          };
          continue;
        }

        // Парсим варианты ответов: "A) Текст" или "A) Текст (верно)"
        const optionMatch = line.match(/^([A-D])\)\s+(.+)$/);
        if (optionMatch && currentQuestion) {
          let optionText = optionMatch[2];
          const isCorrect = optionText.includes('(верно)');

          // Убираем "(верно)" из текста
          optionText = optionText.replace(/\s*\(верно\)\s*$/, '').trim();

          const optionIndex = currentQuestion.options.length;
          currentQuestion.options.push(optionText);

          if (isCorrect) {
            currentQuestion.correctAnswer = optionIndex;
          }
        }
      }

      // Добавляем последний вопрос
      if (currentQuestion && currentQuestion.options.length === 4) {
        questions.push(currentQuestion);
      }

      console.log(`📚 Leader questions loaded: ${questions.length} questions`);
      res.json(questions);
    } catch (error) {
      console.error('Error reading leader questions:', error);
      res.status(500).json({ error: "Failed to load questions" });
    }
  });

  // Get watcher questions
  app.get("/api/watcher-questions", async (req, res) => {
    try {
      const fs = await import('fs');
      const path = await import('path');

      const filePath = path.join(process.cwd(), '150_questions_slediashie.txt');
      const content = fs.readFileSync(filePath, 'utf-8');
      const lines = content.split('\n');

      const questions: any[] = [];
      let currentQuestion: any = null;
      let idCounter = 1;

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();

        // Новый формат: "1. Какой вопрос?"
        const questionMatch = line.match(/^(\d+)\.\s+(.+)$/);
        if (questionMatch) {
          // Сохраняем предыдущий вопрос если он есть
          if (currentQuestion && currentQuestion.options.length === 4) {
            questions.push(currentQuestion);
          }

          currentQuestion = {
            id: idCounter++,
            question: questionMatch[2],
            points: 1,
            options: [],
            correctAnswer: 0
          };
          continue;
        }

        // Парсим варианты ответов: "A) Текст" или "A) Текст (верно)"
        const optionMatch = line.match(/^([A-D])\)\s+(.+)$/);
        if (optionMatch && currentQuestion) {
          let optionText = optionMatch[2];
          const isCorrect = optionText.includes('(верно)');

          // Убираем "(верно)" из текста
          optionText = optionText.replace(/\s*\(верно\)\s*$/, '').trim();

          const optionIndex = currentQuestion.options.length;
          currentQuestion.options.push(optionText);

          if (isCorrect) {
            currentQuestion.correctAnswer = optionIndex;
          }
        }
      }

      // Добавляем последний вопрос
      if (currentQuestion && currentQuestion.options.length === 4) {
        questions.push(currentQuestion);
      }

      console.log(`📚 Watcher questions loaded: ${questions.length} questions`);
      res.json(questions);
    } catch (error) {
      console.error('Error reading watcher questions:', error);
      res.status(500).json({ error: "Failed to load questions" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

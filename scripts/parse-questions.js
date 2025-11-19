import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read the question file
const filePath = path.join(__dirname, '..', 'question.txt.txt');
const content = fs.readFileSync(filePath, 'utf-8');

// Parse questions
const questions = [];
const lines = content.split('\n');

// Combine multi-line questions
const combinedLines = [];
let currentLine = '';

for (const line of lines) {
  const trimmedLine = line.trim();
  if (!trimmedLine) continue;
  
  if (/^\d+\./.test(trimmedLine)) {
    if (currentLine) {
      combinedLines.push(currentLine);
    }
    currentLine = trimmedLine;
  } else if (currentLine) {
    currentLine += ' ' + trimmedLine;
  }
}

if (currentLine) {
  combinedLines.push(currentLine);
}

for (const line of combinedLines) {
  // Match pattern: number. question text a) option1 b) option2 c) option3 d) option4 (correct_answer)
  const match = line.match(/^\d+\.\s*(.*?)\s+a\)\s*(.*?)\s+b\)\s*(.*?)\s+c\)\s*(.*?)\s+d\)\s*(.*?)\s*\((\w)\)$/);
  
  if (match) {
    const [, questionText, optionA, optionB, optionC, optionD, correctAnswer] = match;
    
    // Map letter to index (a=0, b=1, c=2, d=3)
    const answerMap = { 'a': 0, 'b': 1, 'c': 2, 'd': 3 };
    const correctIndex = answerMap[correctAnswer.toLowerCase()];
    
    questions.push({
      id: questions.length + 1,
      question: questionText.trim(),
      options: [
        optionA.trim(),
        optionB.trim(), 
        optionC.trim(),
        optionD.trim()
      ],
      correctAnswer: correctIndex,
      points: 1
    });
  }
}

console.log(`Parsed ${questions.length} questions`);

// Create TypeScript file
const tsContent = `import type { Question } from "@shared/schema";

export const questions: Question[] = ${JSON.stringify(questions, null, 2)};

export function getRandomQuestions(count: number = 15): Question[] {
  const shuffled = [...questions].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}
`;

// Write to the questions file
const outputPath = path.join(__dirname, '..', 'client', 'src', 'data', 'questions.ts');
fs.writeFileSync(outputPath, tsContent);

console.log(`Generated ${questions.length} questions in ${outputPath}`);

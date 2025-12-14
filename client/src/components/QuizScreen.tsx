import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import CircularTimer from "./CircularTimer";
import ProgressBar from "./ProgressBar";
import type { Question } from "@shared/schema";

interface QuizScreenProps {
  question: Question & { hasImage?: boolean; imagePath?: string };
  currentQuestionIndex: number;
  totalQuestions: number;
  onAnswer: (answerIndex: number) => void;
  onTimeUp: () => void;
}

export default function QuizScreen({
  question,
  currentQuestionIndex,
  totalQuestions,
  onAnswer,
  onTimeUp,
}: QuizScreenProps) {
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(15);

  // Handle tab visibility changes
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        // Tab was hidden, immediately finish the test
        onTimeUp();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Timer logic
    let timer: NodeJS.Timeout;
    if (timeLeft > 0) {
      timer = setTimeout(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            onTimeUp();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      onTimeUp();
    }

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      clearTimeout(timer);
    };
  }, [timeLeft, onTimeUp]);

  // Reset timer and selection when question changes
  useEffect(() => {
    setSelectedAnswer(null);
    setTimeLeft(15);
    // Force a re-render to ensure the timer starts fresh
    const timer = setTimeout(() => {
      setTimeLeft(15);
    }, 10);

    return () => clearTimeout(timer);
  }, [question.id]);

  const handleSelectAnswer = (index: number) => {
    setSelectedAnswer(index);
  };

  const handleSubmit = () => {
    if (selectedAnswer !== null) {
      onAnswer(selectedAnswer);
    }
  };

  const letters = ["А", "Б", "В", "Г"];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8 bg-background">
      <div className="w-full max-w-4xl space-y-6">
        <ProgressBar current={currentQuestionIndex + 1} total={totalQuestions} />

        <Card>
          <CardContent className="p-8">
            <div className="flex items-start justify-between gap-6 mb-8">
              <div className="flex gap-2">
                <Badge variant="secondary" data-testid={`badge-question-${currentQuestionIndex + 1}`}>
                  Вопрос {currentQuestionIndex + 1}
                </Badge>
                <Badge
                  variant={question.points === 2 ? "default" : "outline"}
                  data-testid={`badge-points-${question.points}`}
                >
                  {question.points} {question.points === 1 ? "балл" : "балла"}
                </Badge>
              </div>
              <CircularTimer seconds={timeLeft} maxSeconds={15} />
            </div>

            <h2 className="text-2xl font-semibold mb-8 leading-relaxed select-none" data-testid="text-question">
              {question.question}
            </h2>

            {question.hasImage && question.imagePath && (
              <div className="mb-8 flex justify-center">
                <img
                  src={question.imagePath}
                  alt="Question image"
                  className="max-w-full max-h-64 rounded-lg shadow-lg object-contain"
                />
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
              {question.options.map((option, index) => (
                <Button
                  key={index}
                  variant={selectedAnswer === index ? "default" : "outline"}
                  className="h-auto min-h-16 p-4 text-left justify-start whitespace-normal select-none"
                  onClick={() => handleSelectAnswer(index)}
                  data-testid={`button-answer-${index}`}
                >
                  <span className="font-semibold mr-3 select-none">{letters[index]}</span>
                  <span className="select-none">{option}</span>
                </Button>
              ))}
            </div>

            <Button
              onClick={handleSubmit}
              disabled={selectedAnswer === null}
              size="lg"
              className="w-full"
              data-testid="button-submit-answer"
            >
              {currentQuestionIndex + 1 === totalQuestions ? "Завершить тест" : "Следующий вопрос"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { CheckCircle2, XCircle } from "lucide-react";
import type { Question, UserAnswer } from "@shared/schema";

interface ResultsScreenProps {
  score: number;
  maxScore: number;
  questions: Question[];
  userAnswers: UserAnswer[];
}

export default function ResultsScreen({
  score,
  maxScore,
  questions,
  userAnswers,
}: ResultsScreenProps) {
  const getMessage = () => {
    const percentage = (score / maxScore) * 100;
    if (percentage >= 90) return "Отличный результат! 🎉";
    if (percentage >= 70) return "Хороший результат!";
    if (percentage >= 50) return "Неплохо, но есть куда расти";
    return "Стоит повторить материал";
  };

  const letters = ["А", "Б", "В", "Г"];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8 bg-background">
      <div className="w-full max-w-4xl space-y-6">
        <Card>
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-3xl font-semibold mb-2">Результаты теста</CardTitle>
            <div className="flex flex-col items-center gap-4 mt-6">
              <div className="text-6xl font-bold font-mono text-primary" data-testid="text-score">
                {score}
              </div>
              <div className="text-xl text-muted-foreground">
                из {maxScore} возможных баллов
              </div>
              <div className="text-lg font-medium">
                {getMessage()}
              </div>
            </div>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Обзор ответов</CardTitle>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              {questions.map((question, index) => {
                const userAnswer = userAnswers[index];
                const isCorrect = userAnswer?.isCorrect;

                return (
                  <AccordionItem key={question.id} value={`item-${index}`}>
                    <AccordionTrigger className="hover:no-underline">
                      <div className="flex items-center gap-3 flex-1 text-left">
                        {isCorrect ? (
                          <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                        ) : (
                          <XCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
                        )}
                        <span className="flex-1">Вопрос {index + 1}</span>
                        <Badge variant={isCorrect ? "default" : "destructive"}>
                          {isCorrect ? `+${question.points}` : "0"} {(() => {
                            const points = isCorrect ? question.points : 0;
                            if (points === 1) return "балл";
                            if (points >= 2 && points <= 4) return "балла";
                            return "баллов";
                          })()}
                        </Badge>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="space-y-4 pt-2">
                        <p className="font-medium select-none">{question.question}</p>

                        {!isCorrect && userAnswer && (
                          <div className="space-y-2">
                            <div className="flex items-start gap-2 text-red-600">
                              <XCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                              <div>
                                <span className="font-medium select-none">Ваш ответ: </span>
                                <span className="select-none">{letters[userAnswer.selectedAnswer]}) {question.options[userAnswer.selectedAnswer]}</span>
                              </div>
                            </div>
                            <div className="flex items-start gap-2 text-green-600">
                              <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
                              <div>
                                <span className="font-medium select-none">Правильный ответ: </span>
                                <span className="select-none">{letters[question.correctAnswer]}) {question.options[question.correctAnswer]}</span>
                              </div>
                            </div>
                          </div>
                        )}

                        {isCorrect && (
                          <div className="flex items-start gap-2 text-green-600">
                            <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
                            <div>
                              <span className="font-medium select-none">Правильный ответ: </span>
                              <span className="select-none">{letters[question.correctAnswer]}) {question.options[question.correctAnswer]}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="text-center text-muted-foreground">
              <p className="text-sm">
                Администрация увидела ваш результат, в ближайшее время с вами свяжутся
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

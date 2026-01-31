import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { CheckCircle2, XCircle, List, Search } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useState, useMemo } from "react";
import type { Question, UserAnswer } from "@shared/schema";

import { motion, AnimatePresence } from "framer-motion";

interface ResultsScreenProps {
  score: number;
  maxScore: number;
  questions: Question[];
  allQuestions: Question[];
  userAnswers: UserAnswer[];
  onRestart?: () => void;
}

export default function ResultsScreen({
  score,
  maxScore,
  questions,
  allQuestions,
  userAnswers,
  onRestart,
}: ResultsScreenProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const getMessage = () => {
    const percentage = (score / maxScore) * 100;
    if (percentage >= 90) return "Отличный результат! 🎉";
    if (percentage >= 70) return "Хороший результат!";
    if (percentage >= 50) return "Неплохо, но есть куда расти";
    return "Стоит повторить материал";
  };

  const letters = ["А", "Б", "В", "Г"];

  const filteredQuestions = useMemo(() => {
    if (!searchQuery) return allQuestions;
    return allQuestions.filter(q =>
      q.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.options.some(opt => opt.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [allQuestions, searchQuery]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8 bg-[radial-gradient(ellipse_at_bottom,_var(--tw-gradient-stops))] from-primary/10 via-background to-background">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-4xl space-y-6"
      >
        <Card className="border-primary/10 bg-card/50 backdrop-blur-sm overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-50" />
          <CardHeader className="text-center pb-8 pt-10">
            <CardTitle className="text-4xl font-black mb-2 bg-clip-text text-transparent bg-gradient-to-b from-foreground to-foreground/70 tracking-tight">
              Результаты теста
            </CardTitle>
            <div className="flex flex-col items-center gap-6 mt-8">
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="relative"
              >
                <div className="text-8xl font-black font-mono text-primary drop-shadow-[0_0_15px_rgba(var(--primary),0.3)]" data-testid="text-score">
                  {score}
                </div>
              </motion.div>
              <div className="text-xl text-muted-foreground font-medium">
                из {maxScore} возможных баллов
              </div>
              <Badge variant="secondary" className="text-lg px-6 py-2 rounded-full border-primary/20 bg-primary/5 text-primary">
                {getMessage()}
              </Badge>
            </div>
          </CardHeader>
        </Card>

        <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-xl font-bold flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-primary" />
              Обзор ответов
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              {questions.map((question, index) => {
                const userAnswer = userAnswers[index];
                const isCorrect = userAnswer?.isCorrect;

                return (
                  <AccordionItem key={question.id} value={`item-${index}`} className="border-border/40">
                    <AccordionTrigger className="hover:no-underline py-4">
                      <div className="flex items-center gap-4 flex-1 text-left">
                        {isCorrect ? (
                          <div className="w-8 h-8 rounded-full bg-green-500/10 flex items-center justify-center shrink-0">
                            <CheckCircle2 className="w-5 h-5 text-green-500" />
                          </div>
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-red-500/10 flex items-center justify-center shrink-0">
                            <XCircle className="w-5 h-5 text-red-500" />
                          </div>
                        )}
                        <span className="flex-1 font-semibold">Вопрос {index + 1}</span>
                        <Badge variant={isCorrect ? "default" : "destructive"} className="rounded-lg px-3">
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
                      <div className="space-y-4 pt-2 pb-4">
                        <p className="font-bold text-lg select-none leading-tight">{question.question}</p>

                        {!isCorrect && userAnswer && (
                          <div className="grid gap-3">
                            <div className="flex items-start gap-3 p-3 rounded-xl bg-red-500/5 border border-red-500/10 text-red-600">
                              <XCircle className="w-5 h-5 mt-0.5 shrink-0" />
                              <div>
                                <span className="font-bold block text-xs uppercase tracking-wider mb-1 opacity-70">Ваш ответ</span>
                                <span className="select-none font-medium">{letters[userAnswer.selectedAnswer]}) {question.options[userAnswer.selectedAnswer]}</span>
                              </div>
                            </div>
                            <div className="flex items-start gap-3 p-3 rounded-xl bg-green-500/5 border border-green-500/10 text-green-600">
                              <CheckCircle2 className="w-5 h-5 mt-0.5 shrink-0" />
                              <div>
                                <span className="font-bold block text-xs uppercase tracking-wider mb-1 opacity-70">Правильный ответ</span>
                                <span className="select-none font-medium">{letters[question.correctAnswer]}) {question.options[question.correctAnswer]}</span>
                              </div>
                            </div>
                          </div>
                        )}

                        {isCorrect && (
                          <div className="flex items-start gap-3 p-3 rounded-xl bg-green-500/5 border border-green-500/10 text-green-600">
                            <CheckCircle2 className="w-5 h-5 mt-0.5 shrink-0" />
                            <div>
                              <span className="font-bold block text-xs uppercase tracking-wider mb-1 opacity-70">Правильный ответ</span>
                              <span className="select-none font-medium">{letters[question.correctAnswer]}) {question.options[question.correctAnswer]}</span>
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

        <Card className="border-primary/10 bg-card/40 backdrop-blur-xl">
          <CardContent className="p-8">
            <div className="text-center space-y-6">
              <p className="text-muted-foreground font-medium">
                Это было тренировочное прохождение. Вы можете попробовать еще раз, чтобы закрепить знания.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                {onRestart && (
                  <Button onClick={onRestart} className="w-full sm:w-72 h-14 rounded-2xl text-lg font-black shadow-xl shadow-primary/20" size="lg">
                    К выбору тестов
                  </Button>
                )}

                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="w-full sm:w-72 h-14 rounded-2xl text-lg font-bold border-primary/20 hover:bg-primary/5 transition-all flex items-center justify-center gap-3" size="lg">
                      <List className="w-5 h-5 shrink-0" />
                      <span>Весь список вопросов</span>
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col p-0 border-primary/10 bg-card/95 backdrop-blur-xl rounded-3xl">
                    <DialogHeader className="p-8 pb-4">
                      <DialogTitle className="text-3xl font-black flex items-center gap-3 tracking-tight">
                        <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                          <List className="text-primary w-6 h-6" />
                        </div>
                        Все вопросы теста
                      </DialogTitle>
                      <p className="text-muted-foreground mt-2 font-medium">
                        В этом списке {allQuestions.length} вопросов. Вы можете изучить их все для подготовки.
                      </p>
                      <div className="relative mt-6">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                        <Input
                          placeholder="Найдите нужный вопрос или ответ..."
                          className="pl-12 h-14 bg-muted/50 border-none rounded-2xl focus-visible:ring-primary/40 text-lg"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                        />
                      </div>
                    </DialogHeader>

                    <div className="flex-1 overflow-y-auto p-8 pt-2 space-y-4">
                      <AnimatePresence mode="popLayout">
                        {filteredQuestions.length === 0 ? (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="text-center py-20 text-muted-foreground italic text-lg"
                          >
                            Вопросы не найдены. Попробуйте другой запрос.
                          </motion.div>
                        ) : (
                          filteredQuestions.map((q, idx) => (
                            <motion.div
                              layout
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              key={q.id}
                            >
                              <Card className="border-primary/5 bg-primary/[0.02] hover:bg-primary/[0.04] transition-colors rounded-2xl shadow-none">
                                <CardContent className="p-6 space-y-4">
                                  <div className="flex gap-4">
                                    <div className="shrink-0 w-10 h-10 rounded-xl bg-background border border-border flex items-center justify-center text-sm font-black text-muted-foreground shadow-sm">
                                      #{idx + 1}
                                    </div>
                                    <p className="font-black text-foreground text-xl leading-snug">{q.question}</p>
                                  </div>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pl-14">
                                    {q.options.map((opt, optIdx) => (
                                      <div
                                        key={optIdx}
                                        className={`text-sm p-3 rounded-xl border transition-all ${optIdx === q.correctAnswer
                                          ? "bg-green-500/10 border-green-500/20 text-green-700 font-bold dark:text-green-400 shadow-[0_0_20px_-5px_rgba(34,197,94,0.4)]"
                                          : "bg-background/50 border-border/40 text-muted-foreground"
                                          }`}
                                      >
                                        <div className="flex items-center gap-3">
                                          <span className="font-mono text-[10px] font-bold opacity-60 px-2 py-1 rounded bg-muted uppercase shrink-0">{letters[optIdx]}</span>
                                          <span className="flex-1 leading-tight">{opt}</span>
                                          {optIdx === q.correctAnswer && (
                                            <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0" />
                                          )}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </CardContent>
                              </Card>
                            </motion.div>
                          ))
                        )}
                      </AnimatePresence>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

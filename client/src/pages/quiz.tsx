import { useState, useEffect, useCallback, useRef } from "react";
import WelcomeScreen from "@/components/WelcomeScreen";
import QuizScreen from "@/components/QuizScreen";
import ResultsScreen from "@/components/ResultsScreen";
import TabExitModal from "@/components/TabExitModal";
import AdminPanel from "@/components/AdminPanel";
import AccessDenied from "@/components/AccessDenied";
import { questions, getRandomQuestions } from "@/data/questions";
import type { UserAnswer, Question } from "@shared/schema";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

type QuizState = "welcome" | "quiz" | "results" | "tabExit";

const shuffleArray = <T,>(array: T[]): T[] => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

export default function Quiz() {
  const [state, setState] = useState<QuizState>("welcome");
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<UserAnswer[]>([]);
  const [score, setScore] = useState(0);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [testStartTime, setTestStartTime] = useState<number | null>(null);
  const [questionStartTime, setQuestionStartTime] = useState<number | null>(null);
  const [answerTimes, setAnswerTimes] = useState<number[]>([]);
  const [shuffledQuestions, setShuffledQuestions] = useState<Question[]>([]);
  const [shuffledOptions, setShuffledOptions] = useState<Map<number, number[]>>(new Map());

  const queryClient = useQueryClient();

  // Initialize shuffled questions and options
  useEffect(() => {
    const allQuestions = getRandomQuestions(110);

    // Take 15 random questions from all questions
    const randomQuestions = shuffleArray(allQuestions).slice(0, 15);

    setShuffledQuestions(randomQuestions);

    const newShuffledOptions = new Map<number, number[]>();
    randomQuestions.forEach((question) => {
      const optionIndices = Array.from({ length: question.options.length }, (_, i) => i);
      const shuffledIndices = shuffleArray(optionIndices);
      newShuffledOptions.set(question.id, shuffledIndices);
    });
    setShuffledOptions(newShuffledOptions);
  }, []);

  // Set points for questions 13, 14 and 15
  useEffect(() => {
    if (shuffledQuestions.length > 0) {
      const updatedQuestions = [...shuffledQuestions];

      // 13-й вопрос (индекс 12)
      if (updatedQuestions.length > 12) {
        updatedQuestions[12] = {
          ...updatedQuestions[12],
          points: 2 // 2 балла за 13-й вопрос
        };
      }

      // 14-й вопрос (индекс 13)
      if (updatedQuestions.length > 13) {
        updatedQuestions[13] = {
          ...updatedQuestions[13],
          points: 2
        };
      }

      // 15-й вопрос (индекс 14)
      if (updatedQuestions.length > 14) {
        updatedQuestions[14] = {
          ...updatedQuestions[14],
          points: 2
        };
      }

      setShuffledQuestions(updatedQuestions);
    }
  }, [shuffledQuestions.length]);

  const { data: accessCheck, isLoading } = useQuery<{ 
    allowed: boolean; 
    ip: string; 
    hasCompletedTest: boolean;
    testResult?: {
      score: number;
      maxScore: number;
      timeSpent: number;
      completedAt: string;
    }
  }>({ 
    queryKey: ["/api/check-access"],
    refetchInterval: false,
    retry: false,
  });

  const submitTestResult = useMutation({
    mutationFn: async (data: {
      score: number;
      maxScore: number;
      timeSpent: number;
      answers: Array<{
        questionId: number;
        correct: boolean;
        timeSpent: number;
      }>;
    }) => {
      const response = await fetch('/api/test-result', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error('Failed to submit test result');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/check-access"] });
    }
  });

  const handleTabVisibilityChange = useCallback(() => {
    if (document.hidden && state === "quiz") {
      handleTimeUp();
    }
  }, [state]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') {
      e.preventDefault();
      setShowAdminPanel(true);
    }
  }, []);

  // Handle tab switching and window focus
  const handleBlur = useCallback(() => {
    // We don't need to do anything on blur anymore
    // as the QuizScreen component handles tab switching internally
  }, []);

  const handleFocus = useCallback(() => {
    // We don't need to do anything on focus anymore
    // as the QuizScreen component handles tab switching internally
  }, []);

  useEffect(() => {
    document.addEventListener("visibilitychange", handleTabVisibilityChange);
    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", handleFocus);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("visibilitychange", handleTabVisibilityChange);
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleTabVisibilityChange, handleBlur, handleFocus, handleKeyDown]);

  // Check if user has already completed test
  useEffect(() => {
    if (accessCheck?.hasCompletedTest && accessCheck.testResult) {
      setState("results");
      setScore(accessCheck.testResult.score);
    }
  }, [accessCheck]);

  const handleStart = useCallback(() => {
    setState("quiz");
    setCurrentQuestionIndex(0);
    setUserAnswers([]);
    setScore(0);
    setTestStartTime(Date.now());
    setQuestionStartTime(Date.now());
    setAnswerTimes([]);

    // Enter fullscreen mode
    const doc = document.documentElement;
    if (doc.requestFullscreen) {
      doc.requestFullscreen();
    } else if ((doc as any).webkitRequestFullscreen) {
      (doc as any).webkitRequestFullscreen();
    } else if ((doc as any).msRequestFullscreen) {
      (doc as any).msRequestFullscreen();
    }
  }, []);

  const handleAnswer = (selectedAnswerIndex: number) => {
    if (!questionStartTime || !testStartTime) return;

    const questionTime = Math.floor((Date.now() - questionStartTime) / 1000);
    const totalTime = Math.floor((Date.now() - testStartTime) / 1000);

    const currentQuestion = shuffledQuestions[currentQuestionIndex];
    const shuffledIndices = shuffledOptions.get(currentQuestion.id) || [];
    const originalAnswerIndex = shuffledIndices[selectedAnswerIndex];
    const isCorrect = originalAnswerIndex === currentQuestion.correctAnswer;

    const newAnswer: UserAnswer = {
      questionId: currentQuestion.id,
      selectedAnswer: originalAnswerIndex, // Store original answer index
      isCorrect,
    };

    const newAnswers = [...userAnswers, newAnswer];
    const newAnswerTimes = [...answerTimes, questionTime];
    setUserAnswers(newAnswers);
    setAnswerTimes(newAnswerTimes);

    const newScore = score + (isCorrect ? currentQuestion.points : 0);
    setScore(newScore);

    if (currentQuestionIndex + 1 < shuffledQuestions.length) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      setQuestionStartTime(Date.now());
    } else {
      // Test completed
      const resultData = {
        score: newScore,
        maxScore: shuffledQuestions.reduce((sum, q) => sum + q.points, 0),
        timeSpent: totalTime,
        answers: [...newAnswers.map((ua, index) => ({
          questionId: ua.questionId,
          correct: ua.isCorrect,
          timeSpent: newAnswerTimes[index] || 0
        })), {
          questionId: currentQuestion.id,
          correct: isCorrect,
          timeSpent: questionTime,
        }],
      };

      submitTestResult.mutate(resultData);
      setState("results");
    }
  };

  const timeUpProcessed = useRef(false);

  const handleTimeUp = useCallback(() => {
    setQuestionStartTime(prevTime => {
      if (!prevTime || timeUpProcessed.current) return null; // Already processed
      timeUpProcessed.current = true;

      const now = Date.now();
      const questionTime = Math.floor((now - prevTime) / 1000);
      const totalTime = testStartTime ? Math.floor((now - testStartTime) / 1000) : 0;

      // Record the unanswered question as incorrect
      const currentQuestion = shuffledQuestions[currentQuestionIndex];
      const newAnswer: UserAnswer = {
        questionId: currentQuestion.id,
        selectedAnswer: -1, // No answer selected
        isCorrect: false,
      };

      const newAnswers = [...userAnswers, newAnswer];
      const newAnswerTimes = [...answerTimes, questionTime];

      // Update state in a single batch
      setUserAnswers(newAnswers);
      setAnswerTimes(newAnswerTimes);

      // Move to next question or finish test if it was the last question
      if (currentQuestionIndex + 1 < shuffledQuestions.length) {
        timeUpProcessed.current = false; // Reset the flag for the next question
        setTimeout(() => {
          setCurrentQuestionIndex(currentQuestionIndex + 1);
          setQuestionStartTime(Date.now());
        }, 0);
      } else {
        // Test completed
        const resultData = {
          score,
          maxScore: shuffledQuestions.reduce((sum, q) => sum + q.points, 0),
          timeSpent: totalTime,
          answers: newAnswers.map((ua, index) => ({
            questionId: ua.questionId,
            correct: ua.isCorrect,
            timeSpent: newAnswerTimes[index] || 0
          }))
        };

        submitTestResult.mutate(resultData);
        setState("results");
      }

      return null; // Mark as processed
    });
  }, [currentQuestionIndex, userAnswers, answerTimes, score, testStartTime, shuffledQuestions, submitTestResult]);

  const handleRestart = () => {
    // Don't allow restart if test is already completed
    if (accessCheck?.hasCompletedTest) {
      return;
    }

    setState("welcome");
    setCurrentQuestionIndex(0);
    setUserAnswers([]);
    setScore(0);
    setTestStartTime(null);
    setQuestionStartTime(null);
    setAnswerTimes([]);
  };

  const maxScore = questions.reduce((sum, q) => sum + q.points, 0);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Загрузка...</div>
      </div>
    );
  }

  if (accessCheck && !accessCheck.allowed) {
    return (
      <>
        <AccessDenied ip={accessCheck.ip} />
        <AdminPanel open={showAdminPanel} onClose={() => setShowAdminPanel(false)} />
      </>
    );
  }

  return (
    <>
      {state === "welcome" && <WelcomeScreen onStart={handleStart} />}

      {state === "quiz" && (
        <QuizScreen
          question={{
            ...shuffledQuestions[currentQuestionIndex],
            options: shuffledOptions.get(shuffledQuestions[currentQuestionIndex].id)?.map(
              index => shuffledQuestions[currentQuestionIndex].options[index]
            ) || [],
            hasImage: false, // Убрали изображение для всех вопросов
            imagePath: undefined
          }}
          currentQuestionIndex={currentQuestionIndex}
          totalQuestions={shuffledQuestions.length}
          onAnswer={handleAnswer}
          onTimeUp={handleTimeUp}
        />
      )}

      {state === "results" && (
        <ResultsScreen
          score={score}
          maxScore={shuffledQuestions.reduce((sum, q) => sum + q.points, 0)}
          questions={shuffledQuestions}
          userAnswers={userAnswers}
        />
      )}

      <TabExitModal open={state === "tabExit"} />
      <AdminPanel open={showAdminPanel} onClose={() => setShowAdminPanel(false)} />
    </>
  );
}

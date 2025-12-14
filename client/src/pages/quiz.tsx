import { useState, useEffect, useCallback, useRef } from "react";
import WelcomeScreen from "@/components/WelcomeScreen";
import QuizScreen from "@/components/QuizScreen";
import ResultsScreen from "@/components/ResultsScreen";
import TabExitModal from "@/components/TabExitModal";
import AdminPanel from "@/components/AdminPanel";
import AccessDenied from "@/components/AccessDenied";
import TestSelectionScreen from "@/components/TestSelectionScreen";
import { questions as adminQuestions, getRandomQuestions } from "@/data/questions";
import type { UserAnswer, Question } from "@shared/schema";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

type QuizState = "selection" | "welcome" | "quiz" | "results" | "tabExit";
type QuizType = "admin" | "watcher" | "leader" | null;

const shuffleArray = <T,>(array: T[]): T[] => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

export default function Quiz() {
  const [quizType, setQuizType] = useState<QuizType>(null);
  const [state, setState] = useState<QuizState>("selection");
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<UserAnswer[]>([]);
  const [score, setScore] = useState(0);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [testStartTime, setTestStartTime] = useState<number | null>(null);
  const [questionStartTime, setQuestionStartTime] = useState<number | null>(null);
  const [answerTimes, setAnswerTimes] = useState<number[]>([]);
  const [shuffledQuestions, setShuffledQuestions] = useState<Question[]>([]);
  const [shuffledOptions, setShuffledOptions] = useState<Map<number, number[]>>(new Map());
  const { toast } = useToast();

  const queryClient = useQueryClient();

  // Fetch leader questions
  const { data: leaderQuestions } = useQuery<Question[]>({
    queryKey: ["/api/leader-questions"],
    enabled: quizType === "leader",
  });

  // Fetch watcher questions - start loading when type is selected
  const { data: watcherQuestions, isLoading: watcherLoading } = useQuery<Question[]>({
    queryKey: ["/api/watcher-questions"],
    enabled: quizType === "watcher",
    staleTime: Infinity,
  });

  // Initialize questions based on quiz type
  useEffect(() => {
    if (quizType === "admin") {
      const allQuestions = getRandomQuestions(110);
      const randomQuestions = shuffleArray(allQuestions).slice(0, 15);
      setShuffledQuestions(randomQuestions);

      const newShuffledOptions = new Map<number, number[]>();
      randomQuestions.forEach((question) => {
        const optionIndices = Array.from({ length: question.options.length }, (_, i) => i);
        const shuffledIndices = shuffleArray(optionIndices);
        newShuffledOptions.set(question.id, shuffledIndices);
      });
      setShuffledOptions(newShuffledOptions);
    } else if (quizType === "leader" && leaderQuestions) {
      // Leader Test: 30 questions, Max score 40
      // 10 questions worth 2 points, 20 questions worth 1 point

      const randomQuestions = shuffleArray(leaderQuestions).slice(0, 30);

      // Assign points: first 10 get 2 points, rest get 1 point
      // Since they are already shuffled, we can just take the first 10
      const questionsWithPoints = randomQuestions.map((q, index) => ({
        ...q,
        points: index < 10 ? 2 : 1
      }));

      // Shuffle again so the 2-point questions aren't always at the start
      const finalQuestions = shuffleArray(questionsWithPoints);

      setShuffledQuestions(finalQuestions);

      const newShuffledOptions = new Map<number, number[]>();
      finalQuestions.forEach((question) => {
        const optionIndices = Array.from({ length: question.options.length }, (_, i) => i);
        const shuffledIndices = shuffleArray(optionIndices);
        newShuffledOptions.set(question.id, shuffledIndices);
      });
      setShuffledOptions(newShuffledOptions);
    } else if (quizType === "watcher" && watcherQuestions && watcherQuestions.length > 0) {
      // Watcher Test: 30 questions, Max score 40
      // 20 questions worth 1 point, 10 questions worth 2 points
      const randomQuestions = shuffleArray([...watcherQuestions]).slice(0, 30);

      // Assign points: first 10 get 2 points, rest get 1 point
      const questionsWithPoints = randomQuestions.map((q, index) => ({
        ...q,
        points: index < 10 ? 2 : 1
      }));

      // Shuffle again so 2-point questions aren't always at start
      const finalQuestions = shuffleArray(questionsWithPoints);
      setShuffledQuestions(finalQuestions);

      const newShuffledOptions = new Map<number, number[]>();
      finalQuestions.forEach((question) => {
        const optionIndices = Array.from({ length: question.options.length }, (_, i) => i);
        const shuffledIndices = shuffleArray(optionIndices);
        newShuffledOptions.set(question.id, shuffledIndices);
      });
      setShuffledOptions(newShuffledOptions);
    }
  }, [quizType, leaderQuestions, watcherQuestions]);

  // Set points for questions 13, 14 and 15 (Only for Admin Test)
  useEffect(() => {
    if (quizType === "admin" && shuffledQuestions.length > 0) {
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
  }, [shuffledQuestions.length, quizType]);

  const { data: accessCheck, isLoading } = useQuery<{
    allowed: boolean;
    testTypeAllowed?: boolean;
    allowedTests?: string[];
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
      quizType?: string;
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
      localStorage.removeItem('quiz_progress'); // Clear progress on success
    }
  });

  // Save progress to localStorage
  useEffect(() => {
    if (state === 'quiz' && shuffledQuestions.length > 0) {
      const progress = {
        quizType,
        questions: shuffledQuestions,
        options: Array.from(shuffledOptions.entries()),
        currentQuestionIndex,
        userAnswers,
        score,
        testStartTime,
        answerTimes
      };
      localStorage.setItem('quiz_progress', JSON.stringify(progress));
    }
  }, [state, quizType, shuffledQuestions, shuffledOptions, currentQuestionIndex, userAnswers, score, testStartTime, answerTimes]);

  // Recover progress or finish interrupted test on mount
  useEffect(() => {
    const savedProgress = localStorage.getItem('quiz_progress');
    if (savedProgress) {
      try {
        const progress = JSON.parse(savedProgress);

        // If we have saved progress, it means the user refreshed or closed the tab during a test.
        // We should treat this as a finished test and submit the result.

        // Restore necessary state to show results
        setShuffledQuestions(progress.questions);
        setUserAnswers(progress.userAnswers);
        setScore(progress.score);

        const totalTime = progress.testStartTime ? Math.floor((Date.now() - progress.testStartTime) / 1000) : 0;

        const resultData = {
          score: progress.score,
          maxScore: progress.questions.reduce((sum: number, q: Question) => sum + q.points, 0),
          timeSpent: totalTime,
          quizType: progress.quizType,
          answers: progress.userAnswers.map((ua: UserAnswer, index: number) => ({
            questionId: ua.questionId,
            correct: ua.isCorrect,
            timeSpent: progress.answerTimes[index] || 0
          }))
        };

        submitTestResult.mutate(resultData);

        // Save details for results screen
        localStorage.setItem('quiz_result_details', JSON.stringify({
          questions: progress.questions,
          userAnswers: progress.userAnswers,
          score: progress.score
        }));

        setState("results");
        localStorage.removeItem('quiz_progress'); // Clear after recovery/submission

      } catch (e) {
        console.error("Failed to parse saved progress", e);
        localStorage.removeItem('quiz_progress');
      }
    }
  }, []);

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

      // Try to load detailed results from localStorage
      const savedDetails = localStorage.getItem('quiz_result_details');
      if (savedDetails) {
        try {
          const details = JSON.parse(savedDetails);
          setShuffledQuestions(details.questions);
          setUserAnswers(details.userAnswers);
        } catch (e) {
          console.error("Failed to parse saved result details", e);
        }
      }
    }
  }, [accessCheck]);

  const handleTestSelect = (type: Exclude<QuizType, null>) => {

    // Проверяем, есть ли доступ к выбранному тесту
    const allowedTests = accessCheck?.allowedTests || [];
    // Если массив пустой - значит IP добавлен до реализации проверки или бот не смог проверить беседы
    // В этом случае блокируем доступ
    if (allowedTests.length === 0 || !allowedTests.includes(type)) {
      const chatInfo: Record<string, string> = {
        'leader': 'беседе 7 (лидеры)',
        'admin': 'беседе 8 (админы)',
        'watcher': 'беседе 9 (следящие)'
      };
      toast({
        title: "Нет доступа",
        description: `Для прохождения этого теста вы должны состоять в ${chatInfo[type] || 'соответствующей беседе'}. Напишите боту заново для получения доступа.`,
        variant: "destructive",
      });
      return;
    }

    setQuizType(type);
    // sessionStorage.setItem('quizType', type); // Removed to allow return to selection on refresh
    setState("welcome");
  };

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
        quizType: quizType || undefined,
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

      // Save details for results screen
      localStorage.setItem('quiz_result_details', JSON.stringify({
        questions: shuffledQuestions,
        userAnswers: [...newAnswers, newAnswer],
        score: newScore
      }));

      setState("results");
    }
  };

  const timeUpProcessed = useRef(false);

  const handleTimeUp = useCallback(() => {
    if (document.hidden) {
      // Forced finish
      const totalTime = testStartTime ? Math.floor((Date.now() - testStartTime) / 1000) : 0;

      const resultData = {
        score,
        maxScore: shuffledQuestions.reduce((sum, q) => sum + q.points, 0),
        timeSpent: totalTime,
        quizType: quizType || undefined,
        answers: userAnswers.map((ua, index) => ({
          questionId: ua.questionId,
          correct: ua.isCorrect,
          timeSpent: answerTimes[index] || 0
        }))
      };

      submitTestResult.mutate(resultData);

      // Save details for results screen
      localStorage.setItem('quiz_result_details', JSON.stringify({
        questions: shuffledQuestions,
        userAnswers: userAnswers,
        score: score
      }));

      setState("results");
      return;
    }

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
          quizType: quizType || undefined,
          answers: newAnswers.map((ua, index) => ({
            questionId: ua.questionId,
            correct: ua.isCorrect,
            timeSpent: newAnswerTimes[index] || 0
          }))
        };

        submitTestResult.mutate(resultData);

        // Save details for results screen
        localStorage.setItem('quiz_result_details', JSON.stringify({
          questions: shuffledQuestions,
          userAnswers: [...newAnswers, newAnswer],
          score: score
        }));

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

    sessionStorage.removeItem('quizType');
    localStorage.removeItem('quiz_progress'); // Clear progress
    setState("selection");
    setQuizType(null);
    setCurrentQuestionIndex(0);
    setUserAnswers([]);
    setScore(0);
    setTestStartTime(null);
    setQuestionStartTime(null);
    setAnswerTimes([]);
  };

  const handleBackToSelection = () => {
    sessionStorage.removeItem('quizType');
    setQuizType(null);
    setState("selection");
  };

  const maxScore = shuffledQuestions.reduce((sum, q) => sum + q.points, 0);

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
      {state === "selection" && <TestSelectionScreen onSelect={handleTestSelect} />}

      {state === "welcome" && (
        <WelcomeScreen
          onStart={handleStart}
          onBack={handleBackToSelection}
          quizType={quizType}
        />
      )}

      {state === "quiz" && shuffledQuestions.length > 0 && shuffledQuestions[currentQuestionIndex] && (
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

      {state === "quiz" && (shuffledQuestions.length === 0 || !shuffledQuestions[currentQuestionIndex]) && (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-xl">Загрузка вопросов...</div>
        </div>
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

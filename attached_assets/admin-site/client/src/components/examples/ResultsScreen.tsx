import ResultsScreen from '../ResultsScreen';

export default function ResultsScreenExample() {
  const sampleQuestions = [
    {
      id: 1,
      question: "Какой язык программирования используется для веб-разработки на стороне клиента?",
      options: ["Python", "JavaScript", "Java", "C++"],
      correctAnswer: 1,
      points: 1,
    },
    {
      id: 2,
      question: "Что означает HTML?",
      options: ["HyperText Markup Language", "High Tech Modern Language", "Home Tool Markup Language", "Hyperlinks and Text Markup Language"],
      correctAnswer: 0,
      points: 1,
    },
    {
      id: 3,
      question: "Какой из этих фреймворков является библиотекой React?",
      options: ["Angular", "Vue.js", "React", "Svelte"],
      correctAnswer: 2,
      points: 2,
    },
  ];

  const sampleAnswers = [
    { questionId: 1, selectedAnswer: 1, isCorrect: true },
    { questionId: 2, selectedAnswer: 2, isCorrect: false },
    { questionId: 3, selectedAnswer: 2, isCorrect: true },
  ];

  return (
    <ResultsScreen
      score={4}
      maxScore={4}
      questions={sampleQuestions}
      userAnswers={sampleAnswers}
      onRestart={() => console.log('Restarting quiz...')}
    />
  );
}

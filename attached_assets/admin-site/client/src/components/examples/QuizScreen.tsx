import QuizScreen from '../QuizScreen';

export default function QuizScreenExample() {
  const sampleQuestion = {
    id: 1,
    question: "Какой язык программирования используется для веб-разработки на стороне клиента?",
    options: [
      "Python",
      "JavaScript",
      "Java",
      "C++",
    ],
    correctAnswer: 1,
    points: 1,
  };

  return (
    <QuizScreen
      question={sampleQuestion}
      currentQuestionIndex={0}
      totalQuestions={15}
      onAnswer={(answer) => console.log('Selected answer:', answer)}
      onTimeUp={() => console.log('Time is up!')}
    />
  );
}

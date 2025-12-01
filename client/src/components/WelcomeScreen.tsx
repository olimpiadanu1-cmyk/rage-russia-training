import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Clock, AlertTriangle, Trophy } from "lucide-react";

interface WelcomeScreenProps {
  onStart: () => void;
}

export default function WelcomeScreen({ onStart }: WelcomeScreenProps) {
  const rules = [
    {
      icon: Clock,
      title: "15 вопросов",
      description: "На каждый вопрос отводится 15 секунд",
    },
    {
      icon: AlertTriangle,
      title: "Не переключайте вкладки",
      description: "Если вы выйдете из вкладки, тест автоматически завершится",
    },
    {
      icon: Trophy,
      title: "Система оценок",
      description:
        "12 вопросов по 1 баллу и 3 вопроса по 2 балла (максимум 18 баллов)",
    },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center p-8 bg-background">
      <Card className="w-full max-w-2xl">
        <CardHeader className="text-center pb-4">
          <CardTitle className="text-3xl font-semibold">
            Правила теста
          </CardTitle>
          <CardDescription className="text-base mt-2">
            Внимательно прочитайте правила перед началом теста
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {rules.map((rule, index) => (
            <div key={index} className="flex gap-4 items-start">
              <div className="flex-shrink-0 w-12 h-12 rounded-md bg-primary/10 flex items-center justify-center">
                <rule.icon className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-1">{rule.title}</h3>
                <p className="text-muted-foreground">{rule.description}</p>
              </div>
            </div>
          ))}
          <Button
            onClick={onStart}
            size="lg"
            className="w-full mt-6"
            data-testid="button-start-quiz"
          >
            Начать тест
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

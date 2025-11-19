import { Progress } from "@/components/ui/progress";

interface ProgressBarProps {
  current: number;
  total: number;
}

export default function ProgressBar({ current, total }: ProgressBarProps) {
  const percentage = (current / total) * 100;
  
  return (
    <div className="w-full">
      <Progress value={percentage} className="h-2" />
      <div className="mt-2 text-sm text-muted-foreground text-center font-medium">
        Вопрос {current} из {total}
      </div>
    </div>
  );
}

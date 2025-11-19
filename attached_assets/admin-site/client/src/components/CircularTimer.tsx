interface CircularTimerProps {
  seconds: number;
  maxSeconds: number;
}

export default function CircularTimer({ seconds, maxSeconds }: CircularTimerProps) {
  const percentage = (seconds / maxSeconds) * 100;
  const circumference = 2 * Math.PI * 45;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;
  
  const getColor = () => {
    if (seconds >= 15) return "text-green-500";
    if (seconds >= 8) return "text-yellow-500";
    return "text-red-500";
  };

  const isPulsing = seconds <= 5 && seconds > 0;
  
  return (
    <div className="relative w-24 h-24">
      <svg className="transform -rotate-90 w-24 h-24">
        <circle
          cx="48"
          cy="48"
          r="45"
          stroke="currentColor"
          strokeWidth="6"
          fill="none"
          className="text-muted"
        />
        <circle
          cx="48"
          cy="48"
          r="45"
          stroke="currentColor"
          strokeWidth="6"
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className={`${getColor()} transition-all duration-300`}
          strokeLinecap="round"
        />
      </svg>
      <div className={`absolute inset-0 flex items-center justify-center font-mono text-2xl font-bold ${getColor()} ${isPulsing ? 'animate-pulse' : ''}`}>
        {seconds}
      </div>
    </div>
  );
}

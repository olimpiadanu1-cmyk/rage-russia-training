import CircularTimer from '../CircularTimer';

export default function CircularTimerExample() {
  return (
    <div className="flex gap-8 items-center justify-center p-8">
      <CircularTimer seconds={20} maxSeconds={20} />
      <CircularTimer seconds={12} maxSeconds={20} />
      <CircularTimer seconds={5} maxSeconds={20} />
    </div>
  );
}

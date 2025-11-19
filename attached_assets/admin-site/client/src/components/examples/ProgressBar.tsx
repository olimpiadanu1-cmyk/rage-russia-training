import ProgressBar from '../ProgressBar';

export default function ProgressBarExample() {
  return (
    <div className="max-w-md mx-auto p-8">
      <ProgressBar current={7} total={15} />
    </div>
  );
}

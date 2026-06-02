const STEPS = [
  { key: 'pending',   label: 'Placed',    icon: '📋' },
  { key: 'confirmed', label: 'Confirmed', icon: '✅' },
  { key: 'packed',    label: 'Packed',    icon: '📦' },
  { key: 'ready',     label: 'Ready',     icon: '🔔' },
  { key: 'collected', label: 'Collected', icon: '🎉' },
];

export default function OrderTimeline({ status }) {
  const currentIdx = STEPS.findIndex(s => s.key === status);
  const isCancelled = status === 'cancelled' || status === 'expired';

  if (isCancelled) {
    return (
      <div className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 rounded-xl px-4 py-3">
        <span>❌</span>
        <span className="font-medium capitalize">{status}</span>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-0">
      {STEPS.map((step, idx) => {
        const done = idx < currentIdx;
        const active = idx === currentIdx;
        return (
          <div key={step.key} className="flex-1 flex flex-col items-center">
            <div className="flex items-center w-full">
              {idx > 0 && <div className={`flex-1 h-0.5 ${done || active ? 'bg-airport-navy' : 'bg-gray-200 dark:bg-gray-700'}`} />}
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm shrink-0 border-2 transition-all
                ${active ? 'bg-airport-navy border-airport-navy text-white scale-110' :
                  done ? 'bg-green-500 border-green-500 text-white' :
                  'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-gray-400'}`}>
                {done ? '✓' : step.icon}
              </div>
              {idx < STEPS.length - 1 && <div className={`flex-1 h-0.5 ${done ? 'bg-airport-navy' : 'bg-gray-200 dark:bg-gray-700'}`} />}
            </div>
            <p className={`mt-1 text-[10px] font-medium text-center ${active ? 'text-airport-navy dark:text-airport-gold' : done ? 'text-green-600 dark:text-green-400' : 'text-gray-400'}`}>
              {step.label}
            </p>
          </div>
        );
      })}
    </div>
  );
}

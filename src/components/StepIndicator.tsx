"use client";

const STEPS = [
  { num: 1, label: "スキル入力" },
  { num: 2, label: "案件リサーチ" },
  { num: 3, label: "案件を選ぶ" },
  { num: 4, label: "応募サポート" },
];

interface StepIndicatorProps {
  currentStep: number;
}

export default function StepIndicator({ currentStep }: StepIndicatorProps) {
  return (
    <div className="w-full max-w-2xl mx-auto mb-8">
      <div className="flex items-center justify-between relative">
        {STEPS.map((step, i) => {
          const isActive = currentStep === step.num;
          const isCompleted = currentStep > step.num;
          return (
            <div key={step.num} className="flex flex-col items-center relative z-10 flex-1">
              {i > 0 && (
                <div
                  className={`absolute top-4 right-1/2 w-full h-0.5 -z-10 ${
                    currentStep > step.num
                      ? "bg-primary"
                      : currentStep === step.num
                        ? "bg-primary-light"
                        : "bg-gray-200"
                  }`}
                />
              )}
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300 ${
                  isActive
                    ? "bg-primary text-white shadow-lg shadow-primary/30 scale-110"
                    : isCompleted
                      ? "bg-primary text-white"
                      : "bg-gray-200 text-muted"
                }`}
              >
                {isCompleted ? (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  step.num
                )}
              </div>
              <span
                className={`mt-2 text-xs text-center leading-tight ${
                  isActive ? "text-primary font-bold" : isCompleted ? "text-primary" : "text-muted"
                }`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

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
    <div className="w-full max-w-2xl mx-auto mb-10">
      <div className="flex items-start">
        {STEPS.map((step, i) => {
          const isActive = currentStep === step.num;
          const isCompleted = currentStep > step.num;
          const lineCompleted = currentStep > step.num;
          return (
            <div key={step.num} className="flex items-center flex-1 min-w-0">
              {/* 接続ライン（左側のみ・円と円の隙間に配置し数字に重ならない） */}
              {i > 0 && (
                <div
                  className="flex-1 h-[2px] mx-0.5 self-start mt-[18px] shrink min-w-[12px] transition-colors duration-300"
                  style={{
                    backgroundColor: lineCompleted ? "var(--primary)" : "var(--border)",
                  }}
                  aria-hidden
                />
              )}
              <div className="flex flex-col items-center flex-1 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold transition-all duration-300 shrink-0 ${
                    isActive
                      ? "bg-primary text-white shadow-lg shadow-primary/25 scale-105"
                      : isCompleted
                        ? "bg-primary text-white"
                        : "bg-surface border border-border text-muted"
                  }`}
                >
                  {isCompleted ? (
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    step.num
                  )}
                </div>
                <span
                  className={`mt-2.5 text-xs text-center leading-tight font-medium transition-colors ${
                    isActive ? "text-primary" : isCompleted ? "text-foreground" : "text-muted"
                  }`}
                >
                  {step.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

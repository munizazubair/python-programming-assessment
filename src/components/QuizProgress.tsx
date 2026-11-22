import React from 'react';

interface QuizProgressProps {
  currentIndex: number;
  totalQuestions: number;
  sectionTitle: string;
  marks: number;
  answeredCount: number;
}

export const QuizProgress: React.FC<QuizProgressProps> = ({
  currentIndex,
  totalQuestions,
  sectionTitle,
  marks,
  answeredCount,
}) => {
  const progressPercent = Math.round(((currentIndex + 1) / totalQuestions) * 100);

  return (
    <div className="bg-white border border-slate-200 rounded-xl px-4 sm:px-5 py-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
        <div className="flex flex-wrap items-center gap-2 text-slate-600">
          <span className="font-display font-semibold text-slate-900 tabular-nums">
            Question {currentIndex + 1} of {totalQuestions}
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="font-medium text-indigo-700">{sectionTitle}</span>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-600 tabular-nums">
          <span>
            {answeredCount} of {totalQuestions} done
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="font-semibold text-slate-900">
            {marks} {marks === 1 ? 'Mark' : 'Marks'}
          </span>
        </div>
      </div>

      <div className="mt-2.5 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-indigo-600 rounded-full transition-all duration-200"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
    </div>
  );
};

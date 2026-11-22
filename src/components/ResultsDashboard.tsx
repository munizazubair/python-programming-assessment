import React from 'react';
import { Award, CheckCircle2, Code2, Home } from 'lucide-react';
import { QuizSubmissionRecord } from '../types/quiz';

interface ResultsDashboardProps {
  submission: QuizSubmissionRecord;
  onReturnHome: () => void;
}

export const ResultsDashboard: React.FC<ResultsDashboardProps> = ({
  submission,
  onReturnHome,
}) => {
  const passed = submission.percentage >= 60;

  let heading = 'Keep Practicing!';
  if (submission.percentage >= 90) heading = 'Excellent Work!';
  else if (submission.percentage >= 75) heading = 'Great Job!';
  else if (submission.percentage >= 60) heading = 'Good Effort!';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <Code2 className="w-4 h-4" />
            </div>
            <span className="font-display font-bold text-slate-900 text-sm sm:text-base truncate">
              Python Programming – Assessment
            </span>
          </div>

          <button
            type="button"
            onClick={onReturnHome}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Home</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl p-8 text-center space-y-6">
          <div
            className={`w-14 h-14 rounded-xl mx-auto flex items-center justify-center ${
              passed ? 'bg-emerald-50 text-emerald-600' : 'bg-indigo-50 text-indigo-600'
            }`}
          >
            {passed ? <CheckCircle2 className="w-7 h-7" /> : <Award className="w-7 h-7" />}
          </div>

          <div className="space-y-1.5">
            <p className="text-sm font-medium text-slate-500">
              Assessment Submitted · {submission.studentName}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              {heading}
            </h1>
            <p className="text-sm text-slate-600">
              {passed
                ? 'You have passed the assessment (passing score: 60%).'
                : 'Passing score is 60%. Review your notes and keep practicing.'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="p-5 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-xs text-slate-500">Total Marks</p>
              <p className="mt-1 font-display text-3xl font-bold text-slate-900 tabular-nums">
                {submission.totalScore}{' '}
                <span className="text-base font-normal text-slate-500">
                  / {submission.maxScore}
                </span>
              </p>
            </div>

            <div className="p-5 rounded-xl bg-indigo-50/70 border border-indigo-200">
              <p className="text-xs text-indigo-700 font-medium">Percentage</p>
              <p className="mt-1 font-display text-3xl font-bold text-indigo-700 tabular-nums">
                {submission.percentage}%
              </p>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={onReturnHome}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-display font-semibold text-sm transition-colors cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>Return to Home</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

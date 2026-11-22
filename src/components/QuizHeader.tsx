import React from 'react';
import { Code2, Send } from 'lucide-react';

interface QuizHeaderProps {
  studentName: string;
  onRequestSubmit: () => void;
  isSubmitting: boolean;
}

export const QuizHeader: React.FC<QuizHeaderProps> = ({
  studentName,
  onRequestSubmit,
  isSubmitting,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <Code2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display font-bold text-slate-900 text-sm sm:text-base truncate">
              Python Programming – Assessment
            </h1>
            <p className="text-xs text-slate-500 truncate">
              Class 12 · Student: {studentName}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRequestSubmit}
          disabled={isSubmitting}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Submit Quiz</span>
        </button>
      </div>
    </header>
  );
};

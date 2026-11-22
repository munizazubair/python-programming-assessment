import React from 'react';
import { CheckCircle2, Circle, Bookmark, Send } from 'lucide-react';
import { QUIZ_QUESTIONS, SECTION_META } from '../data/questions';
import { SectionId } from '../types/quiz';

interface QuestionNavigationProps {
  currentIndex: number;
  answeredQuestionIds: Set<number>;
  markedQuestionIds: Set<number>;
  onSelectQuestion: (index: number) => void;
  onRequestSubmit: () => void;
  isSubmitting: boolean;
}

const SECTIONS: SectionId[] = ['A', 'B', 'C', 'D'];

export const QuestionNavigation: React.FC<QuestionNavigationProps> = ({
  currentIndex,
  answeredQuestionIds,
  markedQuestionIds,
  onSelectQuestion,
  onRequestSubmit,
  isSubmitting,
}) => {
  const answeredCount = answeredQuestionIds.size;

  return (
    <aside className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-5">
      <div>
        <h2 className="font-display font-semibold text-sm text-slate-900">
          All Questions
        </h2>
        <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
          {answeredCount} of {QUIZ_QUESTIONS.length} answered
        </p>
      </div>

      <div className="space-y-4">
        {SECTIONS.map((sec) => {
          const sectionQuestions = QUIZ_QUESTIONS.map((q, idx) => ({ q, idx })).filter(
            (item) => item.q.section === sec
          );
          return (
            <div key={sec}>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-medium text-slate-700">{SECTION_META[sec].title}</span>
                <span className="text-slate-400">{SECTION_META[sec].subtitle}</span>
              </div>
              <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-4 gap-1.5">
                {sectionQuestions.map(({ q, idx }) => {
                  const isCurrent = idx === currentIndex;
                  const isAnswered = answeredQuestionIds.has(q.id);
                  const isMarked = markedQuestionIds.has(q.id);

                  let btnClass =
                    'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-100';

                  if (isCurrent) {
                    btnClass = 'bg-indigo-600 text-white border-indigo-600 font-semibold';
                  } else if (isMarked) {
                    btnClass =
                      'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100/80';
                  } else if (isAnswered) {
                    btnClass =
                      'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100/70';
                  }

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => onSelectQuestion(idx)}
                      title={`Question ${q.id}`}
                      className={`relative h-9 rounded-lg border text-xs font-mono tabular-nums transition-colors flex items-center justify-center cursor-pointer ${btnClass}`}
                    >
                      <span>{q.id}</span>
                      {isMarked && !isCurrent && (
                        <span
                          aria-hidden="true"
                          className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-500 border border-white"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Simple Legend */}
      <div className="pt-3 border-t border-slate-200 grid grid-cols-2 gap-2 text-xs text-slate-600">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-indigo-600 shrink-0" />
          <span>Current</span>
        </div>
        <div className="flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>Done</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Circle className="w-3.5 h-3.5 text-slate-300 shrink-0" />
          <span>Not Done</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Bookmark className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span>Review</span>
        </div>
      </div>

      <button
        type="button"
        onClick={onRequestSubmit}
        disabled={isSubmitting}
        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
      >
        <Send className="w-4 h-4" />
        <span>Submit Quiz</span>
      </button>
    </aside>
  );
};

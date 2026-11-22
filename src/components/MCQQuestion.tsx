import React from 'react';
import { Check } from 'lucide-react';
import { MCQQuestionData } from '../types/quiz';
import { SyntaxCodeBlock } from './SyntaxCodeBlock';

interface MCQQuestionProps {
  question: MCQQuestionData;
  selectedOption?: 'A' | 'B' | 'C' | 'D';
  onSelectOption: (option: 'A' | 'B' | 'C' | 'D') => void;
}

export const MCQQuestion: React.FC<MCQQuestionProps> = ({
  question,
  selectedOption,
  onSelectOption,
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-7 space-y-6">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            {question.sectionTitle} · {question.topic}
          </span>
          <span className="font-mono tabular-nums font-medium text-slate-700">
            {question.marks} {question.marks === 1 ? 'Mark' : 'Marks'}
          </span>
        </div>

        <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 leading-snug whitespace-pre-line">
          {question.prompt}
        </h2>

        {question.codeSnippet && (
          <div className="pt-1">
            <SyntaxCodeBlock code={question.codeSnippet} />
          </div>
        )}
      </div>

      <div className="space-y-2.5" role="radiogroup" aria-label={`Question ${question.id} options`}>
        {question.options.map((opt) => {
          const isSelected = selectedOption === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelectOption(opt.key)}
              className={`w-full text-left flex items-start gap-3.5 p-4 rounded-xl border transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-indigo-50/70 border-indigo-600 text-slate-900'
                  : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/70 text-slate-800'
              }`}
            >
              <span
                className={`w-7 h-7 rounded-lg font-mono text-xs font-semibold flex items-center justify-center shrink-0 border transition-colors ${
                  isSelected
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                {opt.key}
              </span>
              <span className="flex-1 text-sm sm:text-base leading-relaxed pt-0.5">
                {opt.text}
              </span>
              {isSelected && (
                <Check className="w-5 h-5 text-indigo-600 shrink-0 mt-1" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

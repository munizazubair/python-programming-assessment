import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Code2, User } from 'lucide-react';
import { SECTION_META, TOTAL_MARKS } from '../data/questions';

interface WelcomeScreenProps {
  initialName?: string;
  onStartQuiz: (studentName: string) => void;
  onRequestTeacherAccess: () => void;
}

const INSTRUCTIONS = [
  'Read each question carefully before choosing or writing your answer.',
  'For multiple-choice questions, click the best option.',
  'For coding questions, type your Python code in the editor and click Run Code to test it.',
  'You can move back and forth between any questions before submitting.',
  'The passing score for this assessment is 60%.',
  'Click Submit Quiz when you are done to see your total marks and percentage.',
];

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  initialName = '',
  onStartQuiz,
  onRequestTeacherAccess,
}) => {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter your name to begin.');
      return;
    }
    if (trimmed.length < 2) {
      setError('Please enter at least 2 characters.');
      return;
    }
    setError('');
    onStartQuiz(trimmed);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Simple Student Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <Code2 className="w-4 h-4" />
            </div>
            <span className="font-display font-bold text-slate-900 text-base sm:text-lg truncate">
              Python Programming – Assessment
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Welcome & Quiz Overview */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <p className="text-sm font-medium text-indigo-600">
                Class 12 · Student Assessment
              </p>
              <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
                Welcome to Your Python Programming Quiz!
              </h1>
              <p className="mt-3 text-base text-slate-600 leading-relaxed max-w-xl">
                Test your Python skills with 20 questions covering fundamentals, conditions,
                loops, and hands-on coding.
              </p>
            </div>

            {/* Passing Score Notice */}
            <div className="bg-indigo-50/70 border border-indigo-200 rounded-xl px-4 py-3.5 flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-indigo-600 shrink-0" />
              <p className="text-sm text-indigo-950 font-medium">
                Passing Score: <span className="font-bold tabular-nums">60%</span> (21 out of{' '}
                {TOTAL_MARKS} marks)
              </p>
            </div>

            {/* Quiz Overview */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <h2 className="font-display font-semibold text-sm text-slate-900">
                  Assessment Overview
                </h2>
                <span className="text-xs text-slate-500 font-mono tabular-nums">
                  20 Questions · {TOTAL_MARKS} Marks
                </span>
              </div>
              <div className="divide-y divide-slate-100 text-sm">
                {(['A', 'B', 'C', 'D'] as const).map((sec) => (
                  <div
                    key={sec}
                    className="px-5 py-3 flex items-center justify-between gap-4"
                  >
                    <div>
                      <span className="font-medium text-slate-900">
                        {SECTION_META[sec].title}
                      </span>
                      <span className="text-slate-400 mx-2">·</span>
                      <span className="text-slate-600">{SECTION_META[sec].subtitle}</span>
                    </div>
                    <span className="font-mono tabular-nums font-semibold text-slate-800 shrink-0">
                      {SECTION_META[sec].maxMarks} Marks
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Instructions + Name Entry */}
          <div className="lg:col-span-5">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Before You Start
                </h2>
                <ol className="mt-3.5 space-y-2.5 text-sm text-slate-700">
                  {INSTRUCTIONS.map((text, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <span className="w-5 h-5 rounded-full bg-indigo-50 text-indigo-700 font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed">{text}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <hr className="border-slate-200" />

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="student-name-input"
                    className="block text-sm font-medium text-slate-900 mb-1.5"
                  >
                    Your Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="student-name-input"
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="Type your full name"
                      autoComplete="name"
                      className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                    />
                  </div>
                  {error && (
                    <p className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                      {error}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-display font-semibold text-sm transition-colors cursor-pointer"
                >
                  <span>Start Assessment</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>

      {/* Quiet Footer with Instructor-only access */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between text-xs text-slate-500">
          <span>Python Programming Assessment · Passing Score: 60%</span>
          <button
            type="button"
            onClick={onRequestTeacherAccess}
            className="text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
          >
            Instructor Login
          </button>
        </div>
      </footer>
    </div>
  );
};

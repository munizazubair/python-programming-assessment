import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Lock,
  Send,
  X,
} from 'lucide-react';
import { CodingQuestion } from './components/CodingQuestion';
import { MCQQuestion } from './components/MCQQuestion';
import { OutputPredictionQuestion } from './components/OutputPredictionQuestion';
import { QuestionNavigation } from './components/QuestionNavigation';
import { QuizHeader } from './components/QuizHeader';
import { QuizProgress } from './components/QuizProgress';
import { ResultsDashboard } from './components/ResultsDashboard';
import { TeacherDashboard } from './components/TeacherDashboard';
import { WelcomeScreen } from './components/WelcomeScreen';
import { QUIZ_QUESTIONS } from './data/questions';
import {
  clearAllSubmissions,
  evaluateAndBuildSubmission,
  loadSubmissions,
} from './services/evaluationService';
import {
  CodingQuestionData,
  MCQQuestionData,
  PythonExecutionResult,
  QuizSubmissionRecord,
} from './types/quiz';

type AppView = 'welcome' | 'quiz' | 'results' | 'teacher';

const TEACHER_PASSCODE = 'teacher2026';
const TEACHER_SESSION_KEY = 'py_assessment_teacher_unlocked';

function buildInitialCodingAnswers(): Record<number, string> {
  const map: Record<number, string> = {};
  for (const q of QUIZ_QUESTIONS) {
    if (q.type === 'coding') {
      map[q.id] = q.starterCode;
    }
  }
  return map;
}

function buildInitialCodingStdins(): Record<number, string> {
  const map: Record<number, string> = {};
  for (const q of QUIZ_QUESTIONS) {
    if (q.type === 'coding') {
      map[q.id] = q.sampleInput;
    }
  }
  return map;
}

export default function App() {
  const [view, setView] = useState<AppView>('welcome');
  const [studentName, setStudentName] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);

  const [mcqAnswers, setMcqAnswers] = useState<
    Record<number, 'A' | 'B' | 'C' | 'D' | undefined>
  >({});
  const [codingAnswers, setCodingAnswers] = useState<Record<number, string>>(
    buildInitialCodingAnswers
  );
  const [codingStdins, setCodingStdins] = useState<Record<number, string>>(
    buildInitialCodingStdins
  );
  const [codingOutputs, setCodingOutputs] = useState<
    Record<number, PythonExecutionResult | undefined>
  >({});
  const [markedIds, setMarkedIds] = useState<Set<number>>(new Set());

  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [latestSubmission, setLatestSubmission] = useState<QuizSubmissionRecord | null>(null);
  const [allSubmissions, setAllSubmissions] = useState<QuizSubmissionRecord[]>(() =>
    loadSubmissions()
  );

  // Teacher Access Gate State
  const [isTeacherUnlocked, setIsTeacherUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(TEACHER_SESSION_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [showTeacherLoginModal, setShowTeacherLoginModal] = useState(false);
  const [teacherPasscodeInput, setTeacherPasscodeInput] = useState('');
  const [teacherPasscodeError, setTeacherPasscodeError] = useState('');

  useEffect(() => {
    const checkTeacherHash = () => {
      if (window.location.hash === '#teacher') {
        if (isTeacherUnlocked) {
          setView('teacher');
        } else {
          setShowTeacherLoginModal(true);
        }
      }
    };
    checkTeacherHash();
    window.addEventListener('hashchange', checkTeacherHash);
    return () => window.removeEventListener('hashchange', checkTeacherHash);
  }, [isTeacherUnlocked]);

  const hasSubmittedRef = useRef(false);
  const latestQuizStateRef = useRef({
    studentName,
    mcqAnswers,
    codingAnswers,
    codingOutputs,
  });

  latestQuizStateRef.current = {
    studentName,
    mcqAnswers,
    codingAnswers,
    codingOutputs,
  };

  const handleFinalizeQuiz = useCallback(async () => {
    if (hasSubmittedRef.current) return;
    hasSubmittedRef.current = true;
    setShowSubmitModal(false);
    setIsEvaluating(true);

    const snapshot = latestQuizStateRef.current;

    try {
      const record = await evaluateAndBuildSubmission({
        studentName: snapshot.studentName,
        mcqAnswers: snapshot.mcqAnswers,
        codingAnswers: snapshot.codingAnswers,
        codingOutputs: snapshot.codingOutputs,
      });
      setLatestSubmission(record);
      setAllSubmissions(loadSubmissions());
      setView('results');
    } finally {
      setIsEvaluating(false);
    }
  }, []);

  const handleStartQuiz = (name: string) => {
    hasSubmittedRef.current = false;
    setStudentName(name);
    setCurrentIndex(0);
    setMcqAnswers({});
    setCodingAnswers(buildInitialCodingAnswers());
    setCodingStdins(buildInitialCodingStdins());
    setCodingOutputs({});
    setMarkedIds(new Set());
    setLatestSubmission(null);
    setShowSubmitModal(false);
    setView('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRequestTeacherAccess = () => {
    if (isTeacherUnlocked) {
      setAllSubmissions(loadSubmissions());
      setView('teacher');
      return;
    }
    setTeacherPasscodeInput('');
    setTeacherPasscodeError('');
    setShowTeacherLoginModal(true);
  };

  const handleVerifyTeacherPasscode = (e: React.FormEvent) => {
    e.preventDefault();
    if (teacherPasscodeInput.trim() === TEACHER_PASSCODE) {
      try {
        sessionStorage.setItem(TEACHER_SESSION_KEY, 'true');
      } catch {
        // ignore
      }
      setIsTeacherUnlocked(true);
      setShowTeacherLoginModal(false);
      setTeacherPasscodeInput('');
      setTeacherPasscodeError('');
      setAllSubmissions(loadSubmissions());
      setView('teacher');
    } else {
      setTeacherPasscodeError('Incorrect passcode. Only the instructor can access this view.');
    }
  };

  const handleLockAndExitTeacher = () => {
    try {
      sessionStorage.removeItem(TEACHER_SESSION_KEY);
    } catch {
      // ignore
    }
    if (window.location.hash === '#teacher') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    setIsTeacherUnlocked(false);
    setView('welcome');
  };

  const answeredQuestionIds = useMemo(() => {
    const set = new Set<number>();
    for (const q of QUIZ_QUESTIONS) {
      if (q.type === 'coding') {
        const code = (codingAnswers[q.id] || '').trim();
        if (code && code !== q.starterCode.trim()) {
          set.add(q.id);
        }
      } else {
        if (mcqAnswers[q.id]) {
          set.add(q.id);
        }
      }
    }
    return set;
  }, [mcqAnswers, codingAnswers]);

  const currentQuestion = QUIZ_QUESTIONS[currentIndex];
  const isCurrentMarked = markedIds.has(currentQuestion.id);

  const toggleMarkForReview = (questionId: number) => {
    setMarkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
  };

  const handleSelectQuestion = (index: number) => {
    setCurrentIndex(index);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearRecords = () => {
    clearAllSubmissions();
    setAllSubmissions([]);
  };

  if (view === 'teacher' && isTeacherUnlocked) {
    return (
      <TeacherDashboard
        submissions={allSubmissions}
        onClearSubmissions={handleClearRecords}
        onExitTeacherMode={() => setView('welcome')}
        onLockAndExit={handleLockAndExitTeacher}
      />
    );
  }

  if (view === 'results' && latestSubmission) {
    return (
      <ResultsDashboard
        submission={latestSubmission}
        onReturnHome={() => setView('welcome')}
      />
    );
  }

  if (view === 'welcome' || view === 'teacher') {
    return (
      <>
        <WelcomeScreen
          initialName={studentName}
          onStartQuiz={handleStartQuiz}
          onRequestTeacherAccess={handleRequestTeacherAccess}
        />

        {/* Passcode-Protected Instructor Modal */}
        {showTeacherLoginModal && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="teacher-login-title"
          >
            <div className="bg-white border border-slate-200 rounded-xl max-w-sm w-full p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div>
                    <h2
                      id="teacher-login-title"
                      className="font-display text-base font-bold text-slate-900"
                    >
                      Instructor Access
                    </h2>
                    <p className="text-xs text-slate-500">
                      Enter the teacher passcode to continue.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowTeacherLoginModal(false)}
                  className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleVerifyTeacherPasscode} className="space-y-3">
                <div>
                  <label
                    htmlFor="teacher-passcode-input"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Teacher Passcode
                  </label>
                  <input
                    id="teacher-passcode-input"
                    type="password"
                    autoFocus
                    value={teacherPasscodeInput}
                    onChange={(e) => {
                      setTeacherPasscodeInput(e.target.value);
                      if (teacherPasscodeError) setTeacherPasscodeError('');
                    }}
                    placeholder="Enter passcode"
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                  {teacherPasscodeError && (
                    <p className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                      {teacherPasscodeError}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowTeacherLoginModal(false)}
                    className="px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Unlock Teacher View
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </>
    );
  }

  const unansweredCount = QUIZ_QUESTIONS.length - answeredQuestionIds.size;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <QuizHeader
        studentName={studentName}
        onRequestSubmit={() => setShowSubmitModal(true)}
        isSubmitting={isEvaluating}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        <QuizProgress
          currentIndex={currentIndex}
          totalQuestions={QUIZ_QUESTIONS.length}
          sectionTitle={currentQuestion.sectionTitle}
          marks={currentQuestion.marks}
          answeredCount={answeredQuestionIds.size}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Main Question Area */}
          <div
            className={`${
              currentQuestion.type === 'coding' ? 'lg:col-span-9' : 'lg:col-span-8 xl:col-span-9'
            } space-y-5`}
          >
            {currentQuestion.type === 'mcq' && (
              <MCQQuestion
                question={currentQuestion as MCQQuestionData}
                selectedOption={mcqAnswers[currentQuestion.id]}
                onSelectOption={(opt) =>
                  setMcqAnswers((prev) => ({ ...prev, [currentQuestion.id]: opt }))
                }
              />
            )}

            {currentQuestion.type === 'output' && (
              <OutputPredictionQuestion
                question={currentQuestion as MCQQuestionData}
                selectedOption={mcqAnswers[currentQuestion.id]}
                onSelectOption={(opt) =>
                  setMcqAnswers((prev) => ({ ...prev, [currentQuestion.id]: opt }))
                }
              />
            )}

            {currentQuestion.type === 'coding' && (
              <CodingQuestion
                key={currentQuestion.id}
                question={currentQuestion as CodingQuestionData}
                code={codingAnswers[currentQuestion.id] ?? currentQuestion.starterCode}
                stdinValue={codingStdins[currentQuestion.id] ?? currentQuestion.sampleInput}
                executionResult={codingOutputs[currentQuestion.id]}
                onCodeChange={(nextCode) =>
                  setCodingAnswers((prev) => ({ ...prev, [currentQuestion.id]: nextCode }))
                }
                onStdinChange={(nextStdin) =>
                  setCodingStdins((prev) => ({ ...prev, [currentQuestion.id]: nextStdin }))
                }
                onExecutionComplete={(result) =>
                  setCodingOutputs((prev) => ({ ...prev, [currentQuestion.id]: result }))
                }
              />
            )}

            {/* Navigation Footer */}
            <div className="bg-white border border-slate-200 rounded-xl px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectQuestion(Math.max(0, currentIndex - 1))}
                  disabled={currentIndex === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-sm font-medium text-slate-700 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleMarkForReview(currentQuestion.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${
                    isCurrentMarked
                      ? 'bg-amber-50 border-amber-300 text-amber-800'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Bookmark className="w-4 h-4" />
                  <span className="hidden sm:inline">
                    {isCurrentMarked ? 'Marked for Review' : 'Mark for Review'}
                  </span>
                  <span className="sm:hidden">{isCurrentMarked ? 'Marked' : 'Review'}</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {currentIndex < QUIZ_QUESTIONS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      handleSelectQuestion(Math.min(QUIZ_QUESTIONS.length - 1, currentIndex + 1))
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowSubmitModal(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Submit Quiz</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Question Navigator Sidebar */}
          <div
            className={`${
              currentQuestion.type === 'coding' ? 'lg:col-span-3' : 'lg:col-span-4 xl:col-span-3'
            }`}
          >
            <QuestionNavigation
              currentIndex={currentIndex}
              answeredQuestionIds={answeredQuestionIds}
              markedQuestionIds={markedIds}
              onSelectQuestion={handleSelectQuestion}
              onRequestSubmit={() => setShowSubmitModal(true)}
              isSubmitting={isEvaluating}
            />
          </div>
        </div>
      </main>

      {/* Final Submission Confirmation Modal */}
      {showSubmitModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-dialog-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <Send className="w-5 h-5" />
              </div>
              <div>
                <h2
                  id="submit-dialog-title"
                  className="font-display text-lg font-bold text-slate-900"
                >
                  Ready to Submit?
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Your answers and Python programs will be checked automatically.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-500">Done</p>
                <p className="mt-0.5 font-mono tabular-nums font-bold text-base text-emerald-700">
                  {answeredQuestionIds.size}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-500">Not Done</p>
                <p className="mt-0.5 font-mono tabular-nums font-bold text-base text-slate-900">
                  {unansweredCount}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-500">Review</p>
                <p className="mt-0.5 font-mono tabular-nums font-bold text-base text-amber-700">
                  {markedIds.size}
                </p>
              </div>
            </div>

            {unansweredCount > 0 && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  You still have {unansweredCount} unanswered{' '}
                  {unansweredCount === 1 ? 'question' : 'questions'}.
                </span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 cursor-pointer"
              >
                Go Back
              </button>
              <button
                type="button"
                onClick={handleFinalizeQuiz}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
              >
                Submit Quiz
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Evaluating Overlay */}
      {isEvaluating && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-sm w-full p-6 text-center space-y-3">
            <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Checking Your Answers
            </h2>
            <p className="text-sm text-slate-600">
              Running your Python programs and calculating your score...
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

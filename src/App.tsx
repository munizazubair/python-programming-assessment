import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  AlertTriangle,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Lock,
  LogIn,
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
import { auth, googleProvider } from './firebase';
import {
  deleteAllSubmissionsFromFirestore,
  deleteSingleSubmission,
  evaluateAndBuildSubmission,
  subscribeToSubmissions,
} from './services/evaluationService';
import {
  CodingQuestionData,
  MCQQuestionData,
  PythonExecutionResult,
  QuizSubmissionRecord,
} from './types/quiz';

type AppView = 'welcome' | 'quiz' | 'results' | 'teacher';

const INSTRUCTOR_EMAIL = 'munizazubairkhan@gmail.com';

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
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [latestSubmission, setLatestSubmission] = useState<QuizSubmissionRecord | null>(null);

  // Firebase Auth & Real-time Submissions State (Instructor Only)
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [allSubmissions, setAllSubmissions] = useState<QuizSubmissionRecord[]>([]);
  const [isLoadingSubmissions, setIsLoadingSubmissions] = useState(false);
  const [submissionsError, setSubmissionsError] = useState<string | null>(null);

  const [showTeacherLoginModal, setShowTeacherLoginModal] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [teacherAuthError, setTeacherAuthError] = useState<string | null>(null);

  const isAuthorizedInstructor = Boolean(
    currentUser &&
      currentUser.emailVerified &&
      currentUser.email?.toLowerCase() === INSTRUCTOR_EMAIL
  );

  // Track Firebase Auth State
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Subscribe to Firestore submissions ONLY when auth is ready and user is authorized instructor
  useEffect(() => {
    if (!authReady || !isAuthorizedInstructor || view !== 'teacher') {
      return;
    }
    setIsLoadingSubmissions(true);
    setSubmissionsError(null);
    const unsubscribe = subscribeToSubmissions(
      (records) => {
        setAllSubmissions(records);
        setIsLoadingSubmissions(false);
      },
      (err) => {
        setSubmissionsError(err.message);
        setIsLoadingSubmissions(false);
      }
    );
    return () => unsubscribe();
  }, [authReady, isAuthorizedInstructor, view]);

  // Support #teacher URL shortcut
  useEffect(() => {
    const checkTeacherHash = () => {
      if (window.location.hash === '#teacher') {
        if (isAuthorizedInstructor) {
          setView('teacher');
        } else if (authReady) {
          setShowTeacherLoginModal(true);
        }
      }
    };
    checkTeacherHash();
    window.addEventListener('hashchange', checkTeacherHash);
    return () => window.removeEventListener('hashchange', checkTeacherHash);
  }, [authReady, isAuthorizedInstructor]);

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
    setSubmitError(null);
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
      setView('results');
    } catch (err) {
      hasSubmittedRef.current = false;
      setSubmitError(
        err instanceof Error
          ? 'Could not save your assessment to the server. Please check your internet connection and click Submit Quiz again.'
          : 'Submission failed. Please try again.'
      );
      setShowSubmitModal(true);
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
    setSubmitError(null);
    setShowSubmitModal(false);
    setView('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRequestTeacherAccess = () => {
    if (isAuthorizedInstructor) {
      setView('teacher');
      return;
    }
    setTeacherAuthError(null);
    setShowTeacherLoginModal(true);
  };

  const handleInstructorGoogleSignIn = async () => {
    setIsSigningIn(true);
    setTeacherAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const email = cred.user.email?.toLowerCase();
      if (!cred.user.emailVerified || email !== INSTRUCTOR_EMAIL) {
        await signOut(auth);
        setTeacherAuthError(
          `Signed in as ${cred.user.email || 'unknown account'}. Only the authorized instructor account can open Teacher View.`
        );
        return;
      }
      setShowTeacherLoginModal(false);
      setView('teacher');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/unauthorized-domain') {
        const host = window.location.hostname;
        setTeacherAuthError(
          `To sign in on "${host}", add "${host}" under Authentication → Settings → Authorized domains in Firebase project gen-lang-client-0795046417 (or open Instructor Login from your AI Studio app URL—all Vercel student submissions appear there too).`
        );
      } else if (code === 'auth/popup-closed-by-user') {
        setTeacherAuthError('Sign-in window was closed. Please try again.');
      } else {
        setTeacherAuthError(
          err instanceof Error ? err.message : 'Google sign-in failed. Please try again.'
        );
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOutAndExitTeacher = async () => {
    try {
      await signOut(auth);
    } catch {
      // ignore
    }
    if (window.location.hash === '#teacher') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    setAllSubmissions([]);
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

  const handleClearRecords = async () => {
    await deleteAllSubmissionsFromFirestore(allSubmissions);
  };

  const handleDeleteSubmission = async (id: string) => {
    await deleteSingleSubmission(id);
  };

  if (view === 'teacher' && isAuthorizedInstructor && currentUser) {
    return (
      <TeacherDashboard
        instructorEmail={currentUser.email || INSTRUCTOR_EMAIL}
        submissions={allSubmissions}
        isLoadingSubmissions={isLoadingSubmissions}
        loadError={submissionsError}
        onClearSubmissions={handleClearRecords}
        onDeleteSubmission={handleDeleteSubmission}
        onExitTeacherMode={() => setView('welcome')}
        onSignOutAndExit={handleSignOutAndExitTeacher}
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

        {/* Instructor Google Sign-In Modal */}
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
                      Instructor Login
                    </h2>
                    <p className="text-xs text-slate-500">
                      Sign in with your instructor Google account to view student submissions.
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

              {teacherAuthError && (
                <div
                  className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
                  role="alert"
                >
                  {teacherAuthError}
                </div>
              )}

              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={handleInstructorGoogleSignIn}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                >
                  {isSigningIn ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="w-4 h-4" />
                      <span>Sign in with Google</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setShowTeacherLoginModal(false)}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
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
        onRequestSubmit={() => {
          setSubmitError(null);
          setShowSubmitModal(true);
        }}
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
                    onClick={() => {
                      setSubmitError(null);
                      setShowSubmitModal(true);
                    }}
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
              onRequestSubmit={() => {
                setSubmitError(null);
                setShowSubmitModal(true);
              }}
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

            {submitError && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{submitError}</span>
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
              Submitting Your Assessment
            </h2>
            <p className="text-sm text-slate-600">
              Checking your answers and saving your submission...
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

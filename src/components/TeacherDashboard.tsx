import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Loader2,
  LogOut,
  MinusCircle,
  Search,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { QUIZ_QUESTIONS } from '../data/questions';
import { CodingQuestionData, MCQQuestionData, QuizSubmissionRecord } from '../types/quiz';
import { SyntaxCodeBlock } from './SyntaxCodeBlock';

interface TeacherDashboardProps {
  instructorEmail: string;
  submissions: QuizSubmissionRecord[];
  isLoadingSubmissions: boolean;
  loadError: string | null;
  onClearSubmissions: () => Promise<void>;
  onDeleteSubmission: (id: string) => Promise<void>;
  onExitTeacherMode: () => void;
  onSignOutAndExit: () => Promise<void>;
}

type QuestionOutcome = 'correct' | 'partial' | 'wrong' | 'unattempted';
type QuestionFilter = 'all' | 'correct' | 'wrong' | 'unattempted';

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({
  instructorEmail,
  submissions,
  isLoadingSubmissions,
  loadError,
  onClearSubmissions,
  onDeleteSubmission,
  onExitTeacherMode,
  onSignOutAndExit,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [questionFilter, setQuestionFilter] = useState<QuestionFilter>('all');
  const [confirmClear, setConfirmClear] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const filteredSubmissions = useMemo(() => {
    return submissions.filter((s) =>
      s.studentName.toLowerCase().includes(searchQuery.trim().toLowerCase())
    );
  }, [submissions, searchQuery]);

  const selectedSubmission = useMemo(() => {
    return (
      filteredSubmissions.find((s) => s.id === selectedId) ||
      filteredSubmissions[0] ||
      null
    );
  }, [filteredSubmissions, selectedId]);

  const passRate = useMemo(() => {
    if (submissions.length === 0) return 0;
    const passed = submissions.filter((s) => s.percentage >= 60).length;
    return Math.round((passed / submissions.length) * 100);
  }, [submissions]);

  const sequentialItems = useMemo(() => {
    if (!selectedSubmission) return [];
    return QUIZ_QUESTIONS.map((q) => {
      if (q.type !== 'coding') {
        const mcq = q as MCQQuestionData;
        const ans = selectedSubmission.mcqAnswers[mcq.id];
        let outcome: QuestionOutcome = 'unattempted';
        let earned = 0;
        if (!ans) {
          outcome = 'unattempted';
        } else if (ans === mcq.correctOption) {
          outcome = 'correct';
          earned = mcq.marks;
        } else {
          outcome = 'wrong';
        }
        return { question: mcq, outcome, earned, studentAnswer: ans };
      } else {
        const cq = q as CodingQuestionData;
        const evalRes = selectedSubmission.codingEvaluations[cq.id];
        const submittedCode = (
          evalRes?.submittedCode ??
          selectedSubmission.codingAnswers[cq.id] ??
          ''
        ).trim();
        const isUnattempted = !submittedCode || submittedCode === cq.starterCode.trim();
        const earned = evalRes?.marksAwarded ?? 0;

        let outcome: QuestionOutcome = 'wrong';
        if (isUnattempted) {
          outcome = 'unattempted';
        } else if (earned === cq.marks) {
          outcome = 'correct';
        } else if (earned > 0) {
          outcome = 'partial';
        } else {
          outcome = 'wrong';
        }
        return { question: cq, outcome, earned, evalRes };
      }
    });
  }, [selectedSubmission]);

  const outcomeCounts = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    let unattempted = 0;
    for (const item of sequentialItems) {
      if (item.outcome === 'correct') correct++;
      else if (item.outcome === 'unattempted') unattempted++;
      else wrong++;
    }
    return { correct, wrong, unattempted };
  }, [sequentialItems]);

  const visibleItems = useMemo(() => {
    return sequentialItems.filter((item) => {
      if (questionFilter === 'all') return true;
      if (questionFilter === 'correct') return item.outcome === 'correct';
      if (questionFilter === 'unattempted') return item.outcome === 'unattempted';
      return item.outcome === 'wrong' || item.outcome === 'partial';
    });
  }, [sequentialItems, questionFilter]);

  const handleConfirmClear = async () => {
    setIsDeleting(true);
    try {
      await onClearSubmissions();
      setConfirmClear(false);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-14">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onExitTeacherMode}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-medium text-slate-700 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Assessment</span>
            </button>
            <div className="min-w-0">
              <h1 className="font-display font-bold text-slate-900 text-sm sm:text-base truncate">
                Teacher View
              </h1>
              <p className="text-xs text-slate-500 truncate">
                Signed in as {instructorEmail}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {submissions.length > 0 && (
              <div>
                {confirmClear ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={handleConfirmClear}
                      className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
                    >
                      {isDeleting ? 'Clearing...' : 'Confirm Clear'}
                    </button>
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => setConfirmClear(false)}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:text-red-700 hover:border-red-200 hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Clear Records</span>
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={onSignOutAndExit}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        {/* Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Total Submissions</p>
            <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
              {submissions.length}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Pass Rate (≥ 60%)</p>
            <p className="mt-1 font-display text-2xl font-bold text-indigo-700 tabular-nums">
              {passRate}%
            </p>
          </div>
        </div>

        {loadError && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-2.5 text-sm text-red-800">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Unable to load submissions</p>
              <p className="text-xs mt-1">{loadError}</p>
            </div>
          </div>
        )}

        {isLoadingSubmissions ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
            <Loader2 className="w-7 h-7 text-indigo-600 animate-spin mx-auto" />
            <p className="text-sm text-slate-600">Loading student submissions from database...</p>
          </div>
        ) : submissions.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
              <Users className="w-6 h-6" />
            </div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              No Student Submissions Yet
            </h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Whenever a student completes and submits the assessment from any device or browser,
              their submission will appear here automatically in real time.
            </p>
            <button
              type="button"
              onClick={onExitTeacherMode}
              className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
            >
              <span>Return to Assessment Home</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Student List */}
            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="p-4 border-b border-slate-200">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search student name..."
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>
              </div>

              <div className="divide-y divide-slate-100 max-h-[720px] overflow-y-auto">
                {filteredSubmissions.length === 0 ? (
                  <p className="p-6 text-sm text-slate-500 text-center">
                    No matching students found.
                  </p>
                ) : (
                  filteredSubmissions.map((sub) => {
                    const isSelected = selectedSubmission?.id === sub.id;
                    const passed = sub.percentage >= 60;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => setSelectedId(sub.id)}
                        className={`w-full text-left p-4 transition-colors cursor-pointer ${
                          isSelected ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-semibold text-sm text-slate-900 truncate">
                            {sub.studentName}
                          </span>
                          <span className="font-mono tabular-nums text-sm font-bold text-indigo-700 shrink-0">
                            {sub.totalScore}/{sub.maxScore} ({sub.percentage}%)
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                          <span>
                            Submitted{' '}
                            {new Date(sub.submittedAt).toLocaleString([], {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          <span
                            className={`font-medium ${
                              passed ? 'text-emerald-700' : 'text-red-700'
                            }`}
                          >
                            {passed ? 'Passed' : 'Below 60%'}
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right: Detailed Sequential Question-by-Question Review (Q1 -> Q20) */}
            {selectedSubmission && (
              <div className="lg:col-span-8 space-y-5">
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500">
                        Student Submission ·{' '}
                        {selectedSubmission.percentage >= 60 ? 'Passed (≥ 60%)' : 'Below 60%'}
                      </p>
                      <h2 className="font-display text-xl font-bold text-slate-900 mt-0.5">
                        {selectedSubmission.studentName}
                      </h2>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="font-display text-2xl font-bold text-indigo-700 tabular-nums">
                          {selectedSubmission.totalScore} / {selectedSubmission.maxScore}
                        </p>
                        <p className="text-xs text-slate-500 font-mono tabular-nums">
                          {selectedSubmission.percentage}%
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteSubmission(selectedSubmission.id)}
                        title="Delete this submission"
                        className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-red-700 hover:border-red-200 hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Section Breakdown */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-slate-100">
                    {selectedSubmission.sectionScores.map((sec) => (
                      <div
                        key={sec.section}
                        className="p-3 rounded-lg bg-slate-50 border border-slate-200"
                      >
                        <p className="text-xs text-slate-500">Section {sec.section}</p>
                        <p className="mt-0.5 font-mono tabular-nums font-bold text-sm text-slate-900">
                          {sec.earned} / {sec.max}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Quick Outcome Counts */}
                  <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-slate-100 text-xs">
                    <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200 flex items-center justify-between">
                      <span className="text-emerald-800 font-medium">Correct</span>
                      <span className="font-mono tabular-nums font-bold text-emerald-900 text-sm">
                        {outcomeCounts.correct}
                      </span>
                    </div>
                    <div className="p-3 rounded-lg bg-red-50/70 border border-red-200 flex items-center justify-between">
                      <span className="text-red-800 font-medium">Wrong / Partial</span>
                      <span className="font-mono tabular-nums font-bold text-red-900 text-sm">
                        {outcomeCounts.wrong}
                      </span>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-between">
                      <span className="text-slate-700 font-medium">Not Attempted</span>
                      <span className="font-mono tabular-nums font-bold text-slate-900 text-sm">
                        {outcomeCounts.unattempted}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Sequence Controls & Filter */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm font-display font-semibold text-slate-900">
                    <ClipboardList className="w-4 h-4 text-indigo-600" />
                    <span>All Questions in Sequence (Q1 – Q20)</span>
                  </div>

                  <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
                    {(
                      [
                        { id: 'all', label: `All (${QUIZ_QUESTIONS.length})` },
                        { id: 'correct', label: `Correct (${outcomeCounts.correct})` },
                        { id: 'wrong', label: `Wrong (${outcomeCounts.wrong})` },
                        { id: 'unattempted', label: `Not Attempted (${outcomeCounts.unattempted})` },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setQuestionFilter(tab.id)}
                        className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          questionFilter === tab.id
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Sequential Question Cards Q1 -> Q20 */}
                <div className="space-y-4">
                  {visibleItems.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                      No questions match this filter.
                    </div>
                  ) : (
                    visibleItems.map((item) => {
                      const q = item.question;

                      const statusBadge =
                        item.outcome === 'correct' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>
                              Correct (+{item.earned}/{q.marks})
                            </span>
                          </span>
                        ) : item.outcome === 'partial' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                            <AlertCircle className="w-4 h-4" />
                            <span>
                              Partial ({item.earned}/{q.marks})
                            </span>
                          </span>
                        ) : item.outcome === 'unattempted' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                            <MinusCircle className="w-4 h-4" />
                            <span>Not Attempted (0/{q.marks})</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                            <XCircle className="w-4 h-4" />
                            <span>Wrong (0/{q.marks})</span>
                          </span>
                        );

                      if (q.type !== 'coding') {
                        const mcq = q as MCQQuestionData;
                        const studentAns = item.studentAnswer;

                        return (
                          <div
                            key={mcq.id}
                            className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-medium text-slate-500">
                                Question {mcq.id} · {mcq.sectionTitle}
                              </span>
                              {statusBadge}
                            </div>

                            <p className="text-sm font-medium text-slate-900 whitespace-pre-line">
                              {mcq.prompt}
                            </p>

                            {mcq.codeSnippet && <SyntaxCodeBlock code={mcq.codeSnippet} />}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs pt-1">
                              <div
                                className={`p-3 rounded-lg border ${
                                  item.outcome === 'correct'
                                    ? 'bg-emerald-50/60 border-emerald-200'
                                    : item.outcome === 'unattempted'
                                      ? 'bg-slate-50 border-slate-200'
                                      : 'bg-red-50/60 border-red-200'
                                }`}
                              >
                                <span className="text-slate-500 block mb-1">
                                  Student Answer
                                </span>
                                <span className="font-mono font-semibold text-slate-900 whitespace-pre-wrap">
                                  {studentAns
                                    ? `${studentAns}. ${mcq.options.find((o) => o.key === studentAns)?.text}`
                                    : 'Not Attempted'}
                                </span>
                              </div>

                              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                                <span className="text-slate-500 block mb-1">
                                  Correct Option
                                </span>
                                <span className="font-mono font-semibold text-slate-900 whitespace-pre-wrap">
                                  {`${mcq.correctOption}. ${mcq.options.find((o) => o.key === mcq.correctOption)?.text}`}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      }

                      const cq = q as CodingQuestionData;
                      const evalRes = item.evalRes;

                      return (
                        <div
                          key={cq.id}
                          className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="text-xs font-medium text-slate-500">
                                Question {cq.id} · {cq.sectionTitle}
                              </span>
                              <h3 className="font-display font-bold text-base text-slate-900 mt-0.5">
                                {cq.title}
                              </h3>
                            </div>
                            {statusBadge}
                          </div>

                          <SyntaxCodeBlock
                            code={evalRes?.submittedCode || cq.starterCode}
                          />

                          <div>
                            <p className="text-xs font-medium text-slate-600 mb-1.5">
                              Program Output
                            </p>
                            <div className="rounded-lg bg-slate-900 p-3 font-mono text-xs text-slate-100 max-h-36 overflow-y-auto">
                              {evalRes?.lastError ? (
                                <pre className="whitespace-pre-wrap text-red-400">
                                  {evalRes.lastError}
                                </pre>
                              ) : evalRes?.lastDisplayOutput ? (
                                <pre className="whitespace-pre-wrap">
                                  {evalRes.lastDisplayOutput}
                                </pre>
                              ) : (
                                <span className="text-slate-500 italic">No output</span>
                              )}
                            </div>
                          </div>

                          <div className="space-y-2">
                            <p className="text-xs font-medium text-slate-700">
                              Test Case Results ({evalRes?.passedTests ?? 0}/
                              {evalRes?.totalTests ?? 0} Passed)
                            </p>
                            <div className="space-y-2">
                              {evalRes?.testResults.map((tc) => (
                                <div
                                  key={tc.id}
                                  className={`p-3 rounded-lg border text-xs space-y-1.5 ${
                                    tc.passed
                                      ? 'bg-emerald-50/70 border-emerald-200'
                                      : 'bg-red-50/70 border-red-200'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-slate-900">
                                      {tc.label}
                                    </span>
                                    <span
                                      className={`inline-flex items-center gap-1 font-semibold ${
                                        tc.passed ? 'text-emerald-700' : 'text-red-700'
                                      }`}
                                    >
                                      {tc.passed ? (
                                        <>
                                          <CheckCircle2 className="w-3.5 h-3.5" />
                                          <span>Passed</span>
                                        </>
                                      ) : (
                                        <>
                                          <XCircle className="w-3.5 h-3.5" />
                                          <span>Failed</span>
                                        </>
                                      )}
                                    </span>
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px] pt-1">
                                    <div className="bg-white/80 rounded p-2 border border-slate-200/70">
                                      <span className="text-slate-500 block">Input</span>
                                      <pre className="whitespace-pre-wrap text-slate-800">
                                        {tc.stdin || '(none)'}
                                      </pre>
                                    </div>
                                    <div className="bg-white/80 rounded p-2 border border-slate-200/70">
                                      <span className="text-slate-500 block">Actual Output</span>
                                      <pre className="whitespace-pre-wrap text-slate-800">
                                        {tc.error ? tc.error : tc.actualOutput || '(empty)'}
                                      </pre>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

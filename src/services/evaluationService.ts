import { QUIZ_QUESTIONS, SECTION_META, TOTAL_MARKS } from '../data/questions';
import {
  CodingEvaluationResult,
  CodingQuestionData,
  MCQQuestionData,
  PythonExecutionResult,
  QuizSubmissionRecord,
  SectionId,
  SectionScore,
  TestCaseEvaluation,
} from '../types/quiz';
import { pyodideService } from './pyodideService';

const STORAGE_KEY = 'py_week4_assessment_submissions_v1';

export function normalizeTextForComparison(value: string): string {
  return value
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n')
    .toLowerCase();
}

export function doesSampleOutputMatch(
  question: CodingQuestionData,
  execution: PythonExecutionResult
): boolean {
  if (execution.error) return false;
  if (question.id === 18) {
    return question.hiddenTests[1].matcher(execution.programStdout);
  }
  if (question.id === 19) {
    return question.hiddenTests[0].matcher(execution.programStdout);
  }
  if (question.id === 20) {
    return question.hiddenTests.every((test) => test.matcher(execution.programStdout));
  }
  return (
    normalizeTextForComparison(execution.programStdout) ===
    normalizeTextForComparison(question.sampleExpectedProgramOutput)
  );
}

export async function evaluateCodingQuestion(
  question: CodingQuestionData,
  submittedCode: string,
  lastOutput?: PythonExecutionResult
): Promise<CodingEvaluationResult> {
  const testResults: TestCaseEvaluation[] = [];

  if (!submittedCode.trim() || submittedCode.trim() === question.starterCode.trim()) {
    for (const tc of question.hiddenTests) {
      testResults.push({
        id: tc.id,
        label: tc.label,
        stdin: tc.stdin,
        actualOutput: '',
        error: 'No solution code submitted.',
        passed: false,
      });
    }
    return {
      questionId: question.id,
      submittedCode,
      lastDisplayOutput: lastOutput?.displayStdout || '',
      lastError: lastOutput?.error || 'No solution code submitted.',
      marksAwarded: 0,
      maxMarks: question.marks,
      passedTests: 0,
      totalTests: question.hiddenTests.length,
      testResults,
    };
  }

  let lastProgramStdout = lastOutput?.programStdout || '';
  let lastDisplayOutput = lastOutput?.displayStdout || '';
  let lastError = lastOutput?.error || null;

  if (question.id === 20) {
    const execRes = await pyodideService.runPython(submittedCode, '');
    lastProgramStdout = execRes.programStdout;
    lastDisplayOutput = lastOutput?.displayStdout || execRes.displayStdout;
    lastError = execRes.error || lastOutput?.error || null;

    for (const tc of question.hiddenTests) {
      const passed = !execRes.error && tc.matcher(execRes.programStdout);
      testResults.push({
        id: tc.id,
        label: tc.label,
        stdin: tc.stdin,
        actualOutput: execRes.programStdout.trim(),
        error: execRes.error,
        passed,
      });
    }
  } else {
    for (const tc of question.hiddenTests) {
      const execRes = await pyodideService.runPython(submittedCode, tc.stdin);
      if (!lastDisplayOutput && execRes.displayStdout) {
        lastDisplayOutput = execRes.displayStdout;
      }
      if (!lastError && execRes.error) {
        lastError = execRes.error;
      }
      const passed = !execRes.error && tc.matcher(execRes.programStdout);
      testResults.push({
        id: tc.id,
        label: tc.label,
        stdin: tc.stdin,
        actualOutput: execRes.programStdout.trim(),
        error: execRes.error,
        passed,
      });
      lastProgramStdout = execRes.programStdout;
    }
  }

  const passedTests = testResults.filter((t) => t.passed).length;
  const marksAwarded = question.calculateMarks(
    passedTests,
    question.hiddenTests.length,
    lastProgramStdout
  );

  return {
    questionId: question.id,
    submittedCode,
    lastDisplayOutput,
    lastError,
    marksAwarded,
    maxMarks: question.marks,
    passedTests,
    totalTests: question.hiddenTests.length,
    testResults,
  };
}

export async function evaluateAndBuildSubmission(params: {
  studentName: string;
  mcqAnswers: Record<number, 'A' | 'B' | 'C' | 'D' | undefined>;
  codingAnswers: Record<number, string>;
  codingOutputs: Record<number, PythonExecutionResult | undefined>;
}): Promise<QuizSubmissionRecord> {
  const { studentName, mcqAnswers, codingAnswers, codingOutputs } = params;

  const sectionEarned: Record<SectionId, number> = { A: 0, B: 0, C: 0, D: 0 };
  let correctMcqs = 0;
  let incorrectMcqs = 0;
  let unattemptedCount = 0;
  let codingMarks = 0;

  const codingEvaluations: Record<number, CodingEvaluationResult> = {};

  for (const q of QUIZ_QUESTIONS) {
    if (q.type === 'mcq' || q.type === 'output') {
      const mcq = q as MCQQuestionData;
      const ans = mcqAnswers[mcq.id];
      if (!ans) {
        unattemptedCount++;
      } else if (ans === mcq.correctOption) {
        correctMcqs++;
        sectionEarned[mcq.section] += mcq.marks;
      } else {
        incorrectMcqs++;
      }
    } else {
      const codingQ = q as CodingQuestionData;
      const code = codingAnswers[codingQ.id] ?? codingQ.starterCode;
      if (!code.trim() || code.trim() === codingQ.starterCode.trim()) {
        unattemptedCount++;
      }
      const evaluation = await evaluateCodingQuestion(
        codingQ,
        code,
        codingOutputs[codingQ.id]
      );
      codingEvaluations[codingQ.id] = evaluation;
      codingMarks += evaluation.marksAwarded;
      sectionEarned.D += evaluation.marksAwarded;
    }
  }

  const totalScore = sectionEarned.A + sectionEarned.B + sectionEarned.C + sectionEarned.D;
  const percentage = Math.round((totalScore / TOTAL_MARKS) * 100);

  const sectionScores: SectionScore[] = (['A', 'B', 'C', 'D'] as SectionId[]).map((sec) => ({
    section: sec,
    title: `${SECTION_META[sec].title} – ${SECTION_META[sec].subtitle}`,
    earned: sectionEarned[sec],
    max: SECTION_META[sec].maxMarks,
  }));

  const record: QuizSubmissionRecord = {
    id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    studentName: studentName.trim(),
    submittedAt: new Date().toISOString(),
    totalScore,
    maxScore: TOTAL_MARKS,
    percentage,
    correctMcqs,
    incorrectMcqs,
    unattemptedCount,
    codingMarks,
    sectionScores,
    mcqAnswers,
    codingAnswers,
    codingOutputs,
    codingEvaluations,
  };

  saveSubmission(record);
  return record;
}

export function loadSubmissions(): QuizSubmissionRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSubmission(record: QuizSubmissionRecord): void {
  try {
    const existing = loadSubmissions();
    const updated = [record, ...existing];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Failed to persist quiz submission:', err);
  }
}

export function clearAllSubmissions(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

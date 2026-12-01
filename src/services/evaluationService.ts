import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { QUIZ_QUESTIONS, SECTION_META, TOTAL_MARKS } from '../data/questions';
import { db, handleFirestoreError, OperationType } from '../firebase';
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

const SUBMISSIONS_COLLECTION = 'submissions';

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

function sanitizeSubmissionForFirestore(record: QuizSubmissionRecord) {
  const sanitizedMcqAnswers: Record<string, 'A' | 'B' | 'C' | 'D'> = {};
  for (const [k, v] of Object.entries(record.mcqAnswers)) {
    if (v === 'A' || v === 'B' || v === 'C' || v === 'D') {
      sanitizedMcqAnswers[String(k)] = v;
    }
  }

  const sanitizedCodingAnswers: Record<string, string> = {};
  for (const [k, v] of Object.entries(record.codingAnswers)) {
    sanitizedCodingAnswers[String(k)] = String(v ?? '').slice(0, 12000);
  }

  const sanitizedCodingEvaluations: Record<string, CodingEvaluationResult> = {};
  for (const [k, evalItem] of Object.entries(record.codingEvaluations)) {
    if (!evalItem) continue;
    sanitizedCodingEvaluations[String(k)] = {
      questionId: Math.trunc(evalItem.questionId),
      submittedCode: String(evalItem.submittedCode ?? '').slice(0, 12000),
      lastDisplayOutput: String(evalItem.lastDisplayOutput ?? '').slice(0, 8000),
      lastError: evalItem.lastError ? String(evalItem.lastError).slice(0, 4000) : null,
      marksAwarded: Math.trunc(evalItem.marksAwarded),
      maxMarks: Math.trunc(evalItem.maxMarks),
      passedTests: Math.trunc(evalItem.passedTests),
      totalTests: Math.trunc(evalItem.totalTests),
      testResults: evalItem.testResults.map((tc) => ({
        id: String(tc.id),
        label: String(tc.label),
        stdin: String(tc.stdin ?? ''),
        actualOutput: String(tc.actualOutput ?? '').slice(0, 4000),
        error: tc.error ? String(tc.error).slice(0, 2000) : null,
        passed: Boolean(tc.passed),
      })),
    };
  }

  const trimmedName = record.studentName.trim().slice(0, 100);
  const safeName = trimmedName.length >= 2 ? trimmedName : 'Student';

  return {
    id: record.id,
    studentName: safeName,
    submittedAt: record.submittedAt.slice(0, 40),
    createdAt: serverTimestamp(),
    totalScore: Math.min(35, Math.max(0, Number(record.totalScore))),
    maxScore: TOTAL_MARKS,
    percentage: Math.min(100, Math.max(0, Number(record.percentage))),
    correctMcqs: Math.trunc(record.correctMcqs),
    incorrectMcqs: Math.trunc(record.incorrectMcqs),
    unattemptedCount: Math.trunc(record.unattemptedCount),
    codingMarks: Math.trunc(record.codingMarks),
    sectionScores: record.sectionScores.map((s) => ({
      section: s.section,
      title: s.title,
      earned: Number(s.earned),
      max: Number(s.max),
    })),
    mcqAnswers: sanitizedMcqAnswers,
    codingAnswers: sanitizedCodingAnswers,
    codingEvaluations: sanitizedCodingEvaluations,
  };
}

export async function saveSubmissionToFirestore(record: QuizSubmissionRecord): Promise<void> {
  const path = `${SUBMISSIONS_COLLECTION}/${record.id}`;
  try {
    const payload = sanitizeSubmissionForFirestore(record);
    await setDoc(doc(db, SUBMISSIONS_COLLECTION, record.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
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

  await saveSubmissionToFirestore(record);
  return record;
}

function mapDocToSubmissionRecord(raw: Record<string, unknown>): QuizSubmissionRecord {
  const rawMcq = (raw.mcqAnswers as Record<string, 'A' | 'B' | 'C' | 'D'>) || {};
  const mcqAnswers: Record<number, 'A' | 'B' | 'C' | 'D' | undefined> = {};
  for (const [k, v] of Object.entries(rawMcq)) {
    mcqAnswers[Number(k)] = v;
  }

  const rawCoding = (raw.codingAnswers as Record<string, string>) || {};
  const codingAnswers: Record<number, string> = {};
  for (const [k, v] of Object.entries(rawCoding)) {
    codingAnswers[Number(k)] = v;
  }

  const rawEvals = (raw.codingEvaluations as Record<string, CodingEvaluationResult>) || {};
  const codingEvaluations: Record<number, CodingEvaluationResult> = {};
  for (const [k, v] of Object.entries(rawEvals)) {
    codingEvaluations[Number(k)] = v;
  }

  return {
    id: String(raw.id || ''),
    studentName: String(raw.studentName || 'Student'),
    submittedAt: String(raw.submittedAt || new Date().toISOString()),
    totalScore: Number(raw.totalScore ?? 0),
    maxScore: Number(raw.maxScore ?? TOTAL_MARKS),
    percentage: Number(raw.percentage ?? 0),
    correctMcqs: Number(raw.correctMcqs ?? 0),
    incorrectMcqs: Number(raw.incorrectMcqs ?? 0),
    unattemptedCount: Number(raw.unattemptedCount ?? 0),
    codingMarks: Number(raw.codingMarks ?? 0),
    sectionScores: (raw.sectionScores as SectionScore[]) || [],
    mcqAnswers,
    codingAnswers,
    codingOutputs: {},
    codingEvaluations,
  };
}

export function subscribeToSubmissions(
  onUpdate: (records: QuizSubmissionRecord[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(
    collection(db, SUBMISSIONS_COLLECTION),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const records = snapshot.docs.map((d) =>
        mapDocToSubmissionRecord(d.data() as Record<string, unknown>)
      );
      onUpdate(records);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, SUBMISSIONS_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function deleteAllSubmissionsFromFirestore(
  records: QuizSubmissionRecord[]
): Promise<void> {
  if (records.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const r of records) {
      batch.delete(doc(db, SUBMISSIONS_COLLECTION, r.id));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, SUBMISSIONS_COLLECTION);
  }
}

export async function deleteSingleSubmission(submissionId: string): Promise<void> {
  const path = `${SUBMISSIONS_COLLECTION}/${submissionId}`;
  try {
    await deleteDoc(doc(db, SUBMISSIONS_COLLECTION, submissionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

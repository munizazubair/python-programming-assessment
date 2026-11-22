export type SectionId = 'A' | 'B' | 'C' | 'D';

export type QuestionType = 'mcq' | 'output' | 'coding';

export interface OptionItem {
  key: 'A' | 'B' | 'C' | 'D';
  text: string;
}

export interface HiddenTestCase {
  id: string;
  label: string;
  stdin: string;
  matcher: (programStdout: string, lineCount?: number) => boolean;
}

export interface BaseQuestion {
  id: number;
  section: SectionId;
  sectionTitle: string;
  topic: string;
  type: QuestionType;
  marks: number;
  prompt: string;
  codeSnippet?: string;
}

export interface MCQQuestionData extends BaseQuestion {
  type: 'mcq' | 'output';
  options: OptionItem[];
  correctOption: 'A' | 'B' | 'C' | 'D';
}

export interface CodingQuestionData extends BaseQuestion {
  type: 'coding';
  title: string;
  requirements: string[];
  requiresInput: boolean;
  sampleInput: string;
  sampleExpectedProgramOutput: string;
  starterCode: string;
  hiddenTests: HiddenTestCase[];
  calculateMarks: (passedCount: number, totalCount: number, programStdout: string) => number;
}

export type QuizQuestion = MCQQuestionData | CodingQuestionData;

export interface PythonExecutionResult {
  displayStdout: string;
  programStdout: string;
  stderr: string;
  error: string | null;
  ranAt: string;
}

export interface TestCaseEvaluation {
  id: string;
  label: string;
  stdin: string;
  actualOutput: string;
  error: string | null;
  passed: boolean;
}

export interface CodingEvaluationResult {
  questionId: number;
  submittedCode: string;
  lastDisplayOutput: string;
  lastError: string | null;
  marksAwarded: number;
  maxMarks: number;
  passedTests: number;
  totalTests: number;
  testResults: TestCaseEvaluation[];
}

export interface SectionScore {
  section: SectionId;
  title: string;
  earned: number;
  max: number;
}

export interface QuizSubmissionRecord {
  id: string;
  studentName: string;
  submittedAt: string;
  totalScore: number;
  maxScore: number;
  percentage: number;
  correctMcqs: number;
  incorrectMcqs: number;
  unattemptedCount: number;
  codingMarks: number;
  sectionScores: SectionScore[];
  mcqAnswers: Record<number, 'A' | 'B' | 'C' | 'D' | undefined>;
  codingAnswers: Record<number, string>;
  codingOutputs: Record<number, PythonExecutionResult | undefined>;
  codingEvaluations: Record<number, CodingEvaluationResult>;
}

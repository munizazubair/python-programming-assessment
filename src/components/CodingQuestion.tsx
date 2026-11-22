import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, RefreshCw } from 'lucide-react';
import { doesSampleOutputMatch } from '../services/evaluationService';
import { PyodideStatus, pyodideService } from '../services/pyodideService';
import { CodingQuestionData, PythonExecutionResult } from '../types/quiz';
import { PythonCodeEditor } from './PythonCodeEditor';
import { PythonTerminal } from './PythonTerminal';

interface CodingQuestionProps {
  question: CodingQuestionData;
  code: string;
  stdinValue: string;
  executionResult?: PythonExecutionResult;
  onCodeChange: (code: string) => void;
  onStdinChange: (stdin: string) => void;
  onExecutionComplete: (result: PythonExecutionResult) => void;
}

export const CodingQuestion: React.FC<CodingQuestionProps> = ({
  question,
  code,
  stdinValue,
  executionResult,
  onCodeChange,
  onStdinChange,
  onExecutionComplete,
}) => {
  const [pyStatus, setPyStatus] = useState<PyodideStatus>(pyodideService.getStatus().status);
  const [pyError, setPyError] = useState<string | undefined>(pyodideService.getStatus().error);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    const unsubscribe = pyodideService.subscribe((status, err) => {
      setPyStatus(status);
      setPyError(err);
    });
    pyodideService.initialize().catch(() => {
      // Handled via subscriber
    });
    return unsubscribe;
  }, []);

  const handleRunCode = async () => {
    if (isRunning) return;
    setIsRunning(true);
    try {
      const result = await pyodideService.runPython(code, stdinValue);
      onExecutionComplete(result);
    } catch (err) {
      onExecutionComplete({
        displayStdout: '',
        programStdout: '',
        stderr: '',
        error: err instanceof Error ? err.message : 'Could not run your Python code.',
        ranAt: new Date().toISOString(),
      });
    } finally {
      setIsRunning(false);
    }
  };

  const handleClear = () => {
    onCodeChange('');
  };

  const handleReset = () => {
    onCodeChange(question.starterCode);
  };

  const handleLoadSampleInput = () => {
    onStdinChange(question.sampleInput);
  };

  const getFeedbackMessage = (): {
    type: 'info' | 'warning' | 'success';
    text: string;
  } | null => {
    if (!executionResult || executionResult.error) return null;

    const normalizedCurrentInput = stdinValue.replace(/\r\n/g, '\n').trim();
    const normalizedSampleInput = question.sampleInput.replace(/\r\n/g, '\n').trim();

    if (!question.requiresInput || normalizedCurrentInput === normalizedSampleInput) {
      if (doesSampleOutputMatch(question, executionResult)) {
        return {
          type: 'success',
          text: 'Nice work! Your sample run looks good.',
        };
      }
      return {
        type: 'warning',
        text: 'Your program ran, but the output did not match the problem requirements. Check your conditions and try again.',
      };
    }

    return {
      type: 'info',
      text: 'Your program ran with your input. Check the output above.',
    };
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* Left Side: Simple Question Card */}
      <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
            <span>{question.sectionTitle}</span>
            <span className="font-mono tabular-nums font-semibold text-slate-800">
              {question.marks} Marks
            </span>
          </div>
          <h2 className="mt-2 font-display text-xl font-bold text-slate-900">
            {question.title}
          </h2>
          <p className="mt-2.5 text-sm text-slate-700 leading-relaxed">{question.prompt}</p>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold text-slate-500">
            What Your Program Should Do
          </h3>
          <ul className="space-y-2 text-sm text-slate-700">
            {question.requirements.map((req, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-md bg-indigo-50 text-indigo-700 font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                  {idx + 1}
                </span>
                <span className="leading-relaxed">{req}</span>
              </li>
            ))}
          </ul>
        </div>

        {question.requiresInput && (
          <div className="pt-3 border-t border-slate-200">
            <h3 className="text-xs font-semibold text-slate-700 mb-1.5">Sample Input</h3>
            <pre className="font-mono text-xs bg-slate-50 border border-slate-200 rounded-lg p-3 text-slate-800 whitespace-pre-wrap">
              {question.sampleInput}
            </pre>
          </div>
        )}
      </div>

      {/* Right Side: Python Editor & Output */}
      <div className="xl:col-span-7 space-y-3">
        {pyStatus === 'loading' && (
          <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs sm:text-sm">
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            <span>Loading Python... You can start typing your code now.</span>
          </div>
        )}

        {pyStatus === 'error' && (
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Could not load Python: {pyError}</span>
            </div>
            <button
              type="button"
              onClick={() => pyodideService.initialize().catch(() => {})}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-100 hover:bg-red-200 text-red-900 text-xs font-medium shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Try Again</span>
            </button>
          </div>
        )}

        {pyStatus === 'ready' && (
          <div className="flex items-center gap-1.5 px-1 text-xs text-emerald-700 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Python Ready</span>
          </div>
        )}

        <PythonCodeEditor
          value={code}
          onChange={onCodeChange}
          onRun={handleRunCode}
          onClear={handleClear}
          onReset={handleReset}
          isRunning={isRunning}
          isRuntimeLoading={pyStatus === 'loading'}
        />

        <PythonTerminal
          requiresInput={question.requiresInput}
          stdinValue={stdinValue}
          onStdinChange={onStdinChange}
          onLoadSampleInput={question.requiresInput ? handleLoadSampleInput : undefined}
          executionResult={executionResult}
          isRunning={isRunning}
          feedbackMessage={getFeedbackMessage()}
        />
      </div>
    </div>
  );
};

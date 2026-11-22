import React from 'react';
import { AlertCircle, CheckCircle2, Loader2, Terminal } from 'lucide-react';
import { PythonExecutionResult } from '../types/quiz';

interface PythonTerminalProps {
  requiresInput: boolean;
  stdinValue: string;
  onStdinChange: (value: string) => void;
  onLoadSampleInput?: () => void;
  executionResult?: PythonExecutionResult;
  isRunning: boolean;
  feedbackMessage?: {
    type: 'info' | 'warning' | 'success';
    text: string;
  } | null;
}

export const PythonTerminal: React.FC<PythonTerminalProps> = ({
  requiresInput,
  stdinValue,
  onStdinChange,
  onLoadSampleInput,
  executionResult,
  isRunning,
  feedbackMessage,
}) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
      {/* Input Box (only prominent when question uses input()) */}
      {requiresInput && (
        <div className="md:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-800">Program Input</span>
            {onLoadSampleInput && (
              <button
                type="button"
                onClick={onLoadSampleInput}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700 whitespace-nowrap cursor-pointer"
              >
                Use Sample
              </button>
            )}
          </div>

          <div className="p-3 flex-1 flex flex-col">
            <textarea
              value={stdinValue}
              onChange={(e) => onStdinChange(e.target.value)}
              placeholder="Type your input values here (one per line)..."
              rows={4}
              className="w-full flex-1 font-mono text-xs sm:text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg p-2.5 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
            />
            <p className="mt-1.5 text-[11px] text-slate-500">
              Put each input on a new line.
            </p>
          </div>
        </div>
      )}

      {/* Output Box */}
      <div
        className={`${
          requiresInput ? 'md:col-span-8' : 'md:col-span-12'
        } bg-slate-900 border border-slate-800 rounded-xl overflow-hidden flex flex-col`}
      >
        <div className="px-3.5 py-2 bg-slate-950/60 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
            <Terminal className="w-3.5 h-3.5 text-slate-400" />
            <span>Output</span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            {isRunning && (
              <span className="inline-flex items-center gap-1.5 text-indigo-300 font-medium">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Running...</span>
              </span>
            )}
            {!isRunning && executionResult && !executionResult.error && (
              <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Program ran</span>
              </span>
            )}
            {!isRunning && executionResult?.error && (
              <span className="inline-flex items-center gap-1.5 text-red-400 font-medium">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Error in code</span>
              </span>
            )}
          </div>
        </div>

        <div className="p-3.5 font-mono text-xs sm:text-sm min-h-[140px] max-h-[240px] overflow-y-auto space-y-2">
          {isRunning ? (
            <p className="text-slate-400">Running your Python code...</p>
          ) : !executionResult ? (
            <p className="text-slate-500">
              Click &ldquo;Run Code&rdquo; to see your program&apos;s output here.
            </p>
          ) : (
            <>
              {executionResult.displayStdout && (
                <pre className="whitespace-pre-wrap text-slate-100 leading-relaxed">
                  {executionResult.displayStdout}
                </pre>
              )}
              {executionResult.stderr && (
                <pre className="whitespace-pre-wrap text-amber-300 leading-relaxed">
                  {executionResult.stderr}
                </pre>
              )}
              {executionResult.error && (
                <pre className="whitespace-pre-wrap text-red-400 leading-relaxed bg-red-950/30 border border-red-900/50 rounded-lg p-2.5">
                  {executionResult.error}
                </pre>
              )}
              {!executionResult.displayStdout &&
                !executionResult.stderr &&
                !executionResult.error && (
                  <p className="text-slate-400 italic">(No output was printed)</p>
                )}
            </>
          )}
        </div>

        {feedbackMessage && !isRunning && (
          <div
            className={`px-3.5 py-2 text-xs border-t ${
              feedbackMessage.type === 'success'
                ? 'bg-emerald-950/50 border-emerald-900/60 text-emerald-300'
                : feedbackMessage.type === 'warning'
                  ? 'bg-amber-950/50 border-amber-900/60 text-amber-300'
                  : 'bg-slate-800/80 border-slate-700 text-slate-300'
            }`}
          >
            {feedbackMessage.text}
          </div>
        )}
      </div>
    </div>
  );
};

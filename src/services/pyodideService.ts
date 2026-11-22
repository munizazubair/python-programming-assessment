import { PythonExecutionResult } from '../types/quiz';

const PYODIDE_BASE_URL = 'https://cdn.jsdelivr.net/pyodide/v0.27.8/full/';
const EXECUTION_TIMEOUT_MS = 6000;

type StatusListener = (status: PyodideStatus, errorMessage?: string) => void;
export type PyodideStatus = 'idle' | 'loading' | 'ready' | 'error';

const WORKER_SCRIPT = `
let pyodide = null;
let initPromise = null;

async function ensurePyodide() {
  if (pyodide) return pyodide;
  if (!initPromise) {
    initPromise = (async () => {
      importScripts('${PYODIDE_BASE_URL}pyodide.js');
      pyodide = await loadPyodide({ indexURL: '${PYODIDE_BASE_URL}' });
      return pyodide;
    })();
  }
  return initPromise;
}

self.onmessage = async (event) => {
  const { id, type, code, stdin } = event.data;
  if (type === 'init') {
    try {
      await ensurePyodide();
      self.postMessage({ id, type: 'ready' });
    } catch (err) {
      self.postMessage({ id, type: 'init_error', error: err?.message || String(err) });
    }
    return;
  }

  if (type === 'run') {
    try {
      const py = await ensurePyodide();
      const inputLines = (stdin || '').replace(/\\r\\n/g, '\\n').split('\\n');
      if (stdin === '') {
        inputLines.length = 0;
      }

      py.globals.set('__quiz_input_lines', py.toPy(inputLines));
      py.globals.set('__quiz_user_code', code);

      const harness = \`
import sys
import io
import builtins
import traceback

__quiz_inputs = list(__quiz_input_lines)
__quiz_input_idx = 0
__quiz_user_stdout = io.StringIO()
__quiz_display_stdout = io.StringIO()
__quiz_stderr = io.StringIO()
__quiz_error_msg = ""

class __DualWriter:
    def __init__(self, a, b):
        self.a = a
        self.b = b
    def write(self, s):
        self.a.write(s)
        self.b.write(s)
    def flush(self):
        self.a.flush()
        self.b.flush()

def __quiz_input(prompt=""):
    global __quiz_input_idx
    if __quiz_input_idx >= len(__quiz_inputs):
        if prompt:
            __quiz_display_stdout.write(str(prompt))
        raise EOFError("Need more input lines. Enter values in the Program Input box.")
    val = __quiz_inputs[__quiz_input_idx]
    __quiz_input_idx += 1
    if prompt:
        __quiz_display_stdout.write(f"{prompt}{val}\\\\n")
    else:
        __quiz_display_stdout.write(f"{val}\\\\n")
    return val

__orig_stdout = sys.stdout
__orig_stderr = sys.stderr
__orig_input = builtins.input

builtins.input = __quiz_input
sys.stdout = __DualWriter(__quiz_user_stdout, __quiz_display_stdout)
sys.stderr = __quiz_stderr

try:
    __compiled = compile(__quiz_user_code, "<student_code.py>", "exec")
    __user_ns = {"__name__": "__main__"}
    exec(__compiled, __user_ns)
except SyntaxError as e:
    lines = traceback.format_exception_only(type(e), e)
    loc = f'  Line {e.lineno}\\\\n' if e.lineno else ''
    __quiz_error_msg = loc + "".join(lines)
except Exception as e:
    tb = traceback.extract_tb(e.__traceback__)
    filtered = [frame for frame in tb if frame.filename == "<student_code.py>"]
    if filtered:
        formatted = "Traceback:\\\\n" + "".join(traceback.format_list(filtered))
    else:
        formatted = ""
    __quiz_error_msg = formatted + "".join(traceback.format_exception_only(type(e), e))
finally:
    builtins.input = __orig_input
    sys.stdout = __orig_stdout
    sys.stderr = __orig_stderr

(__quiz_display_stdout.getvalue(), __quiz_user_stdout.getvalue(), __quiz_stderr.getvalue(), __quiz_error_msg)
\`;

      const resultProxy = await py.runPythonAsync(harness);
      const resultArr = resultProxy.toJs();
      resultProxy.destroy();

      self.postMessage({
        id,
        type: 'result',
        displayStdout: resultArr[0] || '',
        programStdout: resultArr[1] || '',
        stderr: resultArr[2] || '',
        error: resultArr[3] ? String(resultArr[3]) : null,
      });
    } catch (err) {
      self.postMessage({
        id,
        type: 'result',
        displayStdout: '',
        programStdout: '',
        stderr: '',
        error: err?.message || String(err),
      });
    }
  }
};
`;

class PyodideService {
  private worker: Worker | null = null;
  private status: PyodideStatus = 'idle';
  private statusError: string | undefined = undefined;
  private listeners = new Set<StatusListener>();
  private requestCounter = 0;
  private pending = new Map<
    number,
    {
      resolve: (res: PythonExecutionResult) => void;
      reject: (err: Error) => void;
      timeoutHandle: number;
    }
  >();
  private initWaiters: Array<{ resolve: () => void; reject: (err: Error) => void }> = [];
  private workerBlobUrl: string | null = null;
  private executionQueue: Promise<unknown> = Promise.resolve();

  subscribe(listener: StatusListener): () => void {
    this.listeners.add(listener);
    listener(this.status, this.statusError);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getStatus(): { status: PyodideStatus; error?: string } {
    return { status: this.status, error: this.statusError };
  }

  private setStatus(status: PyodideStatus, error?: string) {
    this.status = status;
    this.statusError = error;
    this.listeners.forEach((l) => l(status, error));
  }

  private createWorker(): Worker {
    if (!this.workerBlobUrl) {
      const blob = new Blob([WORKER_SCRIPT], { type: 'application/javascript' });
      this.workerBlobUrl = URL.createObjectURL(blob);
    }
    const worker = new Worker(this.workerBlobUrl);
    worker.onmessage = (event) => {
      const data = event.data;
      if (data.type === 'ready') {
        this.setStatus('ready');
        const waiters = [...this.initWaiters];
        this.initWaiters = [];
        waiters.forEach((w) => w.resolve());
        return;
      }
      if (data.type === 'init_error') {
        this.setStatus('error', data.error);
        const waiters = [...this.initWaiters];
        this.initWaiters = [];
        waiters.forEach((w) => w.reject(new Error(data.error)));
        return;
      }
      if (data.type === 'result') {
        const entry = this.pending.get(data.id);
        if (entry) {
          window.clearTimeout(entry.timeoutHandle);
          this.pending.delete(data.id);
          entry.resolve({
            displayStdout: data.displayStdout,
            programStdout: data.programStdout,
            stderr: data.stderr,
            error: data.error,
            ranAt: new Date().toISOString(),
          });
        }
      }
    };
    worker.onerror = (err) => {
      const message = err.message || 'Failed to load Python runtime.';
      this.setStatus('error', message);
      const waiters = [...this.initWaiters];
      this.initWaiters = [];
      waiters.forEach((w) => w.reject(new Error(message)));
    };
    return worker;
  }

  async initialize(): Promise<void> {
    if (this.status === 'ready' && this.worker) return;
    if (this.status === 'loading' && this.worker) {
      return new Promise((resolve, reject) => {
        this.initWaiters.push({ resolve, reject });
      });
    }

    this.setStatus('loading');
    this.worker = this.createWorker();

    return new Promise((resolve, reject) => {
      this.initWaiters.push({ resolve, reject });
      const id = ++this.requestCounter;
      this.worker?.postMessage({ id, type: 'init' });
    });
  }

  private resetWorkerAfterTimeout() {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.setStatus('idle');
  }

  runPython(code: string, stdin: string = ''): Promise<PythonExecutionResult> {
    const task = this.executionQueue.then(() => this.executeSingle(code, stdin));
    this.executionQueue = task.catch(() => undefined);
    return task;
  }

  private async executeSingle(code: string, stdin: string): Promise<PythonExecutionResult> {
    if (!code.trim()) {
      return {
        displayStdout: '',
        programStdout: '',
        stderr: '',
        error: 'The code editor is empty. Please write your Python code first.',
        ranAt: new Date().toISOString(),
      };
    }

    await this.initialize();

    return new Promise((resolve, reject) => {
      if (!this.worker) {
        reject(new Error('Python runtime is not ready.'));
        return;
      }

      const id = ++this.requestCounter;
      const timeoutHandle = window.setTimeout(() => {
        this.pending.delete(id);
        this.resetWorkerAfterTimeout();
        resolve({
          displayStdout: '',
          programStdout: '',
          stderr: '',
          error:
            'Your program took too long to finish (possible infinite loop in your while/for loop).',
          ranAt: new Date().toISOString(),
        });
      }, EXECUTION_TIMEOUT_MS);

      this.pending.set(id, { resolve, reject, timeoutHandle });
      this.worker.postMessage({
        id,
        type: 'run',
        code,
        stdin,
      });
    });
  }
}

export const pyodideService = new PyodideService();

import { CodingQuestionData, MCQQuestionData, QuizQuestion, SectionId } from '../types/quiz';

export const TOTAL_MARKS = 35;

export const SECTION_META: Record<SectionId, { title: string; subtitle: string; maxMarks: number }> = {
  A: {
    title: 'Section A',
    subtitle: 'Python Fundamentals',
    maxMarks: 6,
  },
  B: {
    title: 'Section B',
    subtitle: 'Conditions & Loops',
    maxMarks: 8,
  },
  C: {
    title: 'Section C',
    subtitle: 'Output Prediction',
    maxMarks: 6,
  },
  D: {
    title: 'Section D',
    subtitle: 'Practical Coding',
    maxMarks: 15,
  },
};

function normalizeBonusOutput(raw: string): string {
  return raw
    .trim()
    .replace(/\r\n/g, '\n')
    .replace(/\s+/g, ' ')
    .replace(/\s*:\s*/g, ': ')
    .toLowerCase();
}

function makeBonusMatcher(target: string): (programStdout: string) => boolean {
  const allTargets = ['bonus: 20%', 'bonus: 15%', 'bonus: 10%', 'no bonus', 'invalid score'];
  const normalizedTarget = target.toLowerCase();
  return (programStdout: string) => {
    const norm = normalizeBonusOutput(programStdout);
    if (!norm) return false;
    if (!norm.includes(normalizedTarget)) return false;
    for (const other of allTargets) {
      if (other !== normalizedTarget && norm.includes(other)) {
        return false;
      }
    }
    return true;
  };
}

function makeSalesMatcher(expectedTotal: number, expectedDays: number): (programStdout: string) => boolean {
  return (programStdout: string) => {
    const lines = programStdout
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length < 2) return false;

    const extractNumber = (line: string): number | null => {
      const cleaned = line.replace(/,/g, '');
      const matches = cleaned.match(/-?\d+(\.\d+)?/g);
      if (!matches || matches.length === 0) return null;
      return Number(matches[matches.length - 1]);
    };

    const relevantLines = lines.slice(-2);
    const totalVal = extractNumber(relevantLines[0]);
    const daysVal = extractNumber(relevantLines[1]);

    if (totalVal === null || daysVal === null) return false;
    return totalVal === expectedTotal && daysVal === expectedDays;
  };
}

function parseEvenOddLines(programStdout: string): Array<{ num: number; label: string }> {
  const lines = programStdout
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  return lines.map((line) => {
    const match = line.match(/^(\d+)\s*[-:]\s*(odd|even)$/i);
    if (!match) {
      return { num: -1, label: '' };
    }
    return {
      num: Number(match[1]),
      label: match[2].toLowerCase(),
    };
  });
}

function makeEvenOddPairMatcher(n1: number, l1: 'odd' | 'even', n2: number, l2: 'odd' | 'even') {
  return (programStdout: string) => {
    const parsed = parseEvenOddLines(programStdout);
    const idx1 = n1 - 1;
    const idx2 = n2 - 1;
    if (parsed.length < Math.max(idx1, idx2) + 1) return false;
    const ok1 = parsed[idx1].num === n1 && parsed[idx1].label === l1;
    const ok2 = parsed[idx2].num === n2 && parsed[idx2].label === l2;
    return ok1 && ok2;
  };
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  // SECTION A – Theory MCQs (6 marks, 1 mark each)
  {
    id: 1,
    section: 'A',
    sectionTitle: 'Section A – Theory MCQs',
    topic: 'Python Fundamentals',
    type: 'mcq',
    marks: 1,
    prompt: 'Which Python function is used to display output?',
    options: [
      { key: 'A', text: 'input()' },
      { key: 'B', text: 'print()' },
      { key: 'C', text: 'type()' },
      { key: 'D', text: 'display()' },
    ],
    correctOption: 'B',
  } as MCQQuestionData,
  {
    id: 2,
    section: 'A',
    sectionTitle: 'Section A – Theory MCQs',
    topic: 'Python Fundamentals',
    type: 'mcq',
    marks: 1,
    prompt: 'Which of the following is a valid Python variable name?',
    options: [
      { key: 'A', text: '2student' },
      { key: 'B', text: 'student-name' },
      { key: 'C', text: 'student_name' },
      { key: 'D', text: 'class' },
    ],
    correctOption: 'C',
  } as MCQQuestionData,
  {
    id: 3,
    section: 'A',
    sectionTitle: 'Section A – Theory MCQs',
    topic: 'Python Fundamentals',
    type: 'mcq',
    marks: 1,
    prompt: 'What is the data type of the value 3.14?',
    options: [
      { key: 'A', text: 'Integer' },
      { key: 'B', text: 'String' },
      { key: 'C', text: 'Float' },
      { key: 'D', text: 'Boolean' },
    ],
    correctOption: 'C',
  } as MCQQuestionData,
  {
    id: 4,
    section: 'A',
    sectionTitle: 'Section A – Theory MCQs',
    topic: 'Python Fundamentals',
    type: 'mcq',
    marks: 1,
    prompt: 'What will be the output?',
    codeSnippet: `x = 10\ny = 3\n\nprint(x // y)`,
    options: [
      { key: 'A', text: '3.33' },
      { key: 'B', text: '3' },
      { key: 'C', text: '1' },
      { key: 'D', text: '30' },
    ],
    correctOption: 'B',
  } as MCQQuestionData,
  {
    id: 5,
    section: 'A',
    sectionTitle: 'Section A – Theory MCQs',
    topic: 'Python Fundamentals',
    type: 'mcq',
    marks: 1,
    prompt: 'Which operator checks whether two values are equal?',
    options: [
      { key: 'A', text: '=' },
      { key: 'B', text: '!=' },
      { key: 'C', text: '==' },
      { key: 'D', text: '>=' },
    ],
    correctOption: 'C',
  } as MCQQuestionData,
  {
    id: 6,
    section: 'A',
    sectionTitle: 'Section A – Theory MCQs',
    topic: 'Python Fundamentals',
    type: 'mcq',
    marks: 1,
    prompt: 'What will be the result?',
    codeSnippet: `print(10 > 5 and 5 < 2)`,
    options: [
      { key: 'A', text: 'True' },
      { key: 'B', text: 'False' },
      { key: 'C', text: '10' },
      { key: 'D', text: 'Error' },
    ],
    correctOption: 'B',
  } as MCQQuestionData,

  // SECTION B – Conditional Statements and Loops (8 marks, 1 mark each)
  {
    id: 7,
    section: 'B',
    sectionTitle: 'Section B – Conditional Statements & Loops',
    topic: 'Conditions & Loops',
    type: 'mcq',
    marks: 1,
    prompt:
      'A shopping website offers free delivery when an order amount is Rs. 5,000 or more. Which condition is correct?',
    options: [
      { key: 'A', text: 'if amount > 5000:' },
      { key: 'B', text: 'if amount >= 5000:' },
      { key: 'C', text: 'if amount == 5000:' },
      { key: 'D', text: 'if amount < 5000:' },
    ],
    correctOption: 'B',
  } as MCQQuestionData,
  {
    id: 8,
    section: 'B',
    sectionTitle: 'Section B – Conditional Statements & Loops',
    topic: 'Conditions & Loops',
    type: 'mcq',
    marks: 1,
    prompt: 'What is the purpose of elif in Python?',
    options: [
      { key: 'A', text: 'To repeat a block of code.' },
      { key: 'B', text: 'To check another condition if the previous condition was false.' },
      { key: 'C', text: 'To terminate a program.' },
      { key: 'D', text: 'To skip an iteration.' },
    ],
    correctOption: 'B',
  } as MCQQuestionData,
  {
    id: 9,
    section: 'B',
    sectionTitle: 'Section B – Conditional Statements & Loops',
    topic: 'Conditions & Loops',
    type: 'mcq',
    marks: 1,
    prompt:
      'A company gives bonuses based on employee performance:\n• Score 90 or above: Excellent\n• Score 75 or above: Good\n• Score 50 or above: Average\n• Otherwise: Needs Improvement\n\nWhich structure is most appropriate?',
    options: [
      { key: 'A', text: 'Simple if' },
      { key: 'B', text: 'if-else' },
      { key: 'C', text: 'if-elif-else' },
      { key: 'D', text: 'while' },
    ],
    correctOption: 'C',
  } as MCQQuestionData,
  {
    id: 10,
    section: 'B',
    sectionTitle: 'Section B – Conditional Statements & Loops',
    topic: 'Conditions & Loops',
    type: 'mcq',
    marks: 1,
    prompt: 'What is a nested if statement?',
    options: [
      { key: 'A', text: 'An if statement inside another if statement.' },
      { key: 'B', text: 'An if statement inside a loop only.' },
      { key: 'C', text: 'Multiple print statements.' },
      { key: 'D', text: 'A loop inside a function.' },
    ],
    correctOption: 'A',
  } as MCQQuestionData,
  {
    id: 11,
    section: 'B',
    sectionTitle: 'Section B – Conditional Statements & Loops',
    topic: 'Conditions & Loops',
    type: 'mcq',
    marks: 1,
    prompt: 'Which loop is generally suitable when the number of iterations is known?',
    options: [
      { key: 'A', text: 'while' },
      { key: 'B', text: 'for' },
      { key: 'C', text: 'if' },
      { key: 'D', text: 'break' },
    ],
    correctOption: 'B',
  } as MCQQuestionData,
  {
    id: 12,
    section: 'B',
    sectionTitle: 'Section B – Conditional Statements & Loops',
    topic: 'Conditions & Loops',
    type: 'mcq',
    marks: 1,
    prompt: 'What does range(1, 6) generate?',
    options: [
      { key: 'A', text: '1, 2, 3, 4, 5, 6' },
      { key: 'B', text: '0, 1, 2, 3, 4, 5' },
      { key: 'C', text: '1, 2, 3, 4, 5' },
      { key: 'D', text: '2, 3, 4, 5, 6' },
    ],
    correctOption: 'C',
  } as MCQQuestionData,
  {
    id: 13,
    section: 'B',
    sectionTitle: 'Section B – Conditional Statements & Loops',
    topic: 'Conditions & Loops',
    type: 'mcq',
    marks: 1,
    prompt: 'What happens when Python executes break inside a loop?',
    options: [
      { key: 'A', text: 'It skips the current iteration.' },
      { key: 'B', text: 'It terminates the nearest enclosing loop.' },
      { key: 'C', text: 'It pauses the loop.' },
      { key: 'D', text: 'It restarts the loop.' },
    ],
    correctOption: 'B',
  } as MCQQuestionData,
  {
    id: 14,
    section: 'B',
    sectionTitle: 'Section B – Conditional Statements & Loops',
    topic: 'Conditions & Loops',
    type: 'mcq',
    marks: 1,
    prompt: 'What is the purpose of continue?',
    options: [
      { key: 'A', text: 'Stop the entire program.' },
      { key: 'B', text: 'Exit the loop permanently.' },
      {
        key: 'C',
        text: 'Skip the remaining statements in the current iteration and move to the next iteration.',
      },
      { key: 'D', text: 'Do nothing.' },
    ],
    correctOption: 'C',
  } as MCQQuestionData,

  // SECTION C – Output Prediction (6 marks, 2 marks each)
  {
    id: 15,
    section: 'C',
    sectionTitle: 'Section C – Output Prediction',
    topic: 'Output Prediction',
    type: 'output',
    marks: 2,
    prompt: 'What will be the output of the following Python code?',
    codeSnippet: `marks = 82\n\nif marks >= 90:\n    print("Excellent")\nelif marks >= 75:\n    print("Good")\nelif marks >= 50:\n    print("Average")\nelse:\n    print("Needs Improvement")`,
    options: [
      { key: 'A', text: 'Excellent' },
      { key: 'B', text: 'Good' },
      { key: 'C', text: 'Average' },
      { key: 'D', text: 'Needs Improvement' },
    ],
    correctOption: 'B',
  } as MCQQuestionData,
  {
    id: 16,
    section: 'C',
    sectionTitle: 'Section C – Output Prediction',
    topic: 'Output Prediction',
    type: 'output',
    marks: 2,
    prompt: 'What will be the output of the following Python code?',
    codeSnippet: `for i in range(1, 6):\n    if i == 3:\n        continue\n    print(i)`,
    options: [
      { key: 'A', text: '1\n2\n3\n4\n5' },
      { key: 'B', text: '1\n2\n4\n5' },
      { key: 'C', text: '1\n2' },
      { key: 'D', text: '3\n4\n5' },
    ],
    correctOption: 'B',
  } as MCQQuestionData,
  {
    id: 17,
    section: 'C',
    sectionTitle: 'Section C – Output Prediction',
    topic: 'Output Prediction',
    type: 'output',
    marks: 2,
    prompt: 'What will be the output of the following Python code?',
    codeSnippet: `for i in range(1, 4):\n    for j in range(1, 3):\n        print(i, j)`,
    options: [
      { key: 'A', text: '1 1\n2 2\n3 3' },
      { key: 'B', text: '1 1\n1 2\n2 1\n2 2\n3 1\n3 2' },
      { key: 'C', text: '1 2\n2 3\n3 4' },
      { key: 'D', text: '1 1\n2 1\n3 1' },
    ],
    correctOption: 'B',
  } as MCQQuestionData,

  // SECTION D – Practical Coding Questions (15 marks, 5 marks each)
  {
    id: 18,
    section: 'D',
    sectionTitle: 'Section D – Practical Coding',
    topic: 'Practical Coding',
    type: 'coding',
    marks: 5,
    title: 'Employee Bonus Calculator',
    prompt:
      'A company calculates employee bonuses based on performance scores. Write a Python program that reads an employee performance score and prints the correct bonus.',
    requirements: [
      'Take an employee performance score as input.',
      'If the score is less than 0 or greater than 100, print: Invalid Score',
      'If the score is 90 or above, print: Bonus: 20%',
      'If the score is 75 to 89, print: Bonus: 15%',
      'If the score is 60 to 74, print: Bonus: 10%',
      'Otherwise (0 to 59), print: No Bonus',
    ],
    requiresInput: true,
    sampleInput: '85',
    sampleExpectedProgramOutput: 'Bonus: 15%',
    starterCode: `# Write your Employee Bonus Calculator program below\n\nscore = int(input("Enter Performance Score: "))\n`,
    hiddenTests: [
      {
        id: 'q18_t1',
        label: 'Test Case 1 (Score 95)',
        stdin: '95',
        matcher: makeBonusMatcher('Bonus: 20%'),
      },
      {
        id: 'q18_t2',
        label: 'Test Case 2 (Score 85)',
        stdin: '85',
        matcher: makeBonusMatcher('Bonus: 15%'),
      },
      {
        id: 'q18_t3',
        label: 'Test Case 3 (Score 65)',
        stdin: '65',
        matcher: makeBonusMatcher('Bonus: 10%'),
      },
      {
        id: 'q18_t4',
        label: 'Test Case 4 (Score 40)',
        stdin: '40',
        matcher: makeBonusMatcher('No Bonus'),
      },
      {
        id: 'q18_t5',
        label: 'Test Case 5 (Score 105)',
        stdin: '105',
        matcher: makeBonusMatcher('Invalid Score'),
      },
      {
        id: 'q18_t6',
        label: 'Test Case 6 (Score -5)',
        stdin: '-5',
        matcher: makeBonusMatcher('Invalid Score'),
      },
    ],
    calculateMarks: (passed, total) => {
      if (passed === 0) return 0;
      if (passed === total) return 5;
      if (passed === 5) return 4;
      if (passed >= 3) return 3;
      if (passed === 2) return 2;
      return 1;
    },
  } as CodingQuestionData,

  {
    id: 19,
    section: 'D',
    sectionTitle: 'Section D – Practical Coding',
    topic: 'Practical Coding',
    type: 'coding',
    marks: 5,
    title: 'Sales Target Tracker',
    prompt:
      'A sales manager wants to track the daily sales of an employee for five days. Write a Python program to calculate total sales and count how many days the employee achieved Rs. 10,000 or more.',
    requirements: [
      'Use a for loop to take sales amounts for five days.',
      'Calculate the total sales for all five days.',
      'Count how many days had sales of 10000 or more.',
      'Print total sales as: Total Sales: <amount>',
      'Print target days as: Target Achieved Days: <count>',
    ],
    requiresInput: true,
    sampleInput: '12000\n8000\n15000\n9000\n11000',
    sampleExpectedProgramOutput: 'Total Sales: 55000\nTarget Achieved Days: 3',
    starterCode: `# Write your Sales Target Tracker program below\n\n`,
    hiddenTests: [
      {
        id: 'q19_t1',
        label: 'Test Case 1 (Mixed Sales)',
        stdin: '12000\n8000\n15000\n9000\n11000',
        matcher: makeSalesMatcher(55000, 3),
      },
      {
        id: 'q19_t2',
        label: 'Test Case 2 (Below Target)',
        stdin: '5000\n5000\n5000\n5000\n5000',
        matcher: makeSalesMatcher(25000, 0),
      },
      {
        id: 'q19_t3',
        label: 'Test Case 3 (All Target Achieved)',
        stdin: '10000\n10000\n10000\n10000\n10000',
        matcher: makeSalesMatcher(50000, 5),
      },
    ],
    calculateMarks: (passed, total) => {
      if (passed === total) return 5;
      if (passed === 2) return 3;
      if (passed === 1) return 2;
      return 0;
    },
  } as CodingQuestionData,

  {
    id: 20,
    section: 'D',
    sectionTitle: 'Section D – Practical Coding',
    topic: 'Practical Coding',
    type: 'coding',
    marks: 5,
    title: 'Even and Odd Numbers',
    prompt:
      'Write a Python program using a for loop and an if-else statement to check each number from 1 to 10 and print whether it is Even or Odd.',
    requirements: [
      'Use a for loop with range() to loop from 1 to 10.',
      'Use an if-else statement to check if each number is even or odd.',
      'Print each number on its own line like: 1 - Odd, 2 - Even, ... up to 10 - Even.',
    ],
    requiresInput: false,
    sampleInput: '',
    sampleExpectedProgramOutput:
      '1 - Odd\n2 - Even\n3 - Odd\n4 - Even\n5 - Odd\n6 - Even\n7 - Odd\n8 - Even\n9 - Odd\n10 - Even',
    starterCode: `# Write your Even and Odd Numbers program below\n\n`,
    hiddenTests: [
      {
        id: 'q20_t1',
        label: 'Numbers 1 & 2',
        stdin: '',
        matcher: makeEvenOddPairMatcher(1, 'odd', 2, 'even'),
      },
      {
        id: 'q20_t2',
        label: 'Numbers 3 & 4',
        stdin: '',
        matcher: makeEvenOddPairMatcher(3, 'odd', 4, 'even'),
      },
      {
        id: 'q20_t3',
        label: 'Numbers 5 & 6',
        stdin: '',
        matcher: makeEvenOddPairMatcher(5, 'odd', 6, 'even'),
      },
      {
        id: 'q20_t4',
        label: 'Numbers 7 & 8',
        stdin: '',
        matcher: makeEvenOddPairMatcher(7, 'odd', 8, 'even'),
      },
      {
        id: 'q20_t5',
        label: 'Numbers 9 & 10',
        stdin: '',
        matcher: (programStdout: string) => {
          const parsed = parseEvenOddLines(programStdout);
          if (parsed.length !== 10) return false;
          return makeEvenOddPairMatcher(9, 'odd', 10, 'even')(programStdout);
        },
      },
    ],
    calculateMarks: (passed, total, programStdout) => {
      const parsed = parseEvenOddLines(programStdout);
      if (passed === total && parsed.length === 10) return 5;
      if (passed >= 4) return 4;
      if (passed >= 3) return 3;
      if (passed >= 2) return 2;
      if (passed >= 1) return 1;
      return 0;
    },
  } as CodingQuestionData,
];

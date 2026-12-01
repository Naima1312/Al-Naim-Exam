export type QuestionType = 'multiple_choice' | 'true_false' | 'essay' | 'short_answer';

export type DifficultyLevel = 'Easy' | 'Medium' | 'Hard';

export interface Question {
  id: string;
  category: string;
  difficulty: DifficultyLevel;
  type: QuestionType;
  text: string;
  options?: string[]; // For multiple choice
  correctAnswer: string | boolean; // Option text or true/false or model answer
  explanation: string;
  points: number;
}

export interface Exam {
  id: string;
  title: string;
  description: string;
  category: string;
  durationMinutes: number;
  passingScore: number;
  startDate: string;
  endDate: string;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  securityLevel: 'Standard' | 'Strict' | 'Maximum (Lockdown)';
  questionIds: string[];
  status: 'Draft' | 'Published' | 'Closed';
  examControlStatus: 'Waiting for Proctor' | 'Active' | 'Closed';
  examCode: string;
  approvalPin?: string;
  requiresApproval?: boolean;
}

export interface ProctorViolation {
  id: string;
  studentId: string;
  studentName: string;
  examId: string;
  type: 'tab_switch' | 'fullscreen_exit' | 'copy_paste_attempt' | 'blur_focus';
  timestamp: string;
  message: string;
}

export interface ExamAttempt {
  id: string;
  examId: string;
  examTitle: string;
  studentId: string;
  studentName: string;
  studentEmail?: string;
  startTime: string;
  submitTime?: string;
  status: 'In Progress' | 'Submitted' | 'Graded' | 'Terminated';
  answers: Record<string, any>; // questionId -> answer
  score: number;
  maxScore: number;
  percentage: number;
  passed: boolean;
  violationsCount: number;
  violations: ProctorViolation[];
  essayGradingStatus: 'Pending' | 'Completed';
  aiFeedback?: string;
}

export interface StudentProfile {
  id: string;
  name: string;
  email?: string;
  classGroup: string;
  examCode?: string;
  approvalStatus: 'Pending' | 'Approved' | 'Rejected';
  registeredExamId?: string;
}

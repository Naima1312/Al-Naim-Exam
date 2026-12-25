export type QuestionType = 'multiple_choice' | 'true_false' | 'essay' | 'short_answer' | 'photo_question';

export type DifficultyLevel = 'Easy' | 'Medium' | 'Hard';

export type TrackType = 'SKD' | 'SKB' | 'General';

export type SubtestType = 'TWK' | 'TIU' | 'TKP' | 'Professional' | 'General';

export type ExamModeType = 'Ujian Sekolah' | 'Simulasi CPNS - SKD' | 'Simulasi CPNS - SKB' | 'Paket Gabungan (SKD + SKB)';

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
  track?: TrackType;
  subtest?: SubtestType;
  formation?: string;
  optionScores?: number[]; // For TKP tiered scoring e.g. [5, 4, 3, 2, 1] mapped per option index
  tkpScores?: { A: number; B: number; C: number; D: number; E: number }; // Mandatory TKP 1-5 per option A-E
  needsReview?: boolean; // Flagged when answer key is missing/unclear

  // Matrix Reasoning (Penalaran Matriks 2x2 & 3x3) properties
  isMatrix?: boolean;
  matrixSize?: '2x2' | '3x3';
  matrixCells?: string[]; // Array of image URLs / dataURLs per cell
  matrixImageUrl?: string; // Optional single image for entire matrix
  optionImages?: string[]; // Array of image URLs per option (A-E)
  explanationImageUrl?: string;

  // Photo Question (Foto Soal Utuh A-E) properties
  photoQuestionUrl?: string;
  photoOptionCropUrls?: string[]; // Optional 5 option crop images A-E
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
  examMode?: ExamModeType;
  formation?: string;
  track?: TrackType;
  passingGrades?: {
    TWK: number;
    TIU: number;
    TKP: number;
    Total?: number;
  };
  skbComponents?: {
    name: string;
    weightPercentage: number;
  }[];
  practiceMode?: boolean; // No lockdown vs proctored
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
  subtestScores?: {
    TWK: { score: number; max: number; passed: boolean };
    TIU: { score: number; max: number; passed: boolean };
    TKP: { score: number; max: number; passed: boolean };
  };
  nonCatScores?: Record<string, number>; // componentName -> score (0-100)
  finalWeightedScore?: number;
  isPassedCPNS?: boolean;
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

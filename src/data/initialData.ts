import { Question, Exam, ExamAttempt, StudentProfile } from '../types';

export const INITIAL_QUESTIONS: Question[] = [
  {
    id: 'q1',
    category: 'Pemrograman Web',
    difficulty: 'Medium',
    type: 'multiple_choice',
    text: 'Manakah dari hook React berikut yang digunakan untuk mengelola efek samping (side effects) dalam komponen fungsional?',
    options: ['useState', 'useEffect', 'useContext', 'useReducer'],
    correctAnswer: 'useEffect',
    explanation: 'useEffect digunakan untuk menangani side effects seperti fetching data, subscriptions, atau manipulasi DOM manual.',
    points: 10,
  },
  {
    id: 'q2',
    category: 'Pemrograman Web',
    difficulty: 'Easy',
    type: 'true_false',
    text: 'Tailwind CSS adalah framework CSS berbasis utility-first.',
    correctAnswer: true,
    explanation: 'Tailwind menyediakan kelas-kelas utility siap pakai yang dapat langsung digabungkan di markup HTML.',
    points: 5,
  },
  {
    id: 'q3',
    category: 'Jaringan Komputer',
    difficulty: 'Hard',
    type: 'multiple_choice',
    text: 'Protokol lapisan transport manakah yang berorientasi koneksi (connection-oriented) dan menjamin pengiriman data yang handal?',
    options: ['UDP', 'TCP', 'IP', 'ICMP'],
    correctAnswer: 'TCP',
    explanation: 'TCP (Transmission Control Protocol) menyediakan layanan komunikasi handal dengan three-way handshake dan kontrol aliran data.',
    points: 15,
  },
  {
    id: 'q4',
    category: 'Matematika Diskrit',
    difficulty: 'Medium',
    type: 'short_answer',
    text: 'Berapakah jumlah sisi (edges) pada graf lengkap (complete graph) dengan 5 simpul (vertices)?',
    correctAnswer: '10',
    explanation: 'Rumus jumlah sisi graf lengkap n simpul adalah n(n-1)/2 = 5(4)/2 = 10.',
    points: 10,
  },
  {
    id: 'q5',
    category: 'Keamanan Siber',
    difficulty: 'Hard',
    type: 'essay',
    text: 'Jelaskan konsep enkripsi simetris dan asimetris serta sebutkan contoh algoritma masing-masing.',
    correctAnswer: 'Enkripsi simetris menggunakan satu kunci yang sama untuk enkripsi dan dekripsi (contoh: AES, DES). Enkripsi asimetris menggunakan dua kunci berbeda, yaitu public key dan private key (contoh: RSA, ECC).',
    explanation: 'Jawaban harus mencakup perbedaan kunci tunggal vs pasangan kunci publik/privat beserta contoh algoritma standar industri.',
    points: 20,
  },
  {
    id: 'q6',
    category: 'Algoritma & Struktur Data',
    difficulty: 'Medium',
    type: 'multiple_choice',
    text: 'Berapakah kompleksitas waktu terburuk (worst-case time complexity) dari algoritma QuickSort?',
    options: ['O(n log n)', 'O(n^2)', 'O(n)', 'O(log n)'],
    correctAnswer: 'O(n^2)',
    explanation: 'QuickSort memiliki kasus terburuk O(n^2) jika pivot yang dipilih sangat buruk (misal elemen terkecil/terbesar terus menerus pada array terurut).',
    points: 10,
  }
];

export const INITIAL_EXAMS: Exam[] = [
  {
    id: 'exam-1',
    title: 'Ujian Akhir Semester: Pemrograman Web Lanjut',
    description: 'Ujian komprehensif mengenai React, TypeScript, Tailwind, dan arsitektur web modern. Mode lockdown aktif.',
    category: 'Pemrograman Web',
    durationMinutes: 45,
    passingScore: 75,
    startDate: '2026-11-01T08:00',
    endDate: '2026-12-31T23:59',
    shuffleQuestions: true,
    shuffleOptions: true,
    securityLevel: 'Maximum (Lockdown)',
    questionIds: ['q1', 'q2', 'q5', 'q6'],
    status: 'Published',
    examControlStatus: 'Active',
    examCode: 'NAIM2026',
  },
  {
    id: 'exam-2',
    title: 'Kuis Singkat: Jaringan Komputer & Keamanan',
    description: 'Evaluasi pemahaman protokol jaringan dan prinsip dasar keamanan informasi.',
    category: 'Jaringan Komputer',
    durationMinutes: 30,
    passingScore: 70,
    startDate: '2026-11-01T00:00',
    endDate: '2026-12-31T23:59',
    shuffleQuestions: false,
    shuffleOptions: true,
    securityLevel: 'Strict',
    questionIds: ['q3', 'q4', 'q5'],
    status: 'Published',
    examControlStatus: 'Waiting for Proctor',
    examCode: 'KUIS2026',
  }
];

export const MOCK_STUDENTS: StudentProfile[] = [];

export const INITIAL_ATTEMPTS: ExamAttempt[] = [];

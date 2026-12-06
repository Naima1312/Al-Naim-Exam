import React, { useState, useEffect, useRef } from 'react';
import { Question, Exam, ExamAttempt, StudentProfile } from './types';
import { INITIAL_QUESTIONS, INITIAL_EXAMS, MOCK_STUDENTS, INITIAL_ATTEMPTS } from './data/initialData';
import { encryptData, decryptData } from './utils/encryption';
import { Navbar } from './components/Navbar';
import { TeacherDashboard } from './components/teacher/TeacherDashboard';
import { StudentPortal } from './components/student/StudentPortal';
import { AdminLoginModal } from './components/teacher/AdminLoginModal';

export default function App() {
  const [currentRole, setCurrentRole] = useState<'teacher' | 'student'>('student');
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);

  // State with LocalStorage & Encryption
  const [questions, setQuestions] = useState<Question[]>(() => {
    const saved = localStorage.getItem('alnaim_questions');
    if (saved) {
      const decrypted = decryptData(saved);
      if (decrypted) return decrypted;
    }
    return INITIAL_QUESTIONS;
  });

  const [exams, setExams] = useState<Exam[]>(() => {
    const saved = localStorage.getItem('alnaim_exams');
    if (saved) {
      const decrypted = decryptData(saved);
      if (decrypted) return decrypted;
    }
    return INITIAL_EXAMS;
  });

  const [attempts, setAttempts] = useState<ExamAttempt[]>(() => {
    const saved = localStorage.getItem('alnaim_attempts');
    if (saved) {
      const decrypted = decryptData(saved);
      if (decrypted) return decrypted;
    }
    return INITIAL_ATTEMPTS;
  });

  const [students, setStudents] = useState<StudentProfile[]>(() => {
    const saved = localStorage.getItem('alnaim_students');
    if (saved) {
      const decrypted = decryptData(saved);
      if (decrypted) return decrypted;
    }
    return MOCK_STUDENTS;
  });

  const [adminCreds, setAdminCreds] = useState(() => {
    const saved = localStorage.getItem('alnaim_admin_creds');
    if (saved) {
      const decrypted = decryptData(saved);
      if (decrypted) return decrypted;
    }
    return { username: 'admin', password: 'admin123' };
  });

  // Current logged in student
  const [currentStudent, setCurrentStudent] = useState<StudentProfile | null>(() => {
    const saved = localStorage.getItem('alnaim_current_student');
    if (saved) {
      const decrypted = decryptData(saved);
      if (decrypted) return decrypted;
    }
    return null;
  });

  // Save encrypted data to localStorage
  useEffect(() => {
    localStorage.setItem('alnaim_questions', encryptData(questions));
  }, [questions]);

  useEffect(() => {
    localStorage.setItem('alnaim_exams', encryptData(exams));
  }, [exams]);

  useEffect(() => {
    localStorage.setItem('alnaim_attempts', encryptData(attempts));
  }, [attempts]);

  useEffect(() => {
    localStorage.setItem('alnaim_students', encryptData(students));
  }, [students]);

  useEffect(() => {
    localStorage.setItem('alnaim_admin_creds', encryptData(adminCreds));
  }, [adminCreds]);

  useEffect(() => {
    if (currentStudent) {
      localStorage.setItem('alnaim_current_student', encryptData(currentStudent));
    } else {
      localStorage.removeItem('alnaim_current_student');
    }
  }, [currentStudent]);

  // Cross-device real-time synchronization between Android devices and PC proctor dashboard via /api/state
  const lastLocalUpdateRef = useRef<number>(Date.now());
  const deletedExamIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const syncState = async () => {
      try {
        const res = await fetch('/api/state');
        const data = await res.json();
        if (data.success && data.state) {
          const remoteTime = data.state.updatedAt || 0;
          // Strictly apply server state if remote time is strictly greater than local ref
          if (remoteTime > lastLocalUpdateRef.current) {
            if (data.state.students) {
              setStudents(data.state.students);
            }
            // Do not allow empty remote exams ([]) to overwrite non-empty local exams unless remote is explicitly updated
            if (data.state.exams && Array.isArray(data.state.exams)) {
              const cleanedExams = data.state.exams.filter((e: Exam) => !deletedExamIdsRef.current.has(e.id));
              setExams(prevExams => {
                if (cleanedExams.length === 0 && prevExams.length > 0) {
                  return prevExams;
                }
                return cleanedExams;
              });
            }
            if (data.state.attempts) {
              setAttempts(data.state.attempts);
            }
            if (data.state.adminCreds) {
              setAdminCreds(data.state.adminCreds);
            }
            lastLocalUpdateRef.current = remoteTime;
          }
        }
      } catch (e) {
        // Fallback gracefully
      }
    };

    const interval = setInterval(syncState, 2500);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const now = Date.now();
    lastLocalUpdateRef.current = now;
    fetch('/api/state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ students, exams, attempts, adminCreds, updatedAt: now }),
    }).catch(() => {});
  }, [students, exams, attempts, adminCreds]);

  const handleResetData = () => {
    if (window.confirm('Reset seluruh data Al Naim Exam ke pengaturan awal sampel?')) {
      localStorage.clear();
      setQuestions(INITIAL_QUESTIONS);
      setExams(INITIAL_EXAMS);
      setAttempts(INITIAL_ATTEMPTS);
      setStudents(MOCK_STUDENTS);
      setCurrentStudent(null);
      setIsAdminAuthenticated(false);
      setAdminCreds({ username: 'admin', password: 'admin123' });
    }
  };

  const handleRefreshState = async () => {
    try {
      const res = await fetch('/api/state');
      const data = await res.json();
      if (data.success && data.state) {
        if (data.state.students) setStudents(data.state.students);
        if (data.state.exams) setExams(data.state.exams);
        if (data.state.attempts) setAttempts(data.state.attempts);
        if (data.state.adminCreds) setAdminCreds(data.state.adminCreds);
        alert('Data berhasil disinkronkan dan diperbarui dari server!');
      } else {
        alert('Gagal menyinkronkan data.');
      }
    } catch (e) {
      alert('Tidak dapat terhubung ke server sinkronisasi.');
    }
  };

  const handleImportSuccess = (parsed: any) => {
    if (parsed.questions) setQuestions(parsed.questions);
    if (parsed.exams) setExams(parsed.exams);
    if (parsed.attempts) setAttempts(parsed.attempts);
    if (parsed.students) setStudents(parsed.students);
    if (parsed.adminCreds) setAdminCreds(parsed.adminCreds);
    alert('Data backup berhasil di-import dan dipulihkan!');
  };

  // Question handlers
  const handleSaveQuestion = (question: Question) => {
    setQuestions(prev => {
      const exists = prev.some(q => q.id === question.id);
      if (exists) {
        return prev.map(q => q.id === question.id ? question : q);
      }
      return [question, ...prev];
    });
  };

  const handleDeleteQuestion = (id: string) => {
    setQuestions(prev => prev.filter(q => q.id !== id));
  };

  const handleAddBulkQuestions = (newQuestions: Question[]) => {
    setQuestions(prev => [...newQuestions, ...prev]);
  };

  // Exam handlers
  const handleSaveExam = (exam: Exam) => {
    setExams(prev => {
      const exists = prev.some(e => e.id === exam.id);
      if (exists) {
        return prev.map(e => e.id === exam.id ? exam : e);
      }
      return [exam, ...prev];
    });
  };

  const handleDeleteExam = (id: string) => {
    deletedExamIdsRef.current.add(id);
    setExams(prev => {
      const updated = prev.filter(e => e.id !== id);
      localStorage.setItem('alnaim_exams', encryptData(updated));
      const now = Date.now();
      lastLocalUpdateRef.current = now;
      fetch('/api/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ students, exams: updated, attempts, adminCreds, updatedAt: now }),
      }).catch(() => {});
      return updated;
    });
  };

  const handleToggleExamControl = (examId: string, newStatus: 'Waiting for Proctor' | 'Active' | 'Closed') => {
    setExams(prev => prev.map(e => e.id === examId ? { ...e, examControlStatus: newStatus } : e));
  };

  // Student Registration & Approval
  const handleRegisterStudent = (profile: StudentProfile, examCode: string) => {
    const cleanInputCode = examCode.trim().toLowerCase();
    const matchedExam = exams.find(e => 
      e.examCode.trim().toLowerCase() === cleanInputCode || 
      (e.approvalPin && e.approvalPin.trim().toLowerCase() === cleanInputCode) ||
      e.id === profile.registeredExamId
    );

    if (!matchedExam) {
      alert('Kode Ujian / Token tidak valid atau tidak ditemukan. Periksa kembali kode ujian.');
      return;
    }

    const updatedProfile = { 
      ...profile, 
      registeredExamId: matchedExam.id, 
      examCode: matchedExam.examCode,
      approvalStatus: 'Approved' as const
    };
    setStudents(prev => [updatedProfile, ...prev]);
    setCurrentStudent(updatedProfile);
  };

  const handleApproveStudent = (studentId: string, status: 'Approved' | 'Rejected') => {
    setStudents(prev => prev.map(s => {
      if (s.id === studentId) {
        const updated = { ...s, approvalStatus: status };
        if (currentStudent && currentStudent.id === studentId) {
          setCurrentStudent(updated);
        }
        return updated;
      }
      return s;
    }));
  };

  // Proctor & Attempt handlers
  const handleForceSubmit = (attemptId: string) => {
    setAttempts(prev => prev.map(a => {
      if (a.id === attemptId) {
        return {
          ...a,
          status: 'Submitted',
          submitTime: new Date().toISOString(),
        };
      }
      return a;
    }));
  };

  const handleSendWarning = (attemptId: string, message: string) => {
    setAttempts(prev => prev.map(a => {
      if (a.id === attemptId) {
        const newViolation = {
          id: `v-${Date.now()}`,
          studentId: a.studentId,
          studentName: a.studentName,
          examId: a.examId,
          type: 'blur_focus' as const,
          timestamp: new Date().toISOString(),
          message: `Peringatan Proktor: ${message}`,
        };
        return {
          ...a,
          violationsCount: a.violationsCount + 1,
          violations: [...a.violations, newViolation],
        };
      }
      return a;
    }));
  };

  const handleUpdateAttemptGrade = (updatedAttempt: ExamAttempt) => {
    setAttempts(prev => prev.map(a => a.id === updatedAttempt.id ? updatedAttempt : a));
  };

  const handleFinishExam = (attempt: ExamAttempt) => {
    setAttempts(prev => {
      const existing = prev.findIndex(a => a.studentId === attempt.studentId && a.examId === attempt.examId);
      if (existing >= 0) {
        const copy = [...prev];
        copy[existing] = attempt;
        return copy;
      }
      return [attempt, ...prev];
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      <Navbar
        currentRole={currentRole}
        setRole={role => {
          setCurrentRole(role);
        }}
        isAdminAuthenticated={isAdminAuthenticated}
        onAdminLogout={() => {
          if (window.confirm('Keluar dari sesi proktor/admin?')) {
            setIsAdminAuthenticated(false);
          }
        }}
        currentStudent={currentStudent}
        onStudentLogout={() => {
          if (window.confirm('Keluar dari sesi ujian peserta?')) {
            setCurrentStudent(null);
          }
        }}
        onRefresh={handleRefreshState}
      />

      <main className="flex-1">
        {currentRole === 'teacher' ? (
          isAdminAuthenticated ? (
            <TeacherDashboard
              questions={questions}
              exams={exams}
              attempts={attempts}
              students={students}
              adminCreds={adminCreds}
              onSaveQuestion={handleSaveQuestion}
              onDeleteQuestion={handleDeleteQuestion}
              onAddBulkQuestions={handleAddBulkQuestions}
              onSaveExam={handleSaveExam}
              onDeleteExam={handleDeleteExam}
              onForceSubmit={handleForceSubmit}
              onSendWarning={handleSendWarning}
              onUpdateAttemptGrade={handleUpdateAttemptGrade}
              onToggleExamControl={handleToggleExamControl}
              onApproveStudent={handleApproveStudent}
              onUpdateAdminCreds={(u, p) => setAdminCreds({ username: u, password: p })}
              onResetData={handleResetData}
              onImportSuccess={handleImportSuccess}
            />
          ) : (
            <AdminLoginModal
              adminCreds={adminCreds}
              onLoginSuccess={() => setIsAdminAuthenticated(true)}
              onSwitchToStudent={() => setCurrentRole('student')}
            />
          )
        ) : (
          <StudentPortal
            exams={exams}
            questions={questions}
            student={currentStudent}
            attempts={attempts}
            onFinishExam={handleFinishExam}
            onRegisterStudent={handleRegisterStudent}
            onLogout={() => {
              if (window.confirm('Keluar dari sesi ujian peserta?')) {
                setCurrentStudent(null);
              }
            }}
          />
        )}
      </main>
    </div>
  );
}

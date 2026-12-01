import React, { useState } from 'react';
import { Question, QuestionType, DifficultyLevel } from '../../types';
import { Plus, Sparkles, Search, Filter, Trash2, Edit3, CheckCircle, HelpCircle, BookOpen, Loader2 } from 'lucide-react';

interface QuestionBankViewProps {
  questions: Question[];
  onSaveQuestion: (question: Question) => void;
  onDeleteQuestion: (id: string) => void;
  onAddBulkQuestions: (newQuestions: Question[]) => void;
}

export const QuestionBankView: React.FC<QuestionBankViewProps> = ({
  questions,
  onSaveQuestion,
  onDeleteQuestion,
  onAddBulkQuestions,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedDifficulty, setSelectedDifficulty] = useState('All');
  const [selectedType, setSelectedType] = useState('All');

  // Modals
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Partial<Question> | null>(null);

  // AI Generator Modal
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [aiTopic, setAiTopic] = useState('');
  const [aiCategory, setAiCategory] = useState('Pemrograman Web');
  const [aiCount, setAiCount] = useState(10);
  const [aiDifficulty, setAiDifficulty] = useState<DifficultyLevel>('Medium');
  const [aiType, setAiType] = useState<QuestionType>('multiple_choice');
  const [aiMaterial, setAiMaterial] = useState('');
  const [aiFile, setAiFile] = useState<{ mimeType: string; data: string; name: string } | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiError, setAiError] = useState('');

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    if (file.type.startsWith('text/') || file.name.endsWith('.txt') || file.name.endsWith('.md')) {
      reader.onload = (event) => {
        const text = event.target?.result as string;
        if (text) {
          setAiMaterial(prev => (prev ? prev + '\n\n' + text : text));
        }
      };
      reader.readAsText(file);
    } else {
      reader.onload = (event) => {
        const resUrl = event.target?.result as string;
        if (resUrl) {
          const base64Data = resUrl.split(',')[1];
          setAiFile({
            mimeType: file.type || 'application/octet-stream',
            data: base64Data,
            name: file.name,
          });
          setAiMaterial(prev => (prev ? prev + `\n[File Terlampir: ${file.name}]` : `[File Terlampir: ${file.name}]`));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const categories = ['All', ...Array.from(new Set(questions.map(q => q.category)))];

  const filteredQuestions = questions.filter(q => {
    const matchesSearch = q.text.toLowerCase().includes(searchQuery.toLowerCase()) || q.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || q.category === selectedCategory;
    const matchesDifficulty = selectedDifficulty === 'All' || q.difficulty === selectedDifficulty;
    const matchesType = selectedType === 'All' || q.type === selectedType;
    return matchesSearch && matchesCategory && matchesDifficulty && matchesType;
  });

  const handleOpenNew = () => {
    setEditingQuestion({
      id: `q-${Date.now()}`,
      category: 'Pemrograman Web',
      difficulty: 'Medium',
      type: 'multiple_choice',
      text: '',
      options: ['', '', '', '', ''],
      correctAnswer: '',
      explanation: '',
      points: 10,
    });
    setIsEditorOpen(true);
  };

  const handleOpenEdit = (q: Question) => {
    setEditingQuestion({ ...q, options: q.options ? [...q.options] : ['', '', '', '', ''] });
    setIsEditorOpen(true);
  };

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuestion || !editingQuestion.text || !editingQuestion.category) return;

    onSaveQuestion({
      id: editingQuestion.id || `q-${Date.now()}`,
      category: editingQuestion.category,
      difficulty: (editingQuestion.difficulty as DifficultyLevel) || 'Medium',
      type: (editingQuestion.type as QuestionType) || 'multiple_choice',
      text: editingQuestion.text,
      options: editingQuestion.type === 'multiple_choice' ? (editingQuestion.options || []).filter(o => o.trim() !== '') : undefined,
      correctAnswer: editingQuestion.correctAnswer ?? '',
      explanation: editingQuestion.explanation || '',
      points: Number(editingQuestion.points) || 10,
    });

    setIsEditorOpen(false);
    setEditingQuestion(null);
  };

  const handleGenerateAI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiTopic.trim()) return;

    setIsGenerating(true);
    setAiError('');

    try {
      const res = await fetch('/api/gemini/generate-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: aiTopic,
          count: aiCount,
          difficulty: aiDifficulty,
          type: aiType,
          materialText: aiMaterial,
          fileData: aiFile,
        }),
      });

      const data = await res.json();
      if (data.success && Array.isArray(data.questions)) {
        const mapped: Question[] = data.questions.map((item: any, idx: number) => ({
          id: `ai-q-${Date.now()}-${idx}`,
          category: aiCategory || aiTopic,
          difficulty: aiDifficulty,
          type: aiType,
          text: item.text,
          options: item.options || [],
          correctAnswer: item.correctAnswer,
          explanation: item.explanation || 'Dibuat otomatis oleh AI Gemini.',
          points: item.points || 10,
        }));

        onAddBulkQuestions(mapped);
        setIsAiModalOpen(false);
        setAiTopic('');
      } else {
        setAiError(data.error || 'Gagal menghasilkan soal.');
      }
    } catch (err: any) {
      setAiError(err.message || 'Terjadi kesalahan jaringan.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Manajemen Bank Soal</h2>
          <p className="text-sm text-slate-500">Kelola pertanyaan ujian, pilihan ganda, essay, dan buat soal instan dengan AI Gemini.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsAiModalOpen(true)}
            className="flex items-center space-x-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-md transition-all"
          >
            <Sparkles className="w-4 h-4" />
            <span>Buat Soal dengan AI</span>
          </button>
          <button
            onClick={handleOpenNew}
            className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-md transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Soal Manual</span>
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Cari teks soal atau topik..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <select
            value={selectedCategory}
            onChange={e => setSelectedCategory(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {categories.map(cat => (
              <option key={cat} value={cat}>Kategori: {cat}</option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={selectedDifficulty}
            onChange={e => setSelectedDifficulty(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="All">Semua Tingkat Kesulitan</option>
            <option value="Easy">Mudah (Easy)</option>
            <option value="Medium">Sedang (Medium)</option>
            <option value="Hard">Sulit (Hard)</option>
          </select>
        </div>

        <div>
          <select
            value={selectedType}
            onChange={e => setSelectedType(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="All">Semua Tipe Soal</option>
            <option value="multiple_choice">Pilihan Ganda</option>
            <option value="true_false">Benar / Salah</option>
            <option value="essay">Essay</option>
            <option value="short_answer">Jawaban Singkat</option>
          </select>
        </div>
      </div>

      {/* Question List */}
      <div className="space-y-4">
        {filteredQuestions.length === 0 ? (
          <div className="bg-white p-12 text-center rounded-2xl border border-slate-100">
            <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-medium text-slate-700">Tidak ada soal yang ditemukan</h3>
            <p className="text-sm text-slate-500 mt-1">Coba sesuaikan kata kunci pencarian atau buat soal baru.</p>
          </div>
        ) : (
          filteredQuestions.map((q, index) => (
            <div key={q.id} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 hover:border-slate-200 transition-all flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="space-y-3 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg">
                    #{index + 1}
                  </span>
                  <span className="text-xs font-semibold bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-lg">
                    {q.category}
                  </span>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${
                    q.difficulty === 'Easy' ? 'bg-emerald-50 text-emerald-700' :
                    q.difficulty === 'Medium' ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'
                  }`}>
                    {q.difficulty}
                  </span>
                  <span className="text-xs font-semibold bg-slate-100 text-slate-600 px-2.5 py-1 rounded-lg capitalize">
                    {q.type.replace('_', ' ')}
                  </span>
                  <span className="text-xs font-bold text-slate-500 ml-auto md:ml-0">
                    Bobot: {q.points} Poin
                  </span>
                </div>

                <p className="text-slate-900 font-medium text-base">{q.text}</p>

                {q.type === 'multiple_choice' && q.options && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {q.options.map((opt, i) => (
                      <div
                        key={i}
                        className={`text-xs p-2.5 rounded-xl border ${
                          opt === q.correctAnswer
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-medium'
                            : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        <span className="font-bold mr-2">{String.fromCharCode(65 + i)}.</span> {opt}
                      </div>
                    ))}
                  </div>
                )}

                {q.type === 'true_false' && (
                  <div className="text-xs font-medium text-emerald-700 bg-emerald-50 p-2.5 rounded-xl border border-emerald-200 inline-block">
                    Kunci Jawaban: {q.correctAnswer ? 'Benar (True)' : 'Salah (False)'}
                  </div>
                )}

                {(q.type === 'short_answer' || q.type === 'essay') && (
                  <div className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="font-semibold text-slate-700">Kunci Model Jawaban:</span> {String(q.correctAnswer)}
                  </div>
                )}

                {q.explanation && (
                  <p className="text-xs text-slate-500 italic bg-slate-50/80 p-2.5 rounded-xl border border-slate-100">
                    <strong className="text-slate-700">Pembahasan:</strong> {q.explanation}
                  </p>
                )}
              </div>

              <div className="flex items-center space-x-2 self-end md:self-start">
                <button
                  onClick={() => handleOpenEdit(q)}
                  className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors border border-slate-200"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onDeleteQuestion(q.id)}
                  className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors border border-slate-200"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add / Edit Modal */}
      {isEditorOpen && editingQuestion && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 border border-slate-100">
            <h3 className="text-lg font-bold text-slate-900 mb-4">
              {editingQuestion.id?.startsWith('q-') && questions.some(q => q.id === editingQuestion.id) ? 'Edit Soal' : 'Tambah Soal Baru'}
            </h3>

            <form onSubmit={handleSaveSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
                  <input
                    type="text"
                    required
                    value={editingQuestion.category || ''}
                    onChange={e => setEditingQuestion({ ...editingQuestion, category: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tingkat Kesulitan</label>
                  <select
                    value={editingQuestion.difficulty || 'Medium'}
                    onChange={e => setEditingQuestion({ ...editingQuestion, difficulty: e.target.value as DifficultyLevel })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Easy">Mudah</option>
                    <option value="Medium">Sedang</option>
                    <option value="Hard">Sulit</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tipe Soal</label>
                  <select
                    value={editingQuestion.type || 'multiple_choice'}
                    onChange={e => setEditingQuestion({ ...editingQuestion, type: e.target.value as QuestionType })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="multiple_choice">Pilihan Ganda</option>
                    <option value="true_false">Benar / Salah</option>
                    <option value="essay">Essay</option>
                    <option value="short_answer">Jawaban Singkat</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Pertanyaan</label>
                <textarea
                  required
                  rows={3}
                  value={editingQuestion.text || ''}
                  onChange={e => setEditingQuestion({ ...editingQuestion, text: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Tuliskan pertanyaan di sini..."
                />
              </div>

              {editingQuestion.type === 'multiple_choice' && (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">Pilihan Jawaban (A, B, C, D, E)</label>
                  {editingQuestion.options?.map((opt, idx) => (
                    <div key={idx} className="flex items-center space-x-2">
                      <span className="text-xs font-bold text-slate-500 w-6">{String.fromCharCode(65 + idx)}.</span>
                      <input
                        type="text"
                        value={opt}
                        onChange={e => {
                          const newOpts = [...(editingQuestion.options || [])];
                          newOpts[idx] = e.target.value;
                          setEditingQuestion({ ...editingQuestion, options: newOpts });
                        }}
                        className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder={`Pilihan ${String.fromCharCode(65 + idx)}`}
                      />
                    </div>
                  ))}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mt-2 mb-1">Kunci Jawaban (harus sama persis dengan salah satu pilihan)</label>
                    <input
                      type="text"
                      required
                      value={String(editingQuestion.correctAnswer || '')}
                      onChange={e => setEditingQuestion({ ...editingQuestion, correctAnswer: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="Contoh: useEffect"
                    />
                  </div>
                </div>
              )}

              {editingQuestion.type === 'true_false' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kunci Jawaban Benar/Salah</label>
                  <select
                    value={String(editingQuestion.correctAnswer)}
                    onChange={e => setEditingQuestion({ ...editingQuestion, correctAnswer: e.target.value === 'true' })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="true">Benar (True)</option>
                    <option value="false">Salah (False)</option>
                  </select>
                </div>
              )}

              {(editingQuestion.type === 'short_answer' || editingQuestion.type === 'essay') && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kunci / Model Jawaban</label>
                  <textarea
                    rows={2}
                    value={String(editingQuestion.correctAnswer || '')}
                    onChange={e => setEditingQuestion({ ...editingQuestion, correctAnswer: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="Tuliskan kunci jawaban acuan penilaian..."
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Bobot Poin</label>
                  <input
                    type="number"
                    min={1}
                    value={editingQuestion.points || 10}
                    onChange={e => setEditingQuestion({ ...editingQuestion, points: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Pembahasan (Opsional)</label>
                <textarea
                  rows={2}
                  value={editingQuestion.explanation || ''}
                  onChange={e => setEditingQuestion({ ...editingQuestion, explanation: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Penjelasan pembahasan soal..."
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditorOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-md transition-all"
                >
                  Simpan Soal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AI Generator Modal */}
      {isAiModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-100">
            <div className="flex items-center space-x-3 mb-4">
              <div className="bg-purple-100 p-2.5 rounded-xl text-purple-600">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Buat Soal Instan dengan AI</h3>
                <p className="text-xs text-slate-500">Powered by Gemini AI Assessment Engine</p>
              </div>
            </div>

            {aiError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-xl mb-4">
                {aiError}
              </div>
            )}

            <form onSubmit={handleGenerateAI} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori / Mata Pelajaran</label>
                  <input
                    type="text"
                    required
                    value={aiCategory}
                    onChange={e => setAiCategory(e.target.value)}
                    placeholder="Cth: Pemrograman Web, Jaringan..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Topik Spesifik</label>
                  <input
                    type="text"
                    required
                    value={aiTopic}
                    onChange={e => setAiTopic(e.target.value)}
                    placeholder="Cth: React Hooks, TCP/IP..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Jumlah Soal (Maks. 100)</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={aiCount}
                    onChange={e => setAiCount(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tingkat Kesulitan</label>
                  <select
                    value={aiDifficulty}
                    onChange={e => setAiDifficulty(e.target.value as DifficultyLevel)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="Easy">Mudah</option>
                    <option value="Medium">Sedang</option>
                    <option value="Hard">Sulit</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tipe Soal</label>
                <select
                  value={aiType}
                  onChange={e => setAiType(e.target.value as QuestionType)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  <option value="multiple_choice">Pilihan Ganda</option>
                  <option value="true_false">Benar / Salah</option>
                  <option value="short_answer">Jawaban Singkat</option>
                  <option value="essay">Essay</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Upload File Materi (Infografis, PDF, PPT, JPG, TXT, MD)</label>
                <input
                  type="file"
                  accept=".txt,.md,.pdf,.ppt,.pptx,.jpg,.jpeg,.png"
                  onChange={handleFileUpload}
                  className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100"
                />
                {aiFile && (
                  <p className="text-[11px] text-emerald-600 mt-1">File terpilih: <strong>{aiFile.name}</strong> ✓</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Atau Tempel Teks Materi Dasar</label>
                <textarea
                  rows={3}
                  value={aiMaterial}
                  onChange={e => setAiMaterial(e.target.value)}
                  placeholder="Tempel materi atau bab buku sebagai dasar pembuatan soal oleh AI..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAiModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isGenerating}
                  className="flex items-center space-x-2 px-5 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-300 text-white rounded-xl text-sm font-semibold shadow-md transition-all"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Membuat Soal...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Generate Soal</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

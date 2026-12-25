import React, { useState } from 'react';
import { Question, QuestionType, DifficultyLevel, TrackType, SubtestType } from '../../types';
import { Plus, Sparkles, Search, Filter, Trash2, Edit3, CheckCircle, HelpCircle, BookOpen, Loader2, Layers, FileText, UploadCloud, CheckSquare, Square, AlertTriangle, FileUp, ClipboardPaste, ChevronDown, ChevronUp } from 'lucide-react';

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
  const [selectedSubtest, setSelectedSubtest] = useState('All');

  // View Mode: 'list' or 'grouped'
  const [viewMode, setViewMode] = useState<'list' | 'grouped'>('list');
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    TWK: true,
    TIU: true,
    TKP: true,
    multiple_choice: true,
    true_false: true,
    short_answer: true,
    essay: true,
  });

  // Modals & Editor
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editorTab, setEditorTab] = useState<'single' | 'bulk_paste' | 'bulk_file'>('single');
  const [editingQuestion, setEditingQuestion] = useState<Partial<Question> | null>(null);

  // Bulk Paste / Upload State
  const [bulkText, setBulkText] = useState('');
  const [bulkCategory, setBulkCategory] = useState('SKD CPNS');
  const [bulkTrack, setBulkTrack] = useState<TrackType>('SKD');
  const [bulkSubtest, setBulkSubtest] = useState<SubtestType>('TWK');
  const [bulkFormation, setBulkFormation] = useState('Analis Kebijakan Ahli Pertama');
  const [bulkDifficulty, setBulkDifficulty] = useState<DifficultyLevel>('Medium');
  const [bulkDefaultType, setBulkDefaultType] = useState<QuestionType>('multiple_choice');
  const [bulkDefaultPoints, setBulkDefaultPoints] = useState(5); // CPNS standard points
  const [autoDetectType, setAutoDetectType] = useState(true);
  const [parsedPreviewQuestions, setParsedPreviewQuestions] = useState<Question[]>([]);
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState('');

  // AI Generator Modal
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [aiTopic, setAiTopic] = useState('');
  const [aiCategory, setAiCategory] = useState('SKD CPNS - TWK');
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
    if (file.type.startsWith('text/') || file.name.endsWith('.txt') || file.name.endsWith('.md') || file.name.endsWith('.csv') || file.name.endsWith('.json')) {
      reader.onload = (event) => {
        const text = event.target?.result as string;
        if (text) {
          if (editorTab === 'bulk_file') {
            setBulkText(text);
          } else {
            setAiMaterial(prev => (prev ? prev + '\n\n' + text : text));
          }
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
    const matchesSearch = q.text.toLowerCase().includes(searchQuery.toLowerCase()) || q.category.toLowerCase().includes(searchQuery.toLowerCase()) || (q.formation && q.formation.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = selectedCategory === 'All' || q.category === selectedCategory;
    const matchesDifficulty = selectedDifficulty === 'All' || q.difficulty === selectedDifficulty;
    const matchesType = selectedType === 'All' || q.type === selectedType;
    const matchesSubtest = selectedSubtest === 'All' || q.subtest === selectedSubtest;
    return matchesSearch && matchesCategory && matchesDifficulty && matchesType && matchesSubtest;
  });

  const handleOpenNew = () => {
    setEditorTab('single');
    setBulkText('');
    setParsedPreviewQuestions([]);
    setParseError('');
    setEditingQuestion({
      id: `q-${Date.now()}`,
      category: 'SKD CPNS',
      difficulty: 'Medium',
      type: 'multiple_choice',
      text: '',
      options: ['', '', '', '', ''],
      correctAnswer: '', // Empty by default, not defaulting to option A
      explanation: '',
      points: 5,
      track: 'SKD',
      subtest: 'TWK',
      formation: 'Analis Kebijakan',
      optionScores: [5, 4, 3, 2, 1], // default TKP tiered score
      needsReview: true,
    });
    setIsEditorOpen(true);
  };

  const handleOpenEdit = (q: Question) => {
    setEditorTab('single');
    setEditingQuestion({ ...q, options: q.options ? [...q.options] : ['', '', '', '', ''] });
    setIsEditorOpen(true);
  };

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuestion || !editingQuestion.text || !editingQuestion.category) return;

    if (!editingQuestion.correctAnswer && editingQuestion.type !== 'essay') {
      alert('Mohon tentukan Kunci Jawaban terlebih dahulu sebelum menyimpan soal.');
      return;
    }

    onSaveQuestion({
      id: editingQuestion.id || `q-${Date.now()}`,
      category: editingQuestion.category,
      difficulty: (editingQuestion.difficulty as DifficultyLevel) || 'Medium',
      type: (editingQuestion.type as QuestionType) || 'multiple_choice',
      text: editingQuestion.text,
      options: editingQuestion.type === 'multiple_choice' ? (editingQuestion.options || []).filter(o => o.trim() !== '') : undefined,
      correctAnswer: editingQuestion.correctAnswer ?? '',
      explanation: editingQuestion.explanation || '',
      points: Number(editingQuestion.points) || 5,
      track: editingQuestion.track || 'General',
      subtest: editingQuestion.subtest || 'General',
      formation: editingQuestion.formation || 'Umum',
      optionScores: editingQuestion.optionScores || [5, 4, 3, 2, 1],
      needsReview: false,
    });

    setIsEditorOpen(false);
    setEditingQuestion(null);
  };

  // Robust Bulk Text Parser (Fixing answer key default bug)
  const handleParseBulkText = () => {
    if (!bulkText.trim()) {
      setParseError('Teks atau file kosong. Masukkan teks soal terlebih dahulu.');
      return;
    }

    setIsParsing(true);
    setParseError('');

    try {
      const rawBlocks = bulkText.split(/\n(?=\s*(?:\d+[\.\)]|Soal\s*\d+|Q\s*\d+)\s+)/i);
      const results: Question[] = [];

      rawBlocks.forEach((block, idx) => {
        const trimmed = block.trim();
        if (!trimmed) return;

        const lines = trimmed.split('\n').map(l => l.trim()).filter(Boolean);
        let qText = '';
        const options: string[] = [];
        let correctAnswer: any = '';
        let points = bulkDefaultPoints;
        let qType = bulkDefaultType;
        let explanation = '';
        let needsReview = false;

        let parsingOptions = false;

        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          if (/^(kunci|jawaban|answer|ans|kunci jawaban)[:\s]/i.test(line)) {
            const val = line.replace(/^(kunci|jawaban|answer|ans|kunci jawaban)[:\s]+/i, '').trim();
            correctAnswer = val;
            parsingOptions = false;
            continue;
          }
          if (/^(poin|nilai|bobot|points)[:\s]/i.test(line)) {
            const val = parseInt(line.replace(/^(poin|nilai|bobot|points)[:\s]+/i, '').trim());
            if (!isNaN(val)) points = val;
            continue;
          }
          if (/^(pembahasan|penjelasan|explanation)[:\s]/i.test(line)) {
            explanation = line.replace(/^(pembahasan|penjelasan|explanation)[:\s]+/i, '').trim();
            continue;
          }
          const optMatch = line.match(/^([A-Ea-e])[\.\)]\s+(.*)$/);
          if (optMatch) {
            parsingOptions = true;
            options.push(optMatch[2].trim());
            continue;
          }

          if (!parsingOptions) {
            const cleanLine = line.replace(/^(?:\d+[\.\)]|Soal\s*\d+|Q\s*\d+)\s*/i, '');
            qText = qText ? qText + ' ' + cleanLine : cleanLine;
          } else {
            if (options.length > 0) {
              options[options.length - 1] += ' ' + line;
            }
          }
        }

        if (autoDetectType) {
          if (options.length >= 2) {
            qType = 'multiple_choice';
          } else if (/benar|salah|true|false/i.test(qText) || /benar|salah|true|false/i.test(String(correctAnswer))) {
            qType = 'true_false';
          } else if (qText.length > 150 || options.length === 0) {
            qType = 'essay';
          } else {
            qType = 'short_answer';
          }
        }

        if (qType === 'multiple_choice' && options.length > 0) {
          const upperAns = String(correctAnswer).trim().toUpperCase();
          if (['A', 'B', 'C', 'D', 'E'].includes(upperAns)) {
            const optIdx = upperAns.charCodeAt(0) - 65;
            if (options[optIdx]) {
              correctAnswer = options[optIdx];
            }
          } else if (!options.includes(String(correctAnswer))) {
            const matched = options.find(o => o.toLowerCase().includes(String(correctAnswer).toLowerCase()));
            if (matched) correctAnswer = matched;
          }
        }

        if (qType === 'true_false') {
          const lower = String(correctAnswer).toLowerCase();
          correctAnswer = lower.includes('benar') || lower.includes('true') || lower === 'b' || lower === 't';
        }

        // If correct answer is missing, do not default to A. Mark needsReview = true and leave empty.
        if (!correctAnswer && qType !== 'essay') {
          needsReview = true;
          correctAnswer = '';
        }

        results.push({
          id: `bulk-${Date.now()}-${idx}`,
          category: bulkCategory || 'SKD CPNS',
          difficulty: bulkDifficulty,
          type: qType,
          text: qText || `Soal ${idx + 1}`,
          options: qType === 'multiple_choice' ? (options.length > 0 ? options : ['Opsi 1', 'Opsi 2', 'Opsi 3', 'Opsi 4']) : undefined,
          correctAnswer,
          explanation: explanation || 'Dibuat via parser bulk.',
          points,
          track: bulkTrack,
          subtest: bulkSubtest,
          formation: bulkFormation,
          optionScores: [5, 4, 3, 2, 1],
          needsReview,
        });
      });

      setParsedPreviewQuestions(results);
      if (results.length === 0) {
        setParseError('Tidak ada soal yang berhasil diparsing. Pastikan format penomoran (1., 2.) sudah sesuai.');
      }
    } catch (err: any) {
      setParseError('Gagal memparsing teks: ' + err.message);
    } finally {
      setIsParsing(false);
    }
  };

  const handleSaveBulkParsed = () => {
    if (parsedPreviewQuestions.length === 0) return;
    const hasUnresolved = parsedPreviewQuestions.some(q => q.needsReview || (!q.correctAnswer && q.type !== 'essay'));
    if (hasUnresolved) {
      if (!window.confirm('Beberapa soal masih belum memiliki Kunci Jawaban. Tetap ingin menyimpan? Soal tanpa kunci tidak akan memiliki nilai kunci benar.')) {
        return;
      }
    }
    onAddBulkQuestions(parsedPreviewQuestions);
    setIsEditorOpen(false);
    setBulkText('');
    setParsedPreviewQuestions([]);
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
          points: item.points || 5,
          track: 'SKD',
          subtest: 'TWK',
          formation: 'Analis Kebijakan',
          optionScores: [5, 4, 3, 2, 1],
          needsReview: false,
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

  // Grouped by Subtest or Type
  const subtestsList: SubtestType[] = ['TWK', 'TIU', 'TKP', 'Professional', 'General'];
  const groupedBySubtest = subtestsList.map(subtest => ({
    subtest,
    title: `Subtes ${subtest} (${subtest === 'TWK' ? 'Tes Wawasan Kebangsaan' : subtest === 'TIU' ? 'Tes Inteligensi Umum' : subtest === 'TKP' ? 'Tes Karakteristik Pribadi' : 'Kompetensi Bidang'})`,
    questions: filteredQuestions.filter(q => q.subtest === subtest || (!q.subtest && subtest === 'General')),
  })).filter(g => g.questions.length > 0);

  return (
    <div className="space-y-6">
      
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Manajemen Bank Soal & Simulasi CPNS CAT</h2>
          <p className="text-sm text-slate-500">Kelola soal SKD (TWK, TIU, TKP), SKB, input massal, dan generator AI Gemini.</p>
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
            <span>Tambah / Import Soal</span>
          </button>
        </div>
      </div>

      {/* Filters, Search & View Toggle */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Cari teks soal atau formasi..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <select
              value={selectedSubtest}
              onChange={e => setSelectedSubtest(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="All">Semua Subtes (TWK/TIU/TKP)</option>
              <option value="TWK">TWK (Wawasan Kebangsaan)</option>
              <option value="TIU">TIU (Inteligensi Umum)</option>
              <option value="TKP">TKP (Karakteristik Pribadi)</option>
              <option value="Professional">SKB / Bidang Professional</option>
            </select>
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
              <option value="Easy">Mudah</option>
              <option value="Medium">Sedang</option>
              <option value="Hard">Sulit</option>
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

        {/* View Mode Toggle Bar */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <div className="text-xs text-slate-500 font-medium">
            Menampilkan <strong>{filteredQuestions.length}</strong> dari {questions.length} soal total.
          </div>
          <div className="flex items-center space-x-2 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'list' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Daftar Terpisah (List)
            </button>
            <button
              onClick={() => setViewMode('grouped')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center space-x-1.5 ${
                viewMode === 'grouped' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Kelompokkan per Subtes CPNS</span>
            </button>
          </div>
        </div>
      </div>

      {/* Question List: List vs Grouped */}
      {viewMode === 'list' ? (
        <div className="space-y-4">
          {filteredQuestions.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-2xl border border-slate-100">
              <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-medium text-slate-700">Tidak ada soal yang ditemukan</h3>
              <p className="text-sm text-slate-500 mt-1">Coba sesuaikan filter atau buat soal baru.</p>
            </div>
          ) : (
            filteredQuestions.map((q, index) => (
              <div key={q.id} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 hover:border-slate-200 transition-all flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="space-y-3 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg">
                      #{index + 1}
                    </span>
                    {q.subtest && (
                      <span className="text-xs font-bold bg-indigo-100 text-indigo-800 px-2.5 py-1 rounded-lg">
                        Subtes: {q.subtest}
                      </span>
                    )}
                    {q.formation && (
                      <span className="text-xs font-semibold bg-purple-50 text-purple-700 px-2.5 py-1 rounded-lg">
                        Formasi: {q.formation}
                      </span>
                    )}
                    <span className="text-xs font-semibold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg">
                      {q.category}
                    </span>
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${
                      q.difficulty === 'Easy' ? 'bg-emerald-50 text-emerald-700' :
                      q.difficulty === 'Medium' ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'
                    }`}>
                      {q.difficulty}
                    </span>
                    <span className="text-xs font-bold text-slate-500 ml-auto md:ml-0">
                      Bobot: {q.points} Poin
                    </span>
                    {(!q.correctAnswer && q.type !== 'essay') && (
                      <span className="text-xs font-bold bg-rose-100 text-rose-700 px-2 py-0.5 rounded animate-pulse">
                        ⚠️ Belum ada Kunci
                      </span>
                    )}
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
                          {q.subtest === 'TKP' && q.optionScores && q.optionScores[i] !== undefined && (
                            <span className="float-right text-[10px] bg-indigo-100 text-indigo-800 px-1.5 py-0.5 rounded font-bold">
                              Poin: {q.optionScores[i]}
                            </span>
                          )}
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
                      <span className="font-semibold text-slate-700">Kunci Model Jawaban:</span> {String(q.correctAnswer || '(Belum diset)')}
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
      ) : (
        /* Grouped by Subtest View */
        <div className="space-y-6">
          {groupedBySubtest.map(group => {
            const totalGroupPoints = group.questions.reduce((acc, q) => acc + q.points, 0);

            return (
              <div key={group.subtest} className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="p-5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <span className="text-xs font-bold px-3 py-1 rounded-xl bg-indigo-100 text-indigo-800 border border-indigo-200">
                      {group.subtest}
                    </span>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{group.title}</h4>
                      <p className="text-xs text-slate-500">{group.questions.length} Soal | Total: {totalGroupPoints} Poin</p>
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-slate-100">
                  {group.questions.map((q, qIdx) => (
                    <div key={q.id} className="p-6 hover:bg-slate-50/50 transition-all flex flex-col md:flex-row md:items-start justify-between gap-4">
                      <div className="space-y-3 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg">
                            #{qIdx + 1}
                          </span>
                          <span className="text-xs font-semibold bg-purple-50 text-purple-700 px-2.5 py-1 rounded-lg">
                            {q.formation || 'Umum'}
                          </span>
                          <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${
                            q.difficulty === 'Easy' ? 'bg-emerald-50 text-emerald-700' :
                            q.difficulty === 'Medium' ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'
                          }`}>
                            {q.difficulty}
                          </span>
                          <span className="text-xs font-bold text-slate-500 ml-auto md:ml-0">
                            Bobot: {q.points} Poin
                          </span>
                          {(!q.correctAnswer && q.type !== 'essay') && (
                            <span className="text-xs font-bold bg-rose-100 text-rose-700 px-2 py-0.5 rounded animate-pulse">
                              ⚠️ Belum ada Kunci
                            </span>
                          )}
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
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit / Bulk Modal with Tabs */}
      {isEditorOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto p-6 border border-slate-100 flex flex-col">
            
            {/* Modal Tabs Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
              <div className="flex items-center space-x-2 bg-slate-100 p-1 rounded-xl">
                <button
                  onClick={() => { setEditorTab('single'); handleOpenNew(); }}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                    editorTab === 'single' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Tambah Satuan (1 Soal)
                </button>
                <button
                  onClick={() => setEditorTab('bulk_paste')}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all flex items-center space-x-1.5 ${
                    editorTab === 'bulk_paste' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  <span>Paste Massal CPNS</span>
                </button>
                <button
                  onClick={() => setEditorTab('bulk_file')}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all flex items-center space-x-1.5 ${
                    editorTab === 'bulk_file' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileUp className="w-3.5 h-3.5" />
                  <span>Upload File (.txt, .json)</span>
                </button>
              </div>
              <button
                onClick={() => setIsEditorOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold px-2 py-1"
              >
                ✕
              </button>
            </div>

            {/* TAB 1: SINGLE QUESTION EDITOR */}
            {editorTab === 'single' && editingQuestion && (
              <form onSubmit={handleSaveSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Subtes CPNS / Kategori</label>
                    <select
                      value={editingQuestion.subtest || 'TWK'}
                      onChange={e => setEditingQuestion({ ...editingQuestion, subtest: e.target.value as SubtestType, category: `SKD - ${e.target.value}` })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                    >
                      <option value="TWK">TWK (Wawasan Kebangsaan)</option>
                      <option value="TIU">TIU (Inteligensi Umum)</option>
                      <option value="TKP">TKP (Karakteristik Pribadi)</option>
                      <option value="Professional">SKB Bidang</option>
                      <option value="General">Umum / Lainnya</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Formasi / Jabatan</label>
                    <input
                      type="text"
                      value={editingQuestion.formation || 'Analis Kebijakan'}
                      onChange={e => setEditingQuestion({ ...editingQuestion, formation: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                      placeholder="Cth: Analis Hukum"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Tingkat Kesulitan</label>
                    <select
                      value={editingQuestion.difficulty || 'Medium'}
                      onChange={e => setEditingQuestion({ ...editingQuestion, difficulty: e.target.value as DifficultyLevel })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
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
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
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
                    placeholder="Tuliskan pertanyaan ujian di sini..."
                  />
                </div>

                {editingQuestion.type === 'multiple_choice' && (
                  <div className="space-y-3">
                    <label className="block text-xs font-semibold text-slate-700">Pilihan Jawaban (A, B, C, D, E) & Bobot Poin</label>
                    {editingQuestion.options?.map((opt, idx) => (
                      <div key={idx} className="flex items-center space-x-3 bg-slate-50 p-2 rounded-xl border border-slate-200">
                        <span className="text-xs font-bold text-slate-600 w-6">{String.fromCharCode(65 + idx)}.</span>
                        <input
                          type="text"
                          value={opt}
                          onChange={e => {
                            const newOpts = [...(editingQuestion.options || [])];
                            newOpts[idx] = e.target.value;
                            setEditingQuestion({ ...editingQuestion, options: newOpts });
                          }}
                          className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm"
                          placeholder={`Pilihan ${String.fromCharCode(65 + idx)}`}
                        />
                        {editingQuestion.subtest === 'TKP' ? (
                          <div className="flex items-center space-x-1">
                            <span className="text-[10px] text-slate-500 font-semibold">Skor (1-5):</span>
                            <input
                              type="number"
                              min={1}
                              max={5}
                              value={editingQuestion.optionScores?.[idx] || (5 - idx)}
                              onChange={e => {
                                const newScores = [...(editingQuestion.optionScores || [5, 4, 3, 2, 1])];
                                newScores[idx] = Number(e.target.value);
                                setEditingQuestion({ ...editingQuestion, optionScores: newScores });
                              }}
                              className="w-14 px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-center"
                            />
                          </div>
                        ) : null}
                      </div>
                    ))}

                    {editingQuestion.subtest !== 'TKP' ? (
                      <div className="pt-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Kunci Jawaban Benar (Pilih dari opsi di atas)</label>
                        <select
                          value={String(editingQuestion.correctAnswer || '')}
                          onChange={e => setEditingQuestion({ ...editingQuestion, correctAnswer: e.target.value })}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-emerald-700"
                        >
                          <option value="">-- Pilih Kunci Jawaban --</option>
                          {editingQuestion.options?.map((opt, i) => (
                            <option key={i} value={opt}>
                              {String.fromCharCode(65 + i)}. {opt ? opt.slice(0, 60) : `(Opsi ${i+1} kosong)`}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <p className="text-xs text-indigo-600 bg-indigo-50 p-2.5 rounded-xl border border-indigo-200">
                        ℹ️ Soal TKP menggunakan sistem bobot bertingkat 1 sampai 5 poin per opsi jawaban.
                      </p>
                    )}
                  </div>
                )}

                {editingQuestion.type === 'true_false' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Kunci Jawaban Benar/Salah</label>
                    <select
                      value={String(editingQuestion.correctAnswer)}
                      onChange={e => setEditingQuestion({ ...editingQuestion, correctAnswer: e.target.value === 'true' })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                    >
                      <option value="">-- Pilih Kunci --</option>
                      <option value="true">Benar (True)</option>
                      <option value="false">Salah (False)</option>
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Bobot Poin Soal (Default TWK/TIU: 5)</label>
                    <input
                      type="number"
                      min={1}
                      value={editingQuestion.points || 5}
                      onChange={e => setEditingQuestion({ ...editingQuestion, points: Number(e.target.value) })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Pembahasan / Pembahasan CAT</label>
                  <textarea
                    rows={2}
                    value={editingQuestion.explanation || ''}
                    onChange={e => setEditingQuestion({ ...editingQuestion, explanation: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                    placeholder="Penjelasan pembahasan soal..."
                  />
                </div>

                <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsEditorOpen(false)}
                    className="px-4 py-2 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-md"
                  >
                    Simpan Soal
                  </button>
                </div>
              </form>
            )}

            {/* TAB 2 & 3: BULK PASTE / FILE UPLOAD */}
            {(editorTab === 'bulk_paste' || editorTab === 'bulk_file') && (
              <div className="space-y-6">
                {parseError && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-xl flex items-center space-x-2">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                    <span>{parseError}</span>
                  </div>
                )}

                {/* Bulk Configuration Settings */}
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Subtes CPNS</label>
                    <select
                      value={bulkSubtest}
                      onChange={e => setBulkSubtest(e.target.value as SubtestType)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm"
                    >
                      <option value="TWK">TWK</option>
                      <option value="TIU">TIU</option>
                      <option value="TKP">TKP</option>
                      <option value="Professional">SKB Bidang</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Formasi / Jabatan</label>
                    <input
                      type="text"
                      value={bulkFormation}
                      onChange={e => setBulkFormation(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Bobot Poin Per Soal</label>
                    <input
                      type="number"
                      min={1}
                      value={bulkDefaultPoints}
                      onChange={e => setBulkDefaultPoints(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm"
                    />
                  </div>
                  <div className="flex items-center pt-5">
                    <label className="flex items-center space-x-2 cursor-pointer text-xs font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={autoDetectType}
                        onChange={e => setAutoDetectType(e.target.checked)}
                        className="w-4 h-4 text-indigo-600 rounded border-slate-300"
                      />
                      <span>Deteksi Otomatis Tipe Soal</span>
                    </label>
                  </div>
                </div>

                {editorTab === 'bulk_file' ? (
                  <div className="border-2 border-dashed border-slate-300 rounded-2xl p-8 text-center bg-slate-50 space-y-3">
                    <UploadCloud className="w-10 h-10 text-indigo-500 mx-auto" />
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Pilih File Teks atau JSON Soal</h4>
                      <p className="text-xs text-slate-500">Mendukung file .txt, .json</p>
                    </div>
                    <label className="cursor-pointer inline-flex items-center px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow">
                      <span>Browse File</span>
                      <input
                        type="file"
                        accept=".txt,.json,.md,.csv"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                ) : null}

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700">Paste Banyak Soal (Textarea)</label>
                    <button
                      type="button"
                      onClick={() => setBulkText(`1. Pancasila sebagai dasar negara disahkan pada tanggal?
A. 1 Juni 1945
B. 18 Agustus 1945
C. 17 Agustus 1945
D. 29 Mei 1945
Kunci: 18 Agustus 1945
Poin: 5

2. Nilai kebangsaan yang terkandung dalam pembukaan UUD 1945 adalah?
A. Egoisme
B. Patriotisme
C. Individualisme
D. Apatisme
Kunci: B
Poin: 5`)}
                      className="text-[11px] text-indigo-600 hover:underline font-semibold"
                    >
                      Muat Contoh Format Soal CPNS ✓
                    </button>
                  </div>
                  <textarea
                    rows={8}
                    value={bulkText}
                    onChange={e => setBulkText(e.target.value)}
                    placeholder={`Tempel soal di sini:\n1. Pertanyaan?\nA. Opsi A\nB. Opsi B\nC. Opsi C\nD. Opsi D\nKunci: B\nPoin: 5`}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleParseBulkText}
                    disabled={isParsing}
                    className="flex items-center space-x-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow"
                  >
                    {isParsing && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Parse / Pratinjau Soal ({parsedPreviewQuestions.length} Terdeteksi)</span>
                  </button>
                </div>

                {/* Preview Table with Inline Answer Key Dropdowns */}
                {parsedPreviewQuestions.length > 0 && (
                  <div className="space-y-4 pt-4 border-t border-slate-100">
                    <h4 className="text-sm font-bold text-slate-900">Pratinjau Hasil Parsing & Atur Kunci Jawaban</h4>
                    <div className="max-h-72 overflow-y-auto space-y-3 border border-slate-200 rounded-xl p-3 bg-slate-50">
                      {parsedPreviewQuestions.map((pq, pIdx) => (
                        <div key={pq.id} className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
                          <span className="font-bold text-slate-500">#{pIdx + 1}</span>
                          <div className="flex-1 space-y-1">
                            <p className="font-medium text-slate-900">{pq.text}</p>
                            <div className="flex flex-wrap items-center gap-3 text-slate-500">
                              <span>Subtes: <strong>{pq.subtest}</strong></span>
                              <span>Poin: <strong>{pq.points}</strong></span>
                            </div>
                          </div>

                          <div className="flex items-center space-x-2">
                            <div>
                              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Kunci Jawaban:</label>
                              <select
                                value={String(pq.correctAnswer)}
                                onChange={e => {
                                  const updated = [...parsedPreviewQuestions];
                                  updated[pIdx].correctAnswer = e.target.value;
                                  updated[pIdx].needsReview = false;
                                  setParsedPreviewQuestions(updated);
                                }}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                                  !pq.correctAnswer ? 'bg-rose-50 border-rose-300 text-rose-700 font-bold' : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                }`}
                              >
                                <option value="">⚠️ Belum ada Kunci</option>
                                {pq.options?.map((opt, oIdx) => (
                                  <option key={oIdx} value={opt}>
                                    {String.fromCharCode(65 + oIdx)}. {opt.slice(0, 30)}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <button
                              type="button"
                              onClick={() => setParsedPreviewQuestions(prev => prev.filter((_, i) => i !== pIdx))}
                              className="text-slate-400 hover:text-rose-600 p-2"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex justify-end space-x-3">
                      <button
                        type="button"
                        onClick={() => setIsEditorOpen(false)}
                        className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveBulkParsed}
                        className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow"
                      >
                        Simpan {parsedPreviewQuestions.length} Soal ke Bank Soal
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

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
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori / Topik</label>
                  <input
                    type="text"
                    required
                    value={aiCategory}
                    onChange={e => setAiCategory(e.target.value)}
                    placeholder="Cth: SKD TWK, Pancasila..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Topik Spesifik</label>
                  <input
                    type="text"
                    required
                    value={aiTopic}
                    onChange={e => setAiTopic(e.target.value)}
                    placeholder="Cth: Sejarah Nasional Indonesia..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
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
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tingkat Kesulitan</label>
                  <select
                    value={aiDifficulty}
                    onChange={e => setAiDifficulty(e.target.value as DifficultyLevel)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  >
                    <option value="Easy">Mudah</option>
                    <option value="Medium">Sedang</option>
                    <option value="Hard">Sulit</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAiModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isGenerating}
                  className="flex items-center space-x-2 px-5 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-300 text-white rounded-xl text-sm font-semibold shadow-md"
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

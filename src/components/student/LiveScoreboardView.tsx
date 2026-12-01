import React, { useState } from 'react';
import { ExamAttempt, Exam } from '../../types';
import { Trophy, Award, BarChart2, CheckCircle2, Search, Medal, Users } from 'lucide-react';

interface LiveScoreboardViewProps {
  attempts: ExamAttempt[];
  exams: Exam[];
}

export const LiveScoreboardView: React.FC<LiveScoreboardViewProps> = ({ attempts, exams }) => {
  const [selectedExamId, setSelectedExamId] = useState<string>(exams[0]?.id || '');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredAttempts = attempts
    .filter(a => !selectedExamId || a.examId === selectedExamId)
    .sort((a, b) => b.percentage - a.percentage);

  return (
    <div className="space-y-6">
      
      {/* Header & Filter */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
            <Trophy className="w-5 h-5 text-amber-500" />
            <span>Hasil Ujian Live & Peringkat (Live Scoreboard)</span>
          </h2>
          <p className="text-sm text-slate-500">Saksikan peringkat dan hasil perolehan nilai peserta secara real-time.</p>
        </div>

        <div className="flex items-center space-x-3">
          <select
            value={selectedExamId}
            onChange={e => setSelectedExamId(e.target.value)}
            className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {exams.map(ex => (
              <option key={ex.id} value={ex.id}>Ujian: {ex.title}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Top 3 Podiums */}
      {filteredAttempts.length >= 3 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[filteredAttempts[1], filteredAttempts[0], filteredAttempts[2]].map((att, idx) => {
            const rank = idx === 0 ? 2 : idx === 1 ? 1 : 3;
            if (!att) return null;

            return (
              <div
                key={att.id}
                className={`bg-white p-6 rounded-2xl shadow-sm border text-center space-y-3 relative overflow-hidden ${
                  rank === 1 ? 'border-amber-300 bg-gradient-to-b from-amber-50/50 to-white ring-2 ring-amber-400' : 'border-slate-100'
                }`}
              >
                <div className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center font-bold text-lg shadow ${
                  rank === 1 ? 'bg-amber-500 text-white' : rank === 2 ? 'bg-slate-300 text-slate-800' : 'bg-amber-700 text-white'
                }`}>
                  #{rank}
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-base">{att.studentName}</h4>
                  <p className="text-xs text-slate-500">{att.studentEmail}</p>
                </div>
                <div className="text-2xl font-extrabold text-indigo-600">{att.percentage}%</div>
                <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full inline-block ${
                  att.passed ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                }`}>
                  {att.passed ? 'Lulus' : 'Remedial'}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Full Leaderboard Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-base">Peringkat Lengkap Peserta</h3>
          <div className="relative w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Cari nama peserta..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs font-semibold uppercase tracking-wider border-b border-slate-100">
                <th className="p-4 w-16 text-center">Rank</th>
                <th className="p-4">Peserta</th>
                <th className="p-4">Waktu Kumpul</th>
                <th className="p-4">Skor</th>
                <th className="p-4">Persentase</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredAttempts
                .filter(a => a.studentName.toLowerCase().includes(searchQuery.toLowerCase()))
                .map((att, idx) => (
                  <tr key={att.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-4 text-center font-bold text-slate-700">
                      #{idx + 1}
                    </td>
                    <td className="p-4">
                      <div className="font-bold text-slate-900">{att.studentName}</div>
                      <div className="text-xs text-slate-500">{att.studentEmail}</div>
                    </td>
                    <td className="p-4 text-xs text-slate-600">
                      {att.submitTime ? new Date(att.submitTime).toLocaleTimeString() : 'Belum Kumpul'}
                    </td>
                    <td className="p-4 font-semibold text-slate-800">
                      {att.score} / {att.maxScore}
                    </td>
                    <td className="p-4 font-bold text-indigo-600">
                      {att.percentage}%
                    </td>
                    <td className="p-4">
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg inline-block ${
                        att.passed ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                      }`}>
                        {att.passed ? 'Lulus' : 'Remedial'}
                      </span>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

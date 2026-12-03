import React, { useMemo, useState } from 'react';
import { FileText, Printer } from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import {
  computeWeightedScore,
  scoreToGradePoints,
  scoreToLetterGrade,
} from '../utils/academic';
import { Modal } from './Modal';

export function GradesView() {
  const { db, upsertGrade } = useSchool();
  const [selectedClassId, setSelectedClassId] = useState(db.classes[0]?.id ?? 'cls-1');
  const [reportStudentId, setReportStudentId] = useState<string | null>(null);

  const selectedClass = db.classes.find((c) => c.id === selectedClassId) ?? db.classes[0];
  const classTeacher = db.faculty.find((f) => f.id === selectedClass?.teacherId);

  const cohortStudents = useMemo(() => {
    if (!selectedClass) return [];
    return db.students.filter(
      (s) => s.gradeLevel === selectedClass.gradeLevel && s.status !== 'Graduated',
    );
  }, [db.students, selectedClass]);

  const handleScoreChange = (
    studentId: string,
    field: 'homeworkScore' | 'midtermScore' | 'finalScore',
    rawVal: string,
  ) => {
    const num = Math.max(0, Math.min(100, Number(rawVal) || 0));
    const existing = db.grades.find(
      (g) => g.studentId === studentId && g.classId === selectedClassId,
    );
    upsertGrade({
      id: existing?.id,
      studentId,
      classId: selectedClassId,
      term: 'Fall 2026',
      homeworkScore: field === 'homeworkScore' ? num : existing?.homeworkScore ?? 85,
      midtermScore: field === 'midtermScore' ? num : existing?.midtermScore ?? 85,
      finalScore: field === 'finalScore' ? num : existing?.finalScore ?? 85,
      remarks: existing?.remarks ?? '',
    });
  };

  const handleRemarksChange = (studentId: string, remarks: string) => {
    const existing = db.grades.find(
      (g) => g.studentId === studentId && g.classId === selectedClassId,
    );
    upsertGrade({
      id: existing?.id,
      studentId,
      classId: selectedClassId,
      term: 'Fall 2026',
      homeworkScore: existing?.homeworkScore ?? 85,
      midtermScore: existing?.midtermScore ?? 85,
      finalScore: existing?.finalScore ?? 85,
      remarks,
    });
  };

  const reportStudent = db.students.find((s) => s.id === reportStudentId) ?? null;
  const reportGrades = useMemo(() => {
    if (!reportStudent) return [];
    return db.grades.filter((g) => g.studentId === reportStudent.id);
  }, [db.grades, reportStudent]);

  const reportGpa = useMemo(() => {
    if (reportGrades.length === 0) return '—';
    const pts = reportGrades.reduce(
      (sum, g) => sum + scoreToGradePoints(computeWeightedScore(g)),
      0,
    );
    return (pts / reportGrades.length).toFixed(2);
  }, [reportGrades]);

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <select
            aria-label="Select course for gradebook"
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="w-full max-w-md px-3 py-2 text-sm font-medium text-slate-900 bg-[#FFFEFA] border border-[#DDD7C8] rounded-lg focus:outline-none focus:border-[#163229]"
          >
            {db.classes.map((cls) => (
              <option key={cls.id} value={cls.id}>
                {cls.courseCode} · {cls.subjectName} (Grade {cls.gradeLevel})
              </option>
            ))}
          </select>
          <div className="text-xs text-slate-500">
            Instructor: <span className="font-medium text-slate-800">{classTeacher?.name ?? 'TBD'}</span> · Weights: 30% HW / 30% Mid / 40% Final
          </div>
        </div>
      </div>

      {/* Gradebook Matrix */}
      <div className="bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E6E1D5] bg-[#FAF8F3] text-xs font-medium text-slate-500">
                <th className="py-3 px-5">Student</th>
                <th className="py-3 px-3 text-right">Homework (30%)</th>
                <th className="py-3 px-3 text-right">Midterm (30%)</th>
                <th className="py-3 px-3 text-right">Final (40%)</th>
                <th className="py-3 px-4 text-right">Weighted</th>
                <th className="py-3 px-4 text-center">Letter</th>
                <th className="py-3 px-4">Instructor Remarks</th>
                <th className="py-3 px-5 text-right">Transcript</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE4] text-sm">
              {cohortStudents.map((stu) => {
                const entry = db.grades.find(
                  (g) => g.studentId === stu.id && g.classId === selectedClassId,
                );
                const hw = entry?.homeworkScore ?? 85;
                const mid = entry?.midtermScore ?? 85;
                const fin = entry?.finalScore ?? 85;
                const weighted = computeWeightedScore({
                  homeworkScore: hw,
                  midtermScore: mid,
                  finalScore: fin,
                });
                const letter = scoreToLetterGrade(weighted);

                return (
                  <tr key={stu.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5">
                      <div className="font-medium text-slate-900">
                        {stu.firstName} {stu.lastName}
                      </div>
                      <div className="text-xs font-mono text-slate-500">{stu.studentCode}</div>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={hw}
                        aria-label={`Homework score for ${stu.firstName} ${stu.lastName}`}
                        onChange={(e) => handleScoreChange(stu.id, 'homeworkScore', e.target.value)}
                        className="w-16 px-2 py-1 text-right text-xs font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-[#163229]"
                      />
                    </td>
                    <td className="py-3 px-3 text-right">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={mid}
                        aria-label={`Midterm score for ${stu.firstName} ${stu.lastName}`}
                        onChange={(e) => handleScoreChange(stu.id, 'midtermScore', e.target.value)}
                        className="w-16 px-2 py-1 text-right text-xs font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-[#163229]"
                      />
                    </td>
                    <td className="py-3 px-3 text-right">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={fin}
                        aria-label={`Final score for ${stu.firstName} ${stu.lastName}`}
                        onChange={(e) => handleScoreChange(stu.id, 'finalScore', e.target.value)}
                        className="w-16 px-2 py-1 text-right text-xs font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-[#163229]"
                      />
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      {weighted.toFixed(1)}%
                    </td>
                    <td
                      className={`py-3 px-4 text-center font-mono text-xs font-bold ${
                        weighted >= 90
                          ? 'text-emerald-700'
                          : weighted >= 75
                          ? 'text-slate-900'
                          : 'text-red-700'
                      }`}
                    >
                      {letter}
                    </td>
                    <td className="py-3 px-4 min-w-[210px]">
                      <input
                        type="text"
                        value={entry?.remarks ?? ''}
                        placeholder="Add evaluation note..."
                        aria-label={`Remarks for ${stu.firstName} ${stu.lastName}`}
                        onChange={(e) => handleRemarksChange(stu.id, e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-md focus:outline-none focus:border-[#163229]"
                      />
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setReportStudentId(stu.id)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#163229] hover:bg-[#EFECE4] rounded-md transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Report Card</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Printable Report Card Modal */}
      <Modal
        open={reportStudent !== null}
        title="Official Term Report Card"
        subtitle="Commander Public School · Fall Term 2026 Academic Transcript"
        onClose={() => setReportStudentId(null)}
        maxWidthClass="max-w-2xl"
      >
        {reportStudent && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h3 className="text-lg font-bold text-slate-900 font-display">
                  {reportStudent.firstName} {reportStudent.lastName}
                </h3>
                <div className="text-xs text-slate-500 mt-0.5 font-mono">
                  {reportStudent.studentCode} · Grade {reportStudent.gradeLevel} · Section {reportStudent.section}
                </div>
              </div>
              <div className="sm:text-right">
                <div className="text-xs text-slate-500">Term GPA (4.0 Scale)</div>
                <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                  {reportGpa}
                </div>
              </div>
            </div>

            {reportGrades.length === 0 ? (
              <p className="text-sm text-slate-500">No graded coursework recorded for this term.</p>
            ) : (
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 px-3">Course</th>
                      <th className="py-2.5 px-3 text-right">HW</th>
                      <th className="py-2.5 px-3 text-right">Mid</th>
                      <th className="py-2.5 px-3 text-right">Final</th>
                      <th className="py-2.5 px-3 text-right">Score</th>
                      <th className="py-2.5 px-3 text-center">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE4]">
                    {reportGrades.map((entry) => {
                      const cls = db.classes.find((c) => c.id === entry.classId);
                      const weighted = computeWeightedScore(entry);
                      return (
                        <tr key={entry.id}>
                          <td className="py-2.5 px-3">
                            <div className="font-medium text-slate-900">
                              {cls ? `${cls.courseCode} · ${cls.subjectName}` : entry.classId}
                            </div>
                            {entry.remarks && (
                              <div className="text-[11px] text-slate-500 mt-0.5">{entry.remarks}</div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                            {entry.homeworkScore}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                            {entry.midtermScore}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                            {entry.finalScore}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums">
                            {weighted.toFixed(1)}%
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-900">
                            {scoreToLetterGrade(weighted)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-slate-200 no-print">
              <span className="text-xs text-slate-500">
                Certified by Office of the Registrar · Oakwood Academy
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#163229] hover:bg-[#0F231D] rounded-lg"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Report Card</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

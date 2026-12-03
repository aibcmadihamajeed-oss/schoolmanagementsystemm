import React, { useMemo, useState } from 'react';
import { CheckCheck, Download } from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { AttendanceStatus } from '../types/school';
import { TODAY_ISO, exportToCsv } from '../utils/academic';

const STATUS_OPTIONS: AttendanceStatus[] = ['Present', 'Late', 'Absent', 'Excused'];

export function AttendanceView() {
  const { db, setAttendance, markClassAllPresent } = useSchool();
  const [selectedClassId, setSelectedClassId] = useState(db.classes[0]?.id ?? 'cls-1');
  const [selectedDate, setSelectedDate] = useState(TODAY_ISO);

  const selectedClass = db.classes.find((c) => c.id === selectedClassId) ?? db.classes[0];

  const classStudents = useMemo(() => {
    if (!selectedClass) return [];
    return db.students.filter(
      (s) => s.gradeLevel === selectedClass.gradeLevel && s.status !== 'Graduated',
    );
  }, [db.students, selectedClass]);

  const recordMap = useMemo(() => {
    const map = new Map<string, { status: AttendanceStatus; note?: string }>();
    for (const rec of db.attendance) {
      if (rec.date === selectedDate && rec.classId === selectedClassId) {
        map.set(rec.studentId, { status: rec.status, note: rec.note });
      }
    }
    return map;
  }, [db.attendance, selectedDate, selectedClassId]);

  const summary = useMemo(() => {
    const counts = { Present: 0, Late: 0, Absent: 0, Excused: 0, Unmarked: 0 };
    for (const stu of classStudents) {
      const rec = recordMap.get(stu.id);
      if (!rec) {
        counts.Unmarked += 1;
      } else {
        counts[rec.status] += 1;
      }
    }
    return counts;
  }, [classStudents, recordMap]);

  const handleExport = () => {
    if (!selectedClass) return;
    exportToCsv(
      `attendance_${selectedClass.courseCode}_${selectedDate}.csv`,
      ['Date', 'Course', 'Student ID', 'Student Name', 'Status', 'Note'],
      classStudents.map((stu) => {
        const rec = recordMap.get(stu.id);
        return [
          selectedDate,
          `${selectedClass.courseCode} ${selectedClass.subjectName}`,
          stu.studentCode,
          `${stu.firstName} ${stu.lastName}`,
          rec?.status ?? 'Unmarked',
          rec?.note ?? '',
        ];
      }),
    );
  };

  const buttonStyle = (current: AttendanceStatus | undefined, option: AttendanceStatus) => {
    if (current !== option) {
      return 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900';
    }
    switch (option) {
      case 'Present':
        return 'bg-emerald-700 text-white border-emerald-700';
      case 'Late':
        return 'bg-amber-600 text-white border-amber-600';
      case 'Absent':
        return 'bg-red-600 text-white border-red-600';
      case 'Excused':
        return 'bg-slate-700 text-white border-slate-700';
    }
  };

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="flex-1 max-w-md">
            <label className="sr-only" htmlFor="att-class">
              Select Class
            </label>
            <select
              id="att-class"
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="w-full px-3 py-2 text-sm font-medium text-slate-900 bg-[#FFFEFA] border border-[#DDD7C8] rounded-lg focus:outline-none focus:border-[#163229]"
            >
              {db.classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.courseCode} · {cls.subjectName} (Grade {cls.gradeLevel})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="sr-only" htmlFor="att-date">
              Attendance Date
            </label>
            <input
              id="att-date"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-2 text-sm font-mono text-slate-800 bg-[#FFFEFA] border border-[#DDD7C8] rounded-lg focus:outline-none focus:border-[#163229]"
            />
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() =>
              markClassAllPresent(
                selectedDate,
                selectedClassId,
                classStudents.map((s) => s.id),
              )
            }
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-[#163229] hover:bg-[#0F231D] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>Mark All Present</span>
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl px-4 py-3">
          <div className="text-xs text-slate-500">Roster Size</div>
          <div className="text-lg font-bold font-mono text-slate-900 tabular-nums mt-0.5">
            {classStudents.length}
          </div>
        </div>
        <div className="bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl px-4 py-3">
          <div className="text-xs text-slate-500">Present</div>
          <div className="text-lg font-bold font-mono text-emerald-700 tabular-nums mt-0.5">
            {summary.Present}
          </div>
        </div>
        <div className="bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl px-4 py-3">
          <div className="text-xs text-slate-500">Late</div>
          <div className="text-lg font-bold font-mono text-amber-700 tabular-nums mt-0.5">
            {summary.Late}
          </div>
        </div>
        <div className="bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl px-4 py-3">
          <div className="text-xs text-slate-500">Absent</div>
          <div className="text-lg font-bold font-mono text-red-700 tabular-nums mt-0.5">
            {summary.Absent}
          </div>
        </div>
        <div className="bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl px-4 py-3">
          <div className="text-xs text-slate-500">Excused / Unmarked</div>
          <div className="text-lg font-bold font-mono text-slate-700 tabular-nums mt-0.5">
            {summary.Excused} / {summary.Unmarked}
          </div>
        </div>
      </div>

      {/* Roll Call Table */}
      <div className="bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl overflow-hidden">
        {classStudents.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No active students enrolled in Grade {selectedClass?.gradeLevel}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6E1D5] bg-[#FAF8F3] text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Student ID</th>
                  <th className="py-3 px-4">Student Name</th>
                  <th className="py-3 px-4">Roll Call Status</th>
                  <th className="py-3 px-5">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE4] text-sm">
                {classStudents.map((stu) => {
                  const rec = recordMap.get(stu.id);
                  return (
                    <tr key={stu.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {stu.studentCode}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">
                          {stu.firstName} {stu.lastName}
                        </div>
                        <div className="text-xs text-slate-500">
                          Grade {stu.gradeLevel} · Sec {stu.section}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="inline-flex items-center gap-1.5">
                          {STATUS_OPTIONS.map((option) => (
                            <button
                              key={option}
                              type="button"
                              onClick={() =>
                                setAttendance(selectedDate, selectedClassId, stu.id, option)
                              }
                              className={`px-3 py-1.5 text-xs font-medium border rounded-md transition-colors whitespace-nowrap ${buttonStyle(
                                rec?.status,
                                option,
                              )}`}
                            >
                              {option}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-5 min-w-[200px]">
                        <input
                          type="text"
                          value={rec?.note ?? ''}
                          placeholder="Add note..."
                          aria-label={`Attendance note for ${stu.firstName} ${stu.lastName}`}
                          onChange={(e) =>
                            setAttendance(
                              selectedDate,
                              selectedClassId,
                              stu.id,
                              rec?.status ?? 'Present',
                              e.target.value,
                            )
                          }
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-md focus:outline-none focus:border-[#163229]"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import { Calendar, List, Plus, Trash2 } from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { DayOfWeek } from '../types/school';
import { Modal } from './Modal';

const DAYS: DayOfWeek[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const PERIODS = [
  { start: '08:30', end: '09:25', label: 'Period 1' },
  { start: '09:35', end: '10:30', label: 'Period 2' },
  { start: '11:00', end: '11:55', label: 'Period 3' },
  { start: '13:30', end: '14:25', label: 'Period 4' },
];

export function TimetableView() {
  const { db, addClass, deleteClass } = useSchool();
  const [viewMode, setViewMode] = useState<'grid' | 'catalog'>('grid');
  const [gradeFilter, setGradeFilter] = useState<'all' | number>('all');
  const [modalOpen, setModalOpen] = useState(false);

  const [courseCode, setCourseCode] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [department, setDepartment] = useState('Mathematics');
  const [gradeLevel, setGradeLevel] = useState(10);
  const [teacherId, setTeacherId] = useState(db.faculty[0]?.id ?? 'fac-1');
  const [room, setRoom] = useState('Founders 205');
  const [capacity, setCapacity] = useState(24);
  const [selectedDays, setSelectedDays] = useState<DayOfWeek[]>(['Monday', 'Wednesday']);
  const [periodStart, setPeriodStart] = useState('08:30');

  const filteredClasses = useMemo(() => {
    return db.classes.filter((c) => gradeFilter === 'all' || c.gradeLevel === gradeFilter);
  }, [db.classes, gradeFilter]);

  const toggleDay = (day: DayOfWeek) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  };

  const handleAddCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseCode.trim() || !subjectName.trim() || selectedDays.length === 0) return;
    const period = PERIODS.find((p) => p.start === periodStart) ?? PERIODS[0];
    addClass({
      courseCode: courseCode.trim().toUpperCase(),
      subjectName: subjectName.trim(),
      department,
      gradeLevel,
      teacherId,
      room: room.trim() || 'Founders 101',
      capacity,
      scheduleSlots: selectedDays.map((day) => ({
        day,
        startTime: period.start,
        endTime: period.end,
      })),
    });
    setCourseCode('');
    setSubjectName('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#EFECE4] rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'grid'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Weekly Timetable</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('catalog')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'catalog'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Course Catalog</span>
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#EFECE4] rounded-lg overflow-x-auto">
            {(['all', 9, 10, 11, 12] as const).map((g) => (
              <button
                key={String(g)}
                type="button"
                onClick={() => setGradeFilter(g)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  gradeFilter === g
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {g === 'all' ? 'All Grades' : `Grade ${g}`}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-[#163229] hover:bg-[#0F231D] rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Course</span>
        </button>
      </div>

      {viewMode === 'grid' ? (
        <div className="bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E6E1D5] bg-[#FAF8F3] text-xs font-medium text-slate-500">
                  <th className="py-3 px-4 w-36">Time Block</th>
                  {DAYS.map((day) => (
                    <th key={day} className="py-3 px-4 border-l border-slate-200">
                      {day}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {PERIODS.map((period) => (
                  <tr key={period.start} className="align-top">
                    <td className="py-4 px-4 bg-slate-50/40">
                      <div className="text-xs font-semibold text-slate-900">{period.label}</div>
                      <div className="text-xs font-mono text-slate-500 tabular-nums mt-0.5">
                        {period.start} – {period.end}
                      </div>
                    </td>
                    {DAYS.map((day) => {
                      const matching = filteredClasses.filter((cls) =>
                        cls.scheduleSlots.some(
                          (slot) => slot.day === day && slot.startTime === period.start,
                        ),
                      );
                      return (
                        <td
                          key={day}
                          className="py-3 px-3 border-l border-slate-200 min-w-[140px] space-y-2"
                        >
                          {matching.length === 0 ? (
                            <div className="text-xs text-slate-300 py-2">—</div>
                          ) : (
                            matching.map((cls) => {
                              const teacher = db.faculty.find((f) => f.id === cls.teacherId);
                              return (
                                <div
                                  key={cls.id}
                                  className="p-2.5 rounded-lg bg-[#FAF8F3] border border-[#DFDBD0] hover:border-[#C89D45] transition-colors"
                                >
                                  <div className="text-xs font-mono text-[#8A6721] font-medium">
                                    {cls.courseCode} · Gr {cls.gradeLevel}
                                  </div>
                                  <div className="text-xs font-semibold text-slate-900 mt-0.5 leading-snug">
                                    {cls.subjectName}
                                  </div>
                                  <div className="text-[11px] text-slate-500 mt-1">
                                    {teacher?.name ?? 'TBD'} · {cls.room}
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6E1D5] bg-[#FAF8F3] text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Code</th>
                  <th className="py-3 px-4">Subject</th>
                  <th className="py-3 px-4">Cohort</th>
                  <th className="py-3 px-4">Instructor</th>
                  <th className="py-3 px-4">Schedule</th>
                  <th className="py-3 px-4 text-right">Capacity</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredClasses.map((cls) => {
                  const teacher = db.faculty.find((f) => f.id === cls.teacherId);
                  const enrolledCount = db.students.filter(
                    (s) => s.gradeLevel === cls.gradeLevel && s.status !== 'Graduated',
                  ).length;
                  return (
                    <tr key={cls.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-5 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {cls.courseCode}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{cls.subjectName}</div>
                        <div className="text-xs text-slate-500">
                          {cls.department} · {cls.room}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-700 tabular-nums whitespace-nowrap">
                        Grade {cls.gradeLevel}
                      </td>
                      <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                        {teacher?.name ?? 'Unassigned'}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {cls.scheduleSlots
                          .map((s) => `${s.day.slice(0, 3)} ${s.startTime}`)
                          .join(' · ')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-700 tabular-nums">
                        {enrolledCount} / {cls.capacity}
                      </td>
                      <td className="py-3 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => deleteClass(cls.id)}
                          className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
                          aria-label={`Delete ${cls.subjectName}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        title="Add Course to Timetable"
        subtitle="Create a new instructional section and assign weekly meeting blocks."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleAddCourse} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="cls-code">
                Course Code
              </label>
              <input
                id="cls-code"
                type="text"
                required
                placeholder="CHM-302"
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#163229]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="cls-subject">
                Subject Name
              </label>
              <input
                id="cls-subject"
                type="text"
                required
                placeholder="Organic Chemistry Seminar"
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#163229]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="cls-dept">
                Department
              </label>
              <select
                id="cls-dept"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#163229]"
              >
                <option value="Mathematics">Mathematics</option>
                <option value="Sciences">Sciences</option>
                <option value="Humanities">Humanities</option>
                <option value="Technology">Technology</option>
                <option value="Arts">Arts</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="cls-grade">
                Grade Level
              </label>
              <select
                id="cls-grade"
                value={gradeLevel}
                onChange={(e) => setGradeLevel(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#163229]"
              >
                <option value={9}>Grade 9</option>
                <option value={10}>Grade 10</option>
                <option value={11}>Grade 11</option>
                <option value={12}>Grade 12</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="cls-cap">
                Seat Capacity
              </label>
              <input
                id="cls-cap"
                type="number"
                min={5}
                max={60}
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#163229]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="cls-teacher">
                Assigned Instructor
              </label>
              <select
                id="cls-teacher"
                value={teacherId}
                onChange={(e) => setTeacherId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#163229]"
              >
                {db.faculty.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="cls-room">
                Classroom
              </label>
              <input
                id="cls-room"
                type="text"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#163229]"
              />
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-700 mb-2">Meeting Days</div>
            <div className="flex flex-wrap gap-2">
              {DAYS.map((day) => {
                const active = selectedDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                      active
                        ? 'bg-[#163229] text-white border-[#163229]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="cls-period">
              Time Period
            </label>
            <select
              id="cls-period"
              value={periodStart}
              onChange={(e) => setPeriodStart(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#163229]"
            >
              {PERIODS.map((p) => (
                <option key={p.start} value={p.start}>
                  {p.label} ({p.start} – {p.end})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EFECE4] rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#163229] hover:bg-[#0F231D] rounded-lg"
            >
              Create Course
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

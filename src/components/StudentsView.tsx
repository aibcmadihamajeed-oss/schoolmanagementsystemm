import React, { useMemo, useState } from 'react';
import { Download, Eye, Pencil, Search, Trash2, UserPlus, X } from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { Student, StudentStatus } from '../types/school';
import {
  TODAY_ISO,
  computeWeightedScore,
  exportToCsv,
  formatCurrency,
  formatShortDate,
  scoreToGradePoints,
  scoreToLetterGrade,
} from '../utils/academic';
import { Modal } from './Modal';

interface StudentsViewProps {
  externalCreateOpen: boolean;
  onCloseExternalCreate: () => void;
  onOpenExternalCreate: () => void;
}

const EMPTY_FORM: Omit<Student, 'id'> = {
  studentCode: '',
  firstName: '',
  lastName: '',
  gradeLevel: 10,
  section: 'A',
  email: '',
  guardianName: '',
  guardianPhone: '',
  enrollmentDate: TODAY_ISO,
  status: 'Active',
  advisorId: 'fac-1',
};

export function StudentsView({
  externalCreateOpen,
  onCloseExternalCreate,
  onOpenExternalCreate,
}: StudentsViewProps) {
  const { db, addStudent, updateStudent, deleteStudent } = useSchool();
  const [search, setSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState<'all' | number>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | StudentStatus>('all');

  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<Student | null>(null);
  const [formState, setFormState] = useState<Omit<Student, 'id'>>(EMPTY_FORM);

  const isModalOpen = externalCreateOpen || editingStudent !== null;

  const openCreateModal = () => {
    const nextNum = db.students.length + 40;
    setFormState({
      ...EMPTY_FORM,
      studentCode: `OAK-2026-0${nextNum}`,
      advisorId: db.faculty[0]?.id ?? 'fac-1',
    });
    setEditingStudent(null);
    onOpenExternalCreate();
  };

  const openEditModal = (student: Student) => {
    const { id: _id, ...rest } = student;
    setFormState(rest);
    setEditingStudent(student);
    onCloseExternalCreate();
  };

  const closeFormModal = () => {
    setEditingStudent(null);
    onCloseExternalCreate();
  };

  const studentMetrics = useMemo(() => {
    const map = new Map<string, { gpa: string; attendancePct: number | null }>();
    for (const stu of db.students) {
      const stuGrades = db.grades.filter((g) => g.studentId === stu.id);
      let gpa = '—';
      if (stuGrades.length > 0) {
        const totalPoints = stuGrades.reduce(
          (sum, g) => sum + scoreToGradePoints(computeWeightedScore(g)),
          0,
        );
        gpa = (totalPoints / stuGrades.length).toFixed(2);
      }

      const stuAttendance = db.attendance.filter((a) => a.studentId === stu.id);
      let attendancePct: number | null = null;
      if (stuAttendance.length > 0) {
        const present = stuAttendance.filter(
          (a) => a.status === 'Present' || a.status === 'Late',
        ).length;
        attendancePct = Math.round((present / stuAttendance.length) * 100);
      }
      map.set(stu.id, { gpa, attendancePct });
    }
    return map;
  }, [db.students, db.grades, db.attendance]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.students.filter((s) => {
      if (gradeFilter !== 'all' && s.gradeLevel !== gradeFilter) return false;
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (!q) return true;
      const fullName = `${s.firstName} ${s.lastName}`.toLowerCase();
      return (
        fullName.includes(q) ||
        s.studentCode.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.guardianName.toLowerCase().includes(q)
      );
    });
  }, [db.students, search, gradeFilter, statusFilter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.firstName.trim() || !formState.lastName.trim()) return;
    if (editingStudent) {
      updateStudent({ ...formState, id: editingStudent.id });
    } else {
      addStudent({
        ...formState,
        studentCode: formState.studentCode.trim() || `OAK-2026-${db.students.length + 101}`,
      });
    }
    closeFormModal();
  };

  const handleExport = () => {
    exportToCsv(
      'oakwood_students_roster.csv',
      ['Student ID', 'First Name', 'Last Name', 'Grade', 'Section', 'Status', 'Email', 'Guardian', 'Phone', 'GPA'],
      filteredStudents.map((s) => [
        s.studentCode,
        s.firstName,
        s.lastName,
        s.gradeLevel,
        s.section,
        s.status,
        s.email,
        s.guardianName,
        s.guardianPhone,
        studentMetrics.get(s.id)?.gpa ?? '—',
      ]),
    );
  };

  const profileStudent = db.students.find((s) => s.id === selectedProfileId) ?? null;

  const statusTextClass = (status: StudentStatus) => {
    switch (status) {
      case 'Active':
        return 'text-emerald-700';
      case 'Probation':
        return 'text-amber-700';
      case 'Leave':
        return 'text-slate-500';
      case 'Graduated':
        return 'text-blue-700';
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student, ID, or guardian..."
              aria-label="Search students"
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50/50 focus:bg-white focus:outline-none focus:border-[#163229]"
            />
          </div>

          {/* Grade Filter Segmented Control */}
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

          <select
            aria-label="Filter by enrollment status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | StudentStatus)}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-[#FFFEFA] border border-[#DDD7C8] rounded-lg focus:outline-none focus:border-[#163229]"
          >
            <option value="all">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Probation">Probation</option>
            <option value="Leave">Leave</option>
            <option value="Graduated">Graduated</option>
          </select>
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
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-[#163229] hover:bg-[#0F231D] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Enroll Student</span>
          </button>
        </div>
      </div>

      {/* Directory Table */}
      <div className="bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing <strong className="font-semibold text-slate-900 tabular-nums">{filteredStudents.length}</strong> of{' '}
            <span className="tabular-nums">{db.students.length}</span> enrolled students
          </span>
          <span>Academic Year 2026–2027</span>
        </div>

        {filteredStudents.length === 0 ? (
          <div className="p-12 text-center">
            <div className="text-sm font-medium text-slate-900">No matching students found</div>
            <p className="text-xs text-slate-500 mt-1">
              Try adjusting your grade filter or enroll a new student record.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setGradeFilter('all');
                setStatusFilter('all');
              }}
              className="mt-4 px-4 py-2 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAF8F3] border-b border-[#E6E1D5] text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Student ID</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Cohort</th>
                  <th className="py-3 px-4">Guardian</th>
                  <th className="py-3 px-4 text-right">Attendance</th>
                  <th className="py-3 px-4 text-right">GPA</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE4] text-sm">
                {filteredStudents.map((student) => {
                  const metrics = studentMetrics.get(student.id);
                  return (
                    <tr key={student.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {student.studentCode}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">
                          {student.firstName} {student.lastName}
                        </div>
                        <div className="text-xs text-slate-500">{student.email}</div>
                      </td>
                      <td className="py-3 px-4 text-slate-700 whitespace-nowrap tabular-nums">
                        Grade {student.gradeLevel} · Sec {student.section}
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-slate-800 text-sm">{student.guardianName}</div>
                        <div className="text-xs text-slate-500 font-mono tabular-nums">
                          {student.guardianPhone}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-700 tabular-nums">
                        {metrics?.attendancePct !== null && metrics?.attendancePct !== undefined
                          ? `${metrics.attendancePct}%`
                          : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        {metrics?.gpa ?? '—'}
                      </td>
                      <td className={`py-3 px-4 text-xs font-medium whitespace-nowrap ${statusTextClass(student.status)}`}>
                        {student.status}
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedProfileId(student.id)}
                            className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-md transition-colors"
                            title="View academic profile"
                            aria-label={`View profile for ${student.firstName} ${student.lastName}`}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(student)}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                            title="Edit student"
                            aria-label={`Edit ${student.firstName} ${student.lastName}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteCandidate(student)}
                            className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
                            title="Remove student"
                            aria-label={`Remove ${student.firstName} ${student.lastName}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Enroll / Edit Student Modal */}
      <Modal
        open={isModalOpen}
        title={editingStudent ? 'Edit Student Record' : 'Enroll New Student'}
        subtitle="Maintain official student demographic, cohort, and guardian contact records."
        onClose={closeFormModal}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="stu-first">
                First Name
              </label>
              <input
                id="stu-first"
                type="text"
                required
                value={formState.firstName}
                onChange={(e) => setFormState({ ...formState, firstName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#163229]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="stu-last">
                Last Name
              </label>
              <input
                id="stu-last"
                type="text"
                required
                value={formState.lastName}
                onChange={(e) => setFormState({ ...formState, lastName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#163229]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="stu-code">
                Student ID
              </label>
              <input
                id="stu-code"
                type="text"
                required
                value={formState.studentCode}
                onChange={(e) => setFormState({ ...formState, studentCode: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#163229]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="stu-grade">
                Grade Level
              </label>
              <select
                id="stu-grade"
                value={formState.gradeLevel}
                onChange={(e) => setFormState({ ...formState, gradeLevel: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#163229]"
              >
                <option value={9}>Grade 9</option>
                <option value={10}>Grade 10</option>
                <option value={11}>Grade 11</option>
                <option value={12}>Grade 12</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="stu-section">
                Section
              </label>
              <select
                id="stu-section"
                value={formState.section}
                onChange={(e) => setFormState({ ...formState, section: e.target.value as 'A' | 'B' | 'C' })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#163229]"
              >
                <option value="A">Section A</option>
                <option value="B">Section B</option>
                <option value="C">Section C</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="stu-email">
                Student Email
              </label>
              <input
                id="stu-email"
                type="email"
                required
                value={formState.email}
                onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                placeholder="name@oakwoodacademy.edu"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#163229]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="stu-status">
                Enrollment Status
              </label>
              <select
                id="stu-status"
                value={formState.status}
                onChange={(e) => setFormState({ ...formState, status: e.target.value as StudentStatus })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#163229]"
              >
                <option value="Active">Active</option>
                <option value="Probation">Probation</option>
                <option value="Leave">Leave</option>
                <option value="Graduated">Graduated</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="stu-guardian">
                Guardian Name
              </label>
              <input
                id="stu-guardian"
                type="text"
                required
                value={formState.guardianName}
                onChange={(e) => setFormState({ ...formState, guardianName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#163229]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="stu-phone">
                Guardian Phone
              </label>
              <input
                id="stu-phone"
                type="tel"
                required
                value={formState.guardianPhone}
                onChange={(e) => setFormState({ ...formState, guardianPhone: e.target.value })}
                placeholder="(555) 000-0000"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#163229]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="stu-advisor">
                Faculty Advisor
              </label>
              <select
                id="stu-advisor"
                value={formState.advisorId}
                onChange={(e) => setFormState({ ...formState, advisorId: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#163229]"
              >
                {db.faculty.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.department})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="stu-date">
                Enrollment Date
              </label>
              <input
                id="stu-date"
                type="date"
                value={formState.enrollmentDate}
                onChange={(e) => setFormState({ ...formState, enrollmentDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#163229]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={closeFormModal}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EFECE4] rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#163229] hover:bg-[#0F231D] rounded-lg"
            >
              {editingStudent ? 'Save Changes' : 'Complete Enrollment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={deleteCandidate !== null}
        title="Remove Student Record"
        subtitle="This removes the student along with their attendance, gradebook, and tuition entries."
        onClose={() => setDeleteCandidate(null)}
        maxWidthClass="max-w-md"
      >
        <p className="text-sm text-slate-600 mb-6">
          Are you sure you want to remove{' '}
          <strong className="text-slate-900">
            {deleteCandidate?.firstName} {deleteCandidate?.lastName}
          </strong>{' '}
          ({deleteCandidate?.studentCode}) from Oakwood Academy records?
        </p>
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setDeleteCandidate(null)}
            className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EFECE4] rounded-lg"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              if (deleteCandidate) deleteStudent(deleteCandidate.id);
              setDeleteCandidate(null);
            }}
            className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg"
          >
            Remove Student
          </button>
        </div>
      </Modal>

      {/* Slide-over Student Academic Profile Drawer */}
      {profileStudent && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex justify-end"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedProfileId(null);
          }}
        >
          <div className="w-full max-w-xl bg-white h-full border-l border-slate-200 shadow-xl flex flex-col overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-mono text-slate-500">
                  {profileStudent.studentCode} · Grade {profileStudent.gradeLevel} · Section {profileStudent.section}
                </div>
                <h2 className="text-xl font-bold text-slate-900 font-display mt-1">
                  {profileStudent.firstName} {profileStudent.lastName}
                </h2>
                <div className={`text-xs font-medium mt-1 ${statusTextClass(profileStudent.status)}`}>
                  {profileStudent.status} · Enrolled {formatShortDate(profileStudent.enrollmentDate)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProfileId(null)}
                className="p-2 text-slate-500 hover:text-slate-900 hover:bg-[#EFECE4] rounded-lg"
                aria-label="Close profile drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Contact & Advisor */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-6 border-b border-slate-200 text-sm">
                <div>
                  <div className="text-xs text-slate-500">Student Email</div>
                  <div className="font-medium text-slate-900 mt-0.5">{profileStudent.email}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Faculty Advisor</div>
                  <div className="font-medium text-slate-900 mt-0.5">
                    {db.faculty.find((f) => f.id === profileStudent.advisorId)?.name ?? 'Unassigned'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Guardian</div>
                  <div className="font-medium text-slate-900 mt-0.5">{profileStudent.guardianName}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Guardian Phone</div>
                  <div className="font-mono text-slate-900 mt-0.5 tabular-nums">
                    {profileStudent.guardianPhone}
                  </div>
                </div>
              </div>

              {/* Academic Standing */}
              <div>
                <h3 className="text-sm font-semibold text-slate-900 font-display mb-3">
                  Course Grades (Fall 2026)
                </h3>
                {db.grades.filter((g) => g.studentId === profileStudent.id).length === 0 ? (
                  <p className="text-xs text-slate-500">No term grade entries recorded yet.</p>
                ) : (
                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                          <th className="py-2 px-3">Course</th>
                          <th className="py-2 px-3 text-right">Weighted</th>
                          <th className="py-2 px-3 text-right">Grade</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFECE4]">
                        {db.grades
                          .filter((g) => g.studentId === profileStudent.id)
                          .map((entry) => {
                            const cls = db.classes.find((c) => c.id === entry.classId);
                            const score = computeWeightedScore(entry);
                            return (
                              <tr key={entry.id}>
                                <td className="py-2.5 px-3 font-medium text-slate-900">
                                  {cls ? `${cls.courseCode} · ${cls.subjectName}` : entry.classId}
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                                  {score}%
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-900">
                                  {scoreToLetterGrade(score)}
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Tuition Invoices */}
              <div>
                <h3 className="text-sm font-semibold text-slate-900 font-display mb-3">
                  Tuition &amp; Fee Ledger
                </h3>
                {db.fees.filter((f) => f.studentId === profileStudent.id).length === 0 ? (
                  <p className="text-xs text-slate-500">No fee invoices issued for this student.</p>
                ) : (
                  <div className="divide-y divide-[#EFECE4] border border-slate-200 rounded-lg">
                    {db.fees
                      .filter((f) => f.studentId === profileStudent.id)
                      .map((inv) => (
                        <div key={inv.id} className="p-3 flex items-center justify-between gap-3 text-xs">
                          <div>
                            <div className="font-medium text-slate-900">{inv.description}</div>
                            <div className="text-slate-500 mt-0.5">
                              {inv.invoiceNumber} · Due {formatShortDate(inv.dueDate)}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-mono font-semibold text-slate-900 tabular-nums">
                              {formatCurrency(inv.paidAmount)} / {formatCurrency(inv.amount)}
                            </div>
                            <div
                              className={`font-medium ${
                                inv.status === 'Paid'
                                  ? 'text-emerald-700'
                                  : inv.status === 'Overdue'
                                  ? 'text-red-700'
                                  : 'text-amber-700'
                              }`}
                            >
                              {inv.status}
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

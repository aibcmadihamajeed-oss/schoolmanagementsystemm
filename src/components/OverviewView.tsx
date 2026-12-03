import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Building2,
  CheckSquare,
  CreditCard,
  GraduationCap,
  Plus,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { NavigationSection } from '../types/school';
import {
  TODAY_ISO,
  computeWeightedScore,
  formatCurrency,
  formatShortDate,
  scoreToGradePoints,
} from '../utils/academic';
import { Modal } from './Modal';

interface OverviewViewProps {
  onNavigate: (section: NavigationSection) => void;
  onOpenEnrollStudent: () => void;
}

export function OverviewView({ onNavigate, onOpenEnrollStudent }: OverviewViewProps) {
  const { db, addNotice } = useSchool();
  const [bannerImgError, setBannerImgError] = useState(false);
  const [logoImgError, setLogoImgError] = useState(false);
  const [noticeModalOpen, setNoticeModalOpen] = useState(false);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeAudience, setNoticeAudience] = useState('All Students · Faculty');
  const [noticeAuthor, setNoticeAuthor] = useState('Dr. Margaret Hale, Principal');
  const [noticeBody, setNoticeBody] = useState('');

  const activeStudents = db.students.filter((s) => s.status === 'Active' || s.status === 'Probation');
  const activeRatio =
    db.students.length > 0 ? Math.round((activeStudents.length / db.students.length) * 100) : 0;
  const activeFaculty = db.faculty.filter((f) => f.status === 'Active');

  const todayAttendance = db.attendance.filter((a) => a.date === TODAY_ISO);
  const todayPresentCount = todayAttendance.filter(
    (a) => a.status === 'Present' || a.status === 'Late',
  ).length;
  const attendanceRate =
    todayAttendance.length > 0 ? Math.round((todayPresentCount / todayAttendance.length) * 100) : 100;

  const attendanceBreakdown = useMemo(() => {
    return {
      present: todayAttendance.filter((a) => a.status === 'Present').length,
      late: todayAttendance.filter((a) => a.status === 'Late').length,
      absent: todayAttendance.filter((a) => a.status === 'Absent').length,
      excused: todayAttendance.filter((a) => a.status === 'Excused').length,
    };
  }, [todayAttendance]);

  const totalBilled = db.fees.reduce((sum, inv) => sum + inv.amount, 0);
  const totalCollected = db.fees.reduce((sum, inv) => sum + inv.paidAmount, 0);
  const outstandingAmount = Math.max(0, totalBilled - totalCollected);
  const collectionPct = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 100;
  const overdueAmount = db.fees
    .filter((inv) => inv.status === 'Overdue')
    .reduce((sum, inv) => sum + (inv.amount - inv.paidAmount), 0);
  const overdueCount = db.fees.filter((inv) => inv.status === 'Overdue').length;

  const avgAcademicScore =
    db.grades.length > 0
      ? Math.round(
          (db.grades.reduce((sum, g) => sum + computeWeightedScore(g), 0) / db.grades.length) * 10,
        ) / 10
      : 0;

  // Grade Cohort Breakdown (Grades 9-12)
  const cohortStats = useMemo(() => {
    const grades = [9, 10, 11, 12];
    const barColors = ['bg-[#163229]', 'bg-[#2C5244]', 'bg-[#9A742B]', 'bg-[#7C2D36]'];
    const total = Math.max(1, db.students.length);

    return grades.map((gradeLevel, idx) => {
      const studentsInGrade = db.students.filter((s) => s.gradeLevel === gradeLevel);
      const studentIds = new Set(studentsInGrade.map((s) => s.id));
      const gradeEntries = db.grades.filter((g) => studentIds.has(g.studentId));
      const avgGpa =
        gradeEntries.length > 0
          ? (
              gradeEntries.reduce(
                (sum, g) => sum + scoreToGradePoints(computeWeightedScore(g)),
                0,
              ) / gradeEntries.length
            ).toFixed(2)
          : '—';
      const pct = Math.round((studentsInGrade.length / total) * 100);
      return {
        gradeLevel,
        count: studentsInGrade.length,
        pct,
        avgGpa,
        barColor: barColors[idx],
      };
    });
  }, [db.students, db.grades]);

  // Wednesday schedule for 2026-12-02
  const todaysClasses = db.classes
    .flatMap((cls) =>
      cls.scheduleSlots
        .filter((slot) => slot.day === 'Wednesday')
        .map((slot) => ({
          classId: cls.id,
          courseCode: cls.courseCode,
          subjectName: cls.subjectName,
          gradeLevel: cls.gradeLevel,
          room: cls.room,
          teacherName: db.faculty.find((f) => f.id === cls.teacherId)?.name ?? 'Unassigned',
          startTime: slot.startTime,
          endTime: slot.endTime,
        })),
    )
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const attentionInvoices = db.fees.filter((inv) => inv.status !== 'Paid').slice(0, 4);

  const handlePublishNotice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeBody.trim()) return;
    addNotice({
      title: noticeTitle.trim(),
      audience: noticeAudience.trim() || 'All Campus',
      date: TODAY_ISO,
      author: noticeAuthor.trim() || 'Administration',
      body: noticeBody.trim(),
    });
    setNoticeTitle('');
    setNoticeBody('');
    setNoticeModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Institutional Banner */}
      <section className="bg-gradient-to-br from-[#FFFEFA] via-[#FAF8F3] to-[#F1ECE0] border border-[#DDD7C8] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div>
            <div className="text-xs font-medium text-[#8A6721]">
              Fall Term 2026 · Wednesday, December 2, 2026 · Academic Week 13
            </div>
            <h1 className="mt-2 text-2xl sm:text-4xl font-bold tracking-tight text-[#11251E] font-display text-balance">
              Commander Public School
            </h1>
            <p className="mt-3 text-sm sm:text-base text-[#57534E] leading-relaxed max-w-2xl">
              Manage student enrollments, faculty assignments, daily attendance roll calls, term gradebooks, and tuition invoicing from one unified academic record.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenEnrollStudent}
              className="px-4 py-2 text-sm font-medium text-white bg-[#163229] hover:bg-[#0F231D] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Enroll New Student
            </button>
            <button
              type="button"
              onClick={() => onNavigate('attendance')}
              className="px-4 py-2 text-sm font-medium text-[#18201D] bg-[#FFFEFA] hover:bg-[#EFECE4] border border-[#D8D1C0] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Take Daily Attendance
            </button>
            <button
              type="button"
              onClick={() => onNavigate('grades')}
              className="px-4 py-2 text-sm font-medium text-[#18201D] bg-[#FFFEFA] hover:bg-[#EFECE4] border border-[#D8D1C0] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Open Gradebook
            </button>
            <button
              type="button"
              onClick={() => onNavigate('classroom3d')}
              className="px-4 py-2 text-sm font-medium text-[#8A6721] bg-[#FAF5E8] hover:bg-[#F3E9D2] border border-[#D4AF63]/60 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              3D Teachers &amp; Students
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[230px] lg:min-h-full bg-[#EAE5D9]">
          {!bannerImgError ? (
            <>
              <img
                src="/src/assets/images/commander_campus_arrival_1796285522363.jpg"
                alt="Students in uniform walking into Commander Public School main campus entrance"
                referrerPolicy="no-referrer"
                onError={() => setBannerImgError(true)}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#11251E]/85 via-[#11251E]/20 to-transparent flex items-end p-5">
                <div className="flex items-center gap-3.5">
                  {!logoImgError && (
                    <div className="w-12 h-12 rounded-lg bg-[#FAF8F3] p-1 shadow-sm border border-[#C89D45]/50 shrink-0 flex items-center justify-center">
                      <img
                        src="/assets/aistudio/image_583b1a6b.png"
                        alt="Commander Public School crest logo"
                        referrerPolicy="no-referrer"
                        onError={() => setLogoImgError(true)}
                        className="w-full h-full object-contain"
                      />
                    </div>
                  )}
                  <div className="text-white">
                    <div className="text-xs text-[#E5D7B7]">Main Campus · Grades 9–12</div>
                    <div className="text-sm font-semibold font-display mt-0.5">
                      Commander Public School
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-[#646158]">
              {!logoImgError ? (
                <img
                  src="/assets/aistudio/image_583b1a6b.png"
                  alt="Commander Public School crest logo"
                  referrerPolicy="no-referrer"
                  onError={() => setLogoImgError(true)}
                  className="w-14 h-14 object-contain mb-2"
                />
              ) : (
                <Building2 className="w-8 h-8 mb-2 text-[#8A8579]" />
              )}
              <div className="text-sm font-medium text-[#18201D]">Commander Public School</div>
              <div className="text-xs text-[#646158]">Main Campus · Grades 9–12</div>
            </div>
          )}
        </div>
      </section>

      {/* 4-Column Classic Heritage KPI Summary Cards */}
      <section aria-label="Key academic metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-[#646158]">Enrolled Students</span>
              <span className="w-9 h-9 rounded-lg bg-[#E9F0EC] text-[#163229] flex items-center justify-center shrink-0">
                <GraduationCap className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-2">
              <span className="text-3xl font-bold text-[#11251E] font-mono tabular-nums">
                {db.students.length}
              </span>
              <span className="text-xs text-[#163229] font-medium tabular-nums">
                {activeStudents.length} active ({activeRatio}%)
              </span>
            </div>
            <div className="mt-3 h-1.5 w-full bg-[#EFECE4] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#163229] rounded-full transition-all duration-300"
                style={{ width: `${activeRatio}%` }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('students')}
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#163229] hover:text-[#8A6721] whitespace-nowrap"
          >
            <span>View student directory</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-[#646158]">Today&apos;s Attendance</span>
              <span className="w-9 h-9 rounded-lg bg-[#E8F3EC] text-[#15803D] flex items-center justify-center shrink-0">
                <CheckSquare className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-2">
              <span className="text-3xl font-bold text-[#11251E] font-mono tabular-nums">
                {attendanceRate}%
              </span>
              <span className="text-xs text-[#15803D] font-medium tabular-nums">
                {todayPresentCount} of {todayAttendance.length} present
              </span>
            </div>
            <div className="mt-3 h-1.5 w-full bg-[#EFECE4] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#15803D] rounded-full transition-all duration-300"
                style={{ width: `${attendanceRate}%` }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('attendance')}
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D] hover:text-[#166534] whitespace-nowrap"
          >
            <span>Manage daily roll call</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-[#646158]">Academic Mean &amp; Faculty</span>
              <span className="w-9 h-9 rounded-lg bg-[#F5EFE0] text-[#8A6721] flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-2">
              <span className="text-3xl font-bold text-[#11251E] font-mono tabular-nums">
                {avgAcademicScore}%
              </span>
              <span className="text-xs text-[#8A6721] font-medium tabular-nums">
                {activeFaculty.length} full-time faculty
              </span>
            </div>
            <div className="mt-3 h-1.5 w-full bg-[#EFECE4] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#B88B32] rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, Math.round(avgAcademicScore))}%` }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('grades')}
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#8A6721] hover:text-[#6E5118] whitespace-nowrap"
          >
            <span>Review term gradebook</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-[#646158]">Tuition Collected</span>
              <span className="w-9 h-9 rounded-lg bg-[#F6ECEE] text-[#7C2D36] flex items-center justify-center shrink-0">
                <CreditCard className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-2">
              <span className="text-3xl font-bold text-[#11251E] font-mono tabular-nums">
                {formatCurrency(totalCollected)}
              </span>
              <span
                className={`text-xs font-medium tabular-nums ${
                  overdueCount > 0 ? 'text-[#991B1B]' : 'text-[#8A6721]'
                }`}
              >
                {formatCurrency(outstandingAmount)} due
              </span>
            </div>
            <div className="mt-3 h-1.5 w-full bg-[#EFECE4] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#7C2D36] rounded-full transition-all duration-300"
                style={{ width: `${collectionPct}%` }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('fees')}
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#7C2D36] hover:text-[#5F2129] whitespace-nowrap"
          >
            <span>Open fee ledger</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* Secondary Summary Cards: Grade Cohorts & Operations Breakdown */}
      <section aria-label="Cohort and operations breakdown" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl p-5">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#ECE7DA]">
            <div>
              <h2 className="text-base font-semibold text-[#18201D] font-display">
                Cohort Enrollment &amp; GPA Summary
              </h2>
              <p className="text-xs text-[#646158] mt-0.5">
                Student distribution and term GPA across high school cohorts
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('students')}
              className="text-xs font-medium text-[#163229] hover:text-[#8A6721] whitespace-nowrap shrink-0"
            >
              All Cohorts
            </button>
          </div>

          <div className="mt-4 space-y-3.5">
            {cohortStats.map((cohort) => (
              <div key={cohort.gradeLevel} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#18201D]">Grade {cohort.gradeLevel}</span>
                  <span className="text-[#646158] font-mono tabular-nums">
                    {cohort.count} students · {cohort.pct}% · Mean GPA {cohort.avgGpa}
                  </span>
                </div>
                <div className="h-2 w-full bg-[#EFECE4] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${cohort.barColor}`}
                    style={{ width: `${Math.max(8, cohort.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl p-5 flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#ECE7DA]">
            <div>
              <h2 className="text-base font-semibold text-[#18201D] font-display">
                Daily Roll Call &amp; Fee Health
              </h2>
              <p className="text-xs text-[#646158] mt-0.5">
                Live breakdown for December 2, 2026 and Fall Term receivables
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('fees')}
              className="text-xs font-medium text-[#163229] hover:text-[#8A6721] whitespace-nowrap shrink-0"
            >
              Ledger Details
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <div className="text-xs text-[#646158]">Present</div>
              <div className="text-xl font-bold font-mono text-[#15803D] tabular-nums mt-0.5">
                {attendanceBreakdown.present}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#646158]">Late</div>
              <div className="text-xl font-bold font-mono text-[#B45309] tabular-nums mt-0.5">
                {attendanceBreakdown.late}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#646158]">Absent</div>
              <div className="text-xl font-bold font-mono text-[#991B1B] tabular-nums mt-0.5">
                {attendanceBreakdown.absent}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#646158]">Excused</div>
              <div className="text-xl font-bold font-mono text-[#57534E] tabular-nums mt-0.5">
                {attendanceBreakdown.excused}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#ECE7DA] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#18201D]">
                Tuition Recovery ({collectionPct}% collected)
              </span>
              <span className="font-mono tabular-nums text-[#646158]">
                {formatCurrency(totalCollected)} / {formatCurrency(totalBilled)}
              </span>
            </div>
            <div className="h-2.5 w-full bg-[#EFECE4] rounded-full overflow-hidden flex">
              <div
                className="h-full bg-[#163229]"
                style={{ width: `${collectionPct}%` }}
              />
              <div
                className="h-full bg-[#991B1B]"
                style={{
                  width: `${totalBilled > 0 ? Math.round((overdueAmount / totalBilled) * 100) : 0}%`,
                }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-[#646158] font-mono tabular-nums">
              <span className="text-[#15803D]">Paid: {formatCurrency(totalCollected)}</span>
              <span className="text-[#B45309]">
                Pending: {formatCurrency(Math.max(0, outstandingAmount - overdueAmount))}
              </span>
              <span className="text-[#991B1B]">Overdue: {formatCurrency(overdueAmount)}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Today's Classes */}
          <section className="bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E6E1D5] flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-[#18201D] font-display">
                  Wednesday Class Schedule
                </h2>
                <p className="text-xs text-[#646158] mt-0.5">
                  Active instructional blocks scheduled for December 2, 2026
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('timetable')}
                className="text-xs font-medium text-[#163229] hover:text-[#8A6721] whitespace-nowrap shrink-0"
              >
                Full Timetable
              </button>
            </div>

            {todaysClasses.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#646158]">
                No classes scheduled for Wednesday.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E6E1D5] bg-[#FAF8F3] text-xs font-medium text-[#646158]">
                      <th className="py-2.5 px-5">Time</th>
                      <th className="py-2.5 px-4">Course</th>
                      <th className="py-2.5 px-4">Instructor</th>
                      <th className="py-2.5 px-5 text-right">Room</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE4] text-sm">
                    {todaysClasses.map((slot) => (
                      <tr key={`${slot.classId}-${slot.startTime}`} className="hover:bg-[#FAF8F3]">
                        <td className="py-3 px-5 font-mono text-xs text-[#57534E] tabular-nums whitespace-nowrap">
                          {slot.startTime} – {slot.endTime}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-[#18201D]">{slot.subjectName}</div>
                          <div className="text-xs text-[#646158]">
                            {slot.courseCode} · Grade {slot.gradeLevel}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[#57534E] whitespace-nowrap">
                          {slot.teacherName}
                        </td>
                        <td className="py-3 px-5 text-right text-xs text-[#57534E] whitespace-nowrap">
                          {slot.room}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Pending / Overdue Invoices */}
          <section className="bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E6E1D5] flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-[#18201D] font-display">
                  Outstanding Tuition Accounts
                </h2>
                <p className="text-xs text-[#646158] mt-0.5">
                  Accounts requiring follow-up or upcoming installment payment
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('fees')}
                className="text-xs font-medium text-[#163229] hover:text-[#8A6721] whitespace-nowrap shrink-0"
              >
                Manage All Fees
              </button>
            </div>
            {attentionInvoices.length === 0 ? (
              <div className="p-6 text-sm text-[#646158]">All tuition invoices are paid in full.</div>
            ) : (
              <div className="divide-y divide-[#EFECE4]">
                {attentionInvoices.map((inv) => {
                  const student = db.students.find((s) => s.id === inv.studentId);
                  const balance = inv.amount - inv.paidAmount;
                  return (
                    <div
                      key={inv.id}
                      className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#FAF8F3]"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#18201D] truncate">
                          {student ? `${student.firstName} ${student.lastName}` : 'Unknown Student'}
                        </div>
                        <div className="text-xs text-[#646158] truncate">
                          {inv.invoiceNumber} · {inv.description} · Due {formatShortDate(inv.dueDate)}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-semibold font-mono tabular-nums text-[#18201D]">
                          {formatCurrency(balance)}
                        </div>
                        <div
                          className={`text-xs font-medium ${
                            inv.status === 'Overdue' ? 'text-[#991B1B]' : 'text-[#B45309]'
                          }`}
                        >
                          {inv.status}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Notices Column */}
        <section className="lg:col-span-5 bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E6E1D5] flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#18201D] font-display">
                Campus Notices
              </h2>
              <p className="text-xs text-[#646158] mt-0.5">
                Official bulletins for faculty, students, and guardians
              </p>
            </div>
            <button
              type="button"
              onClick={() => setNoticeModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#18201D] hover:bg-[#EFECE4] bg-[#FAF8F3] border border-[#D8D1C0] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Post Notice</span>
            </button>
          </div>

          <div className="divide-y divide-[#EFECE4]">
            {db.notices.map((notice) => (
              <article key={notice.id} className="p-5">
                <div className="text-xs text-[#8A6721] font-medium">
                  {notice.audience} · {formatShortDate(notice.date)}
                </div>
                <h3 className="mt-1 text-sm font-semibold text-[#18201D] font-display">
                  {notice.title}
                </h3>
                <p className="mt-1.5 text-sm text-[#57534E] leading-relaxed">{notice.body}</p>
                <div className="mt-2.5 text-xs text-[#78746B]">Posted by {notice.author}</div>
              </article>
            ))}
          </div>
        </section>
      </div>

      <Modal
        open={noticeModalOpen}
        title="Post Campus Notice"
        subtitle="Publish an announcement to the Commander Public School overview board."
        onClose={() => setNoticeModalOpen(false)}
      >
        <form onSubmit={handlePublishNotice} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1" htmlFor="notice-title">
              Notice Title
            </label>
            <input
              id="notice-title"
              type="text"
              required
              value={noticeTitle}
              onChange={(e) => setNoticeTitle(e.target.value)}
              placeholder="e.g. Winter Break Campus Hours"
              className="w-full px-3 py-2 text-sm border border-[#D8D1C0] rounded-lg focus:outline-none focus:border-[#163229]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#44403C] mb-1" htmlFor="notice-audience">
                Audience
              </label>
              <input
                id="notice-audience"
                type="text"
                value={noticeAudience}
                onChange={(e) => setNoticeAudience(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#D8D1C0] rounded-lg focus:outline-none focus:border-[#163229]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#44403C] mb-1" htmlFor="notice-author">
                Author
              </label>
              <input
                id="notice-author"
                type="text"
                value={noticeAuthor}
                onChange={(e) => setNoticeAuthor(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#D8D1C0] rounded-lg focus:outline-none focus:border-[#163229]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1" htmlFor="notice-body">
              Announcement Details
            </label>
            <textarea
              id="notice-body"
              rows={4}
              required
              value={noticeBody}
              onChange={(e) => setNoticeBody(e.target.value)}
              placeholder="Write the full bulletin message..."
              className="w-full px-3 py-2 text-sm border border-[#D8D1C0] rounded-lg focus:outline-none focus:border-[#163229]"
            />
          </div>
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setNoticeModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-[#57534E] hover:bg-[#EFECE4] rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#163229] hover:bg-[#0F231D] rounded-lg"
            >
              Publish Notice
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

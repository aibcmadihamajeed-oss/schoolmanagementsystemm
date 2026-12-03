import React, { createContext, useContext, useEffect, useState } from 'react';
import { INITIAL_SCHOOL_DATA } from '../data/initialData';
import {
  AttendanceRecord,
  AttendanceStatus,
  CourseClass,
  FacultyMember,
  FeeInvoice,
  GradeEntry,
  NoticeItem,
  SchoolDatabase,
  Student,
} from '../types/school';
import { TODAY_ISO } from '../utils/academic';

const STORAGE_KEY = 'oakwood_academy_sms_v1';

interface SchoolContextValue {
  db: SchoolDatabase;
  addStudent: (student: Omit<Student, 'id'>) => void;
  updateStudent: (student: Student) => void;
  deleteStudent: (id: string) => void;
  addFaculty: (member: Omit<FacultyMember, 'id'>) => void;
  updateFaculty: (member: FacultyMember) => void;
  deleteFaculty: (id: string) => void;
  addClass: (course: Omit<CourseClass, 'id'>) => void;
  deleteClass: (id: string) => void;
  setAttendance: (date: string, classId: string, studentId: string, status: AttendanceStatus, note?: string) => void;
  markClassAllPresent: (date: string, classId: string, studentIds: string[]) => void;
  upsertGrade: (entry: Omit<GradeEntry, 'id'> & { id?: string }) => void;
  addInvoice: (invoice: Omit<FeeInvoice, 'id'>) => void;
  recordPayment: (invoiceId: string, amountPaid: number) => void;
  addNotice: (notice: Omit<NoticeItem, 'id'>) => void;
  resetDemoData: () => void;
}

const SchoolContext = createContext<SchoolContextValue | null>(null);

function loadInitialDb(): SchoolDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_SCHOOL_DATA;
    const parsed = JSON.parse(raw) as Partial<SchoolDatabase>;
    if (!parsed.students || !parsed.faculty || !parsed.classes) {
      return INITIAL_SCHOOL_DATA;
    }
    return {
      students: parsed.students,
      faculty: parsed.faculty,
      classes: parsed.classes,
      attendance: parsed.attendance ?? INITIAL_SCHOOL_DATA.attendance,
      grades: parsed.grades ?? INITIAL_SCHOOL_DATA.grades,
      fees: parsed.fees ?? INITIAL_SCHOOL_DATA.fees,
      notices: parsed.notices ?? INITIAL_SCHOOL_DATA.notices,
    };
  } catch {
    return INITIAL_SCHOOL_DATA;
  }
}

export function SchoolProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<SchoolDatabase>(loadInitialDb);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore storage quota errors
    }
  }, [db]);

  const makeId = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  const addStudent = (student: Omit<Student, 'id'>) => {
    setDb((prev) => ({
      ...prev,
      students: [{ ...student, id: makeId('stu') }, ...prev.students],
    }));
  };

  const updateStudent = (student: Student) => {
    setDb((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === student.id ? student : s)),
    }));
  };

  const deleteStudent = (id: string) => {
    setDb((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== id),
      attendance: prev.attendance.filter((a) => a.studentId !== id),
      grades: prev.grades.filter((g) => g.studentId !== id),
      fees: prev.fees.filter((f) => f.studentId !== id),
    }));
  };

  const addFaculty = (member: Omit<FacultyMember, 'id'>) => {
    setDb((prev) => ({
      ...prev,
      faculty: [{ ...member, id: makeId('fac') }, ...prev.faculty],
    }));
  };

  const updateFaculty = (member: FacultyMember) => {
    setDb((prev) => ({
      ...prev,
      faculty: prev.faculty.map((f) => (f.id === member.id ? member : f)),
    }));
  };

  const deleteFaculty = (id: string) => {
    setDb((prev) => ({
      ...prev,
      faculty: prev.faculty.filter((f) => f.id !== id),
    }));
  };

  const addClass = (course: Omit<CourseClass, 'id'>) => {
    setDb((prev) => ({
      ...prev,
      classes: [...prev.classes, { ...course, id: makeId('cls') }],
    }));
  };

  const deleteClass = (id: string) => {
    setDb((prev) => ({
      ...prev,
      classes: prev.classes.filter((c) => c.id !== id),
      attendance: prev.attendance.filter((a) => a.classId !== id),
      grades: prev.grades.filter((g) => g.classId !== id),
    }));
  };

  const setAttendance = (
    date: string,
    classId: string,
    studentId: string,
    status: AttendanceStatus,
    note?: string,
  ) => {
    setDb((prev) => {
      const existingIdx = prev.attendance.findIndex(
        (a) => a.date === date && a.classId === classId && a.studentId === studentId,
      );
      if (existingIdx >= 0) {
        const updated = [...prev.attendance];
        updated[existingIdx] = {
          ...updated[existingIdx],
          status,
          note: note !== undefined ? note : updated[existingIdx].note,
        };
        return { ...prev, attendance: updated };
      }
      const nextRecord: AttendanceRecord = {
        id: makeId('att'),
        date,
        classId,
        studentId,
        status,
        note,
      };
      return { ...prev, attendance: [...prev.attendance, nextRecord] };
    });
  };

  const markClassAllPresent = (date: string, classId: string, studentIds: string[]) => {
    setDb((prev) => {
      const nextAttendance = [...prev.attendance];
      for (const studentId of studentIds) {
        const idx = nextAttendance.findIndex(
          (a) => a.date === date && a.classId === classId && a.studentId === studentId,
        );
        if (idx >= 0) {
          nextAttendance[idx] = { ...nextAttendance[idx], status: 'Present' };
        } else {
          nextAttendance.push({
            id: makeId('att'),
            date,
            classId,
            studentId,
            status: 'Present',
          });
        }
      }
      return { ...prev, attendance: nextAttendance };
    });
  };

  const upsertGrade = (entry: Omit<GradeEntry, 'id'> & { id?: string }) => {
    setDb((prev) => {
      const existingIdx = prev.grades.findIndex(
        (g) =>
          (entry.id && g.id === entry.id) ||
          (g.studentId === entry.studentId && g.classId === entry.classId && g.term === entry.term),
      );
      if (existingIdx >= 0) {
        const updated = [...prev.grades];
        updated[existingIdx] = {
          ...updated[existingIdx],
          homeworkScore: entry.homeworkScore,
          midtermScore: entry.midtermScore,
          finalScore: entry.finalScore,
          remarks: entry.remarks,
        };
        return { ...prev, grades: updated };
      }
      return {
        ...prev,
        grades: [
          ...prev.grades,
          {
            id: makeId('grd'),
            studentId: entry.studentId,
            classId: entry.classId,
            term: entry.term,
            homeworkScore: entry.homeworkScore,
            midtermScore: entry.midtermScore,
            finalScore: entry.finalScore,
            remarks: entry.remarks,
          },
        ],
      };
    });
  };

  const addInvoice = (invoice: Omit<FeeInvoice, 'id'>) => {
    setDb((prev) => ({
      ...prev,
      fees: [{ ...invoice, id: makeId('fee') }, ...prev.fees],
    }));
  };

  const recordPayment = (invoiceId: string, amountPaid: number) => {
    setDb((prev) => ({
      ...prev,
      fees: prev.fees.map((inv) => {
        if (inv.id !== invoiceId) return inv;
        const nextPaid = Math.min(inv.amount, Math.max(0, inv.paidAmount + amountPaid));
        const fullyPaid = nextPaid >= inv.amount;
        return {
          ...inv,
          paidAmount: nextPaid,
          status: fullyPaid ? 'Paid' : inv.dueDate < TODAY_ISO ? 'Overdue' : 'Pending',
          paidDate: fullyPaid ? TODAY_ISO : inv.paidDate,
        };
      }),
    }));
  };

  const addNotice = (notice: Omit<NoticeItem, 'id'>) => {
    setDb((prev) => ({
      ...prev,
      notices: [{ ...notice, id: makeId('not') }, ...prev.notices],
    }));
  };

  const resetDemoData = () => {
    setDb(INITIAL_SCHOOL_DATA);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_SCHOOL_DATA));
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <SchoolContext.Provider
      value={{
        db,
        addStudent,
        updateStudent,
        deleteStudent,
        addFaculty,
        updateFaculty,
        deleteFaculty,
        addClass,
        deleteClass,
        setAttendance,
        markClassAllPresent,
        upsertGrade,
        addInvoice,
        recordPayment,
        addNotice,
        resetDemoData,
      }}
    >
      {children}
    </SchoolContext.Provider>
  );
}

export function useSchool(): SchoolContextValue {
  const ctx = useContext(SchoolContext);
  if (!ctx) {
    throw new Error('useSchool must be used within a SchoolProvider');
  }
  return ctx;
}

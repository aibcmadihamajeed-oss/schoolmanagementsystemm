export type NavigationSection =
  | 'overview'
  | 'classroom3d'
  | 'students'
  | 'faculty'
  | 'timetable'
  | 'attendance'
  | 'grades'
  | 'fees';

export type StudentStatus = 'Active' | 'Probation' | 'Graduated' | 'Leave';

export interface Student {
  id: string;
  studentCode: string;
  firstName: string;
  lastName: string;
  gradeLevel: number; // 9 to 12
  section: 'A' | 'B' | 'C';
  email: string;
  guardianName: string;
  guardianPhone: string;
  enrollmentDate: string;
  status: StudentStatus;
  advisorId: string;
}

export type FacultyStatus = 'Active' | 'Sabbatical' | 'Part-Time';

export interface FacultyMember {
  id: string;
  facultyCode: string;
  name: string;
  roleTitle: string;
  department: string;
  email: string;
  phone: string;
  officeRoom: string;
  status: FacultyStatus;
  hireDate: string;
}

export type DayOfWeek = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday';

export interface CourseClass {
  id: string;
  courseCode: string;
  subjectName: string;
  department: string;
  gradeLevel: number;
  teacherId: string;
  room: string;
  capacity: number;
  scheduleSlots: {
    day: DayOfWeek;
    startTime: string; // e.g. "08:30"
    endTime: string;   // e.g. "09:25"
  }[];
}

export type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Excused';

export interface AttendanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  classId: string;
  studentId: string;
  status: AttendanceStatus;
  note?: string;
}

export interface GradeEntry {
  id: string;
  studentId: string;
  classId: string;
  term: string;
  homeworkScore: number; // 0-100
  midtermScore: number;  // 0-100
  finalScore: number;    // 0-100
  remarks?: string;
}

export type FeeStatus = 'Paid' | 'Pending' | 'Overdue';

export interface FeeInvoice {
  id: string;
  invoiceNumber: string;
  studentId: string;
  description: string;
  term: string;
  amount: number;
  paidAmount: number;
  dueDate: string;
  paidDate?: string;
  status: FeeStatus;
}

export interface NoticeItem {
  id: string;
  title: string;
  audience: string;
  date: string;
  author: string;
  body: string;
}

export interface SchoolDatabase {
  students: Student[];
  faculty: FacultyMember[];
  classes: CourseClass[];
  attendance: AttendanceRecord[];
  grades: GradeEntry[];
  fees: FeeInvoice[];
  notices: NoticeItem[];
}

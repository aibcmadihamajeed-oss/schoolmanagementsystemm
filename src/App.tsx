import { useState } from 'react';
import { AttendanceView } from './components/AttendanceView';
import { Classroom3DView } from './components/Classroom3DView';
import { FacultyView } from './components/FacultyView';
import { FeesView } from './components/FeesView';
import { GradesView } from './components/GradesView';
import { LayoutShell } from './components/LayoutShell';
import { OverviewView } from './components/OverviewView';
import { StudentsView } from './components/StudentsView';
import { TimetableView } from './components/TimetableView';
import { SchoolProvider } from './context/SchoolContext';
import { NavigationSection } from './types/school';

function SchoolWorkspace() {
  const [activeSection, setActiveSection] = useState<NavigationSection>('overview');
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);

  const handleOpenEnrollStudent = () => {
    setActiveSection('students');
    setEnrollModalOpen(true);
  };

  const primaryActionBySection: Record<
    NavigationSection,
    { label: string; handler: () => void }
  > = {
    overview: { label: 'Enroll Student', handler: handleOpenEnrollStudent },
    classroom3d: { label: 'Enroll Student', handler: handleOpenEnrollStudent },
    students: { label: 'Enroll Student', handler: () => setEnrollModalOpen(true) },
    faculty: { label: 'Take Attendance', handler: () => setActiveSection('attendance') },
    timetable: { label: 'Open Gradebook', handler: () => setActiveSection('grades') },
    attendance: { label: 'Open Gradebook', handler: () => setActiveSection('grades') },
    grades: { label: 'Fees & Tuition', handler: () => setActiveSection('fees') },
    fees: { label: 'Student Directory', handler: () => setActiveSection('students') },
  };

  const currentPrimary = primaryActionBySection[activeSection];

  return (
    <LayoutShell
      activeSection={activeSection}
      onNavigate={setActiveSection}
      primaryActionLabel={currentPrimary.label}
      onPrimaryAction={currentPrimary.handler}
    >
      {activeSection === 'overview' && (
        <OverviewView
          onNavigate={setActiveSection}
          onOpenEnrollStudent={handleOpenEnrollStudent}
        />
      )}
      {activeSection === 'classroom3d' && <Classroom3DView />}
      {activeSection === 'students' && (
        <StudentsView
          externalCreateOpen={enrollModalOpen}
          onCloseExternalCreate={() => setEnrollModalOpen(false)}
          onOpenExternalCreate={() => setEnrollModalOpen(true)}
        />
      )}
      {activeSection === 'faculty' && <FacultyView />}
      {activeSection === 'timetable' && <TimetableView />}
      {activeSection === 'attendance' && <AttendanceView />}
      {activeSection === 'grades' && <GradesView />}
      {activeSection === 'fees' && <FeesView />}
    </LayoutShell>
  );
}

export default function App() {
  return (
    <SchoolProvider>
      <SchoolWorkspace />
    </SchoolProvider>
  );
}

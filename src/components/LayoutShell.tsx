import React, { useState } from 'react';
import {
  BookOpen,
  Box,
  CalendarClock,
  CheckSquare,
  CreditCard,
  GraduationCap,
  LayoutDashboard,
  Menu,
  RotateCcw,
  Users,
  X,
} from 'lucide-react';
import { NavigationSection } from '../types/school';
import { useSchool } from '../context/SchoolContext';
import { Modal } from './Modal';

interface LayoutShellProps {
  activeSection: NavigationSection;
  onNavigate: (section: NavigationSection) => void;
  primaryActionLabel: string;
  onPrimaryAction: () => void;
  children: React.ReactNode;
}

const ACADEMIC_NAV: {
  id: NavigationSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'classroom3d', label: '3D Classroom', icon: Box },
  { id: 'students', label: 'Students', icon: GraduationCap },
  { id: 'faculty', label: 'Faculty & Staff', icon: Users },
  { id: 'timetable', label: 'Classes & Timetable', icon: CalendarClock },
];

const OPERATIONS_NAV: {
  id: NavigationSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'attendance', label: 'Attendance', icon: CheckSquare },
  { id: 'grades', label: 'Grades & Reports', icon: BookOpen },
  { id: 'fees', label: 'Fees & Tuition', icon: CreditCard },
];

const SECTION_LABELS: Record<NavigationSection, string> = {
  overview: 'Overview',
  classroom3d: '3D Teachers & Students',
  students: 'Student Directory',
  faculty: 'Faculty & Staff',
  timetable: 'Classes & Timetable',
  attendance: 'Daily Attendance',
  grades: 'Grades & Report Cards',
  fees: 'Fees & Tuition Ledger',
};

export function LayoutShell({
  activeSection,
  onNavigate,
  primaryActionLabel,
  onPrimaryAction,
  children,
}: LayoutShellProps) {
  const { resetDemoData } = useSchool();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [crestError, setCrestError] = useState(false);

  const handleSelectSection = (section: NavigationSection) => {
    onNavigate(section);
    setMobileMenuOpen(false);
  };

  const renderNavButton = (item: {
    id: NavigationSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }) => {
    const Icon = item.icon;
    const isActive = activeSection === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleSelectSection(item.id)}
        className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm rounded-lg transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#D4AF63] ${
          isActive
            ? 'bg-[#C89D45] text-[#0F1E18] font-semibold shadow-xs'
            : 'text-[#D6D2C4] font-medium hover:bg-[#1B372D] hover:text-white'
        }`}
      >
        <Icon
          className={`w-4 h-4 shrink-0 ${
            isActive ? 'text-[#0F1E18]' : 'text-[#A8B4AE]'
          }`}
        />
        <span className="truncate">{item.label}</span>
      </button>
    );
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#11251E] text-[#F5F2EB] border-r border-[#213B32]">
      <div className="px-5 py-5 border-b border-[#213B32] flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          {!crestError ? (
            <div className="w-10 h-10 rounded-lg bg-[#FAF8F3] p-1 shrink-0 flex items-center justify-center border border-[#C89D45]/40">
              <img
                src="/assets/aistudio/image_583b1a6b.png"
                alt="Commander Public School crest"
                referrerPolicy="no-referrer"
                onError={() => setCrestError(true)}
                className="w-full h-full object-contain"
              />
            </div>
          ) : (
            <div className="w-10 h-10 rounded-lg bg-[#C89D45] text-[#11251E] font-display font-bold text-xs flex items-center justify-center shrink-0">
              CPS
            </div>
          )}
          <div className="min-w-0">
            <div className="text-[15px] font-bold tracking-tight text-white font-display truncate">
              Commander Public
            </div>
            <div className="text-xs text-[#C8B998] truncate">Academic Registry</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-2 text-[#B8C4BE] hover:text-white rounded-lg"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-6 overflow-y-auto" aria-label="Main navigation">
        <div className="space-y-1">
          <div className="px-3.5 pb-1.5 text-xs font-medium text-[#95A79F]">Academics</div>
          {ACADEMIC_NAV.map(renderNavButton)}
        </div>

        <div className="space-y-1">
          <div className="px-3.5 pb-1.5 text-xs font-medium text-[#95A79F]">Operations</div>
          {OPERATIONS_NAV.map(renderNavButton)}
        </div>
      </nav>

      <div className="p-4 border-t border-[#213B32] space-y-3">
        <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#183128] border border-[#28473C]">
          {!avatarError ? (
            <img
              src="/src/assets/images/principal_avatar_1796284657451.jpg"
              alt="Dr. Margaret Hale, School Principal"
              referrerPolicy="no-referrer"
              onError={() => setAvatarError(true)}
              className="w-9 h-9 rounded-lg object-cover border border-[#C89D45]/40 shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-lg bg-[#244539] flex items-center justify-center text-xs font-semibold text-white shrink-0">
              MH
            </div>
          )}
          <div className="min-w-0">
            <div className="text-sm font-medium text-white truncate">Dr. Margaret Hale</div>
            <div className="text-xs text-[#B3C0BA] truncate">Principal · Fall 2026</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setResetModalOpen(true)}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#D6D2C4] hover:text-white bg-[#183128] hover:bg-[#1F3F33] border border-[#28473C] rounded-lg transition-colors whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
          <span>Reset Demo Records</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F6F4EF] text-[#18201D]">
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {/* Mobile slide-over drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-[#11251E]/60 flex"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <aside className="w-72 max-w-[85vw] h-full">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-[#FAF8F3]/95 backdrop-blur-sm border-b border-[#E2DDD0] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#57534E] hover:text-[#18201D] hover:bg-[#EFECE4] rounded-lg"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#646158] whitespace-nowrap hidden sm:inline">
                Commander Public School
              </span>
              <span className="text-[#C8C1B0] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#18201D] font-display truncate">
                {SECTION_LABELS[activeSection]}
              </span>
            </nav>
          </div>

          <button
            type="button"
            onClick={onPrimaryAction}
            className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#163229] hover:bg-[#0F231D] border border-[#244B3E] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#163229]"
          >
            {primaryActionLabel}
          </button>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1360px] w-full mx-auto">
          {children}
        </main>
      </div>

      <Modal
        open={resetModalOpen}
        title="Reset Demo Records"
        subtitle="Restore all student, attendance, gradebook, and tuition ledger entries to the default academic dataset."
        onClose={() => setResetModalOpen(false)}
        maxWidthClass="max-w-md"
      >
        <p className="text-sm text-[#57534E] leading-relaxed mb-6">
          Any custom enrollments, attendance changes, grade edits, or recorded payments stored in your browser will be replaced with the original Fall 2026 records.
        </p>
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setResetModalOpen(false)}
            className="px-4 py-2 text-sm font-medium text-[#57534E] hover:bg-[#EFECE4] rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              resetDemoData();
              setResetModalOpen(false);
            }}
            className="px-4 py-2 text-sm font-medium text-white bg-[#991B1B] hover:bg-[#7F1D1D] rounded-lg transition-colors"
          >
            Reset All Records
          </button>
        </div>
      </Modal>
    </div>
  );
}

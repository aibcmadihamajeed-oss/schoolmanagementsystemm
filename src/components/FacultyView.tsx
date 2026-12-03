import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { FacultyMember, FacultyStatus } from '../types/school';
import { TODAY_ISO } from '../utils/academic';
import { Modal } from './Modal';

const EMPTY_FACULTY: Omit<FacultyMember, 'id'> = {
  facultyCode: '',
  name: '',
  roleTitle: '',
  department: 'Mathematics',
  email: '',
  phone: '',
  officeRoom: '',
  status: 'Active',
  hireDate: TODAY_ISO,
};

export function FacultyView() {
  const { db, addFaculty, updateFaculty, deleteFaculty } = useSchool();
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FacultyMember | null>(null);
  const [formState, setFormState] = useState<Omit<FacultyMember, 'id'>>(EMPTY_FACULTY);

  const departments = useMemo(() => {
    const set = new Set(db.faculty.map((f) => f.department));
    return ['all', ...Array.from(set)];
  }, [db.faculty]);

  const filteredFaculty = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.faculty.filter((f) => {
      if (deptFilter !== 'all' && f.department !== deptFilter) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.roleTitle.toLowerCase().includes(q) ||
        f.department.toLowerCase().includes(q) ||
        f.facultyCode.toLowerCase().includes(q)
      );
    });
  }, [db.faculty, search, deptFilter]);

  const openAdd = () => {
    setEditing(null);
    setFormState({
      ...EMPTY_FACULTY,
      facultyCode: `FAC-${101 + db.faculty.length}`,
    });
    setModalOpen(true);
  };

  const openEdit = (member: FacultyMember) => {
    const { id: _id, ...rest } = member;
    setEditing(member);
    setFormState(rest);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.name.trim()) return;
    if (editing) {
      updateFaculty({ ...formState, id: editing.id });
    } else {
      addFaculty(formState);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search faculty, role, or ID..."
              aria-label="Search faculty"
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50/50 focus:bg-white focus:outline-none focus:border-[#163229]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#EFECE4] rounded-lg overflow-x-auto">
            {departments.map((dept) => (
              <button
                key={dept}
                type="button"
                onClick={() => setDeptFilter(dept)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  deptFilter === dept
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {dept === 'all' ? 'All Departments' : dept}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-[#163229] hover:bg-[#0F231D] rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Faculty Member</span>
        </button>
      </div>

      <div className="bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl overflow-hidden">
        {filteredFaculty.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No faculty members match your filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6E1D5] bg-[#FAF8F3] text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Code</th>
                  <th className="py-3 px-4">Instructor</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Office &amp; Contact</th>
                  <th className="py-3 px-4 text-right">Assigned Classes</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE4] text-sm">
                {filteredFaculty.map((member) => {
                  const classCount = db.classes.filter((c) => c.teacherId === member.id).length;
                  return (
                    <tr key={member.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {member.facultyCode}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{member.name}</div>
                        <div className="text-xs text-slate-500">{member.roleTitle}</div>
                      </td>
                      <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{member.department}</td>
                      <td className="py-3 px-4">
                        <div className="text-xs text-slate-800">{member.officeRoom}</div>
                        <div className="text-xs text-slate-500">{member.email}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-800 tabular-nums">
                        {classCount}
                      </td>
                      <td
                        className={`py-3 px-4 text-xs font-medium whitespace-nowrap ${
                          member.status === 'Active'
                            ? 'text-emerald-700'
                            : member.status === 'Sabbatical'
                            ? 'text-amber-700'
                            : 'text-slate-600'
                        }`}
                      >
                        {member.status}
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(member)}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                            aria-label={`Edit ${member.name}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteFaculty(member.id)}
                            className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
                            aria-label={`Remove ${member.name}`}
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

      <Modal
        open={modalOpen}
        title={editing ? 'Edit Faculty Member' : 'Add Faculty Member'}
        subtitle="Update departmental assignments and campus office details."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="fac-name">
                Full Name
              </label>
              <input
                id="fac-name"
                type="text"
                required
                value={formState.name}
                onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#163229]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="fac-code">
                Faculty Code
              </label>
              <input
                id="fac-code"
                type="text"
                required
                value={formState.facultyCode}
                onChange={(e) => setFormState({ ...formState, facultyCode: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#163229]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="fac-role">
                Role Title
              </label>
              <input
                id="fac-role"
                type="text"
                required
                value={formState.roleTitle}
                onChange={(e) => setFormState({ ...formState, roleTitle: e.target.value })}
                placeholder="e.g. Senior Chemistry Instructor"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#163229]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="fac-dept">
                Department
              </label>
              <select
                id="fac-dept"
                value={formState.department}
                onChange={(e) => setFormState({ ...formState, department: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#163229]"
              >
                <option value="Mathematics">Mathematics</option>
                <option value="Sciences">Sciences</option>
                <option value="Humanities">Humanities</option>
                <option value="Technology">Technology</option>
                <option value="Arts">Arts</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="fac-email">
                Email
              </label>
              <input
                id="fac-email"
                type="email"
                required
                value={formState.email}
                onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#163229]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="fac-phone">
                Phone
              </label>
              <input
                id="fac-phone"
                type="tel"
                value={formState.phone}
                onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#163229]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="fac-office">
                Office Room
              </label>
              <input
                id="fac-office"
                type="text"
                value={formState.officeRoom}
                onChange={(e) => setFormState({ ...formState, officeRoom: e.target.value })}
                placeholder="Founders Hall 204"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#163229]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="fac-status">
                Status
              </label>
              <select
                id="fac-status"
                value={formState.status}
                onChange={(e) => setFormState({ ...formState, status: e.target.value as FacultyStatus })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#163229]"
              >
                <option value="Active">Active</option>
                <option value="Part-Time">Part-Time</option>
                <option value="Sabbatical">Sabbatical</option>
              </select>
            </div>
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
              {editing ? 'Save Changes' : 'Add Faculty'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

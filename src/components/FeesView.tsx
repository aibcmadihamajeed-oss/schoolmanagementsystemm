import React, { useMemo, useState } from 'react';
import { DollarSign, Download, Plus, Search } from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { FeeInvoice, FeeStatus } from '../types/school';
import { TODAY_ISO, exportToCsv, formatCurrency, formatShortDate } from '../utils/academic';
import { Modal } from './Modal';

export function FeesView() {
  const { db, addInvoice, recordPayment } = useSchool();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | FeeStatus>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [paymentTarget, setPaymentTarget] = useState<FeeInvoice | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');

  const [newStudentId, setNewStudentId] = useState(db.students[0]?.id ?? '');
  const [newDescription, setNewDescription] = useState('Spring Term Tuition Deposit');
  const [newAmount, setNewAmount] = useState('2400');
  const [newDueDate, setNewDueDate] = useState('2026-12-20');

  const totals = useMemo(() => {
    const billed = db.fees.reduce((sum, f) => sum + f.amount, 0);
    const collected = db.fees.reduce((sum, f) => sum + f.paidAmount, 0);
    const overdue = db.fees
      .filter((f) => f.status === 'Overdue')
      .reduce((sum, f) => sum + (f.amount - f.paidAmount), 0);
    return {
      billed,
      collected,
      outstanding: Math.max(0, billed - collected),
      overdue,
    };
  }, [db.fees]);

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.fees.filter((inv) => {
      if (statusFilter !== 'all' && inv.status !== statusFilter) return false;
      if (!q) return true;
      const stu = db.students.find((s) => s.id === inv.studentId);
      const stuName = stu ? `${stu.firstName} ${stu.lastName}`.toLowerCase() : '';
      return (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.description.toLowerCase().includes(q) ||
        stuName.includes(q)
      );
    });
  }, [db.fees, db.students, search, statusFilter]);

  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.max(1, Number(newAmount) || 0);
    if (!newStudentId || !newDescription.trim()) return;
    addInvoice({
      invoiceNumber: `INV-2026-${8810 + db.fees.length}`,
      studentId: newStudentId,
      description: newDescription.trim(),
      term: 'Fall 2026',
      amount: amt,
      paidAmount: 0,
      dueDate: newDueDate,
      status: newDueDate < TODAY_ISO ? 'Overdue' : 'Pending',
    });
    setCreateOpen(false);
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentTarget) return;
    const amt = Math.max(1, Number(paymentAmount) || 0);
    recordPayment(paymentTarget.id, amt);
    setPaymentTarget(null);
    setPaymentAmount('');
  };

  const handleExport = () => {
    exportToCsv(
      'oakwood_tuition_ledger.csv',
      ['Invoice', 'Student', 'Description', 'Amount', 'Paid', 'Balance', 'Due Date', 'Status'],
      filteredInvoices.map((inv) => {
        const stu = db.students.find((s) => s.id === inv.studentId);
        return [
          inv.invoiceNumber,
          stu ? `${stu.firstName} ${stu.lastName}` : 'Unknown',
          inv.description,
          inv.amount,
          inv.paidAmount,
          inv.amount - inv.paidAmount,
          inv.dueDate,
          inv.status,
        ];
      }),
    );
  };

  return (
    <div className="space-y-5">
      {/* Financial Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Total Billed (Fall 2026)</div>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1.5">
            {formatCurrency(totals.billed)}
          </div>
        </div>
        <div className="bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Collected To Date</div>
          <div className="text-2xl font-bold font-mono text-emerald-700 tabular-nums mt-1.5">
            {formatCurrency(totals.collected)}
          </div>
        </div>
        <div className="bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Outstanding Balance</div>
          <div className="text-2xl font-bold font-mono text-amber-700 tabular-nums mt-1.5">
            {formatCurrency(totals.outstanding)}
          </div>
        </div>
        <div className="bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Overdue Receivables</div>
          <div className="text-2xl font-bold font-mono text-red-700 tabular-nums mt-1.5">
            {formatCurrency(totals.overdue)}
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search invoice # or student..."
              aria-label="Search invoices"
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50/50 focus:bg-white focus:outline-none focus:border-[#163229]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#EFECE4] rounded-lg">
            {(['all', 'Paid', 'Pending', 'Overdue'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st === 'all' ? 'All Invoices' : st}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-[#163229] hover:bg-[#0F231D] rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Invoice</span>
          </button>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-[#FFFEFA] border border-[#DDD7C8] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E6E1D5] bg-[#FAF8F3] text-xs font-medium text-slate-500">
                <th className="py-3 px-5">Invoice #</th>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Fee Description</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4 text-right">Billed</th>
                <th className="py-3 px-4 text-right">Paid</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE4] text-sm">
              {filteredInvoices.map((inv) => {
                const stu = db.students.find((s) => s.id === inv.studentId);
                const balance = inv.amount - inv.paidAmount;
                return (
                  <tr key={inv.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {inv.invoiceNumber}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">
                        {stu ? `${stu.firstName} ${stu.lastName}` : 'Unknown Student'}
                      </div>
                      <div className="text-xs text-slate-500">
                        {stu ? `Grade ${stu.gradeLevel} · ${stu.studentCode}` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{inv.description}</td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {formatShortDate(inv.dueDate)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-900 tabular-nums">
                      {formatCurrency(inv.amount)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {formatCurrency(inv.paidAmount)}
                    </td>
                    <td
                      className={`py-3 px-4 text-xs font-medium whitespace-nowrap ${
                        inv.status === 'Paid'
                          ? 'text-emerald-700'
                          : inv.status === 'Overdue'
                          ? 'text-red-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {inv.status}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      {balance > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setPaymentTarget(inv);
                            setPaymentAmount(String(balance));
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#163229] hover:bg-[#EFECE4] rounded-md transition-colors"
                        >
                          <DollarSign className="w-3.5 h-3.5" />
                          <span>Record Payment</span>
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Settled</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Invoice Modal */}
      <Modal
        open={createOpen}
        title="Create Tuition or Fee Invoice"
        subtitle="Issue a new billing item to a student ledger."
        onClose={() => setCreateOpen(false)}
      >
        <form onSubmit={handleCreateInvoice} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="inv-student">
              Student
            </label>
            <select
              id="inv-student"
              value={newStudentId}
              onChange={(e) => setNewStudentId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#163229]"
            >
              {db.students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.firstName} {s.lastName} ({s.studentCode} · Grade {s.gradeLevel})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="inv-desc">
              Description
            </label>
            <input
              id="inv-desc"
              type="text"
              required
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#163229]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="inv-amount">
                Amount (USD)
              </label>
              <input
                id="inv-amount"
                type="number"
                min={1}
                required
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#163229]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="inv-due">
                Due Date
              </label>
              <input
                id="inv-due"
                type="date"
                required
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#163229]"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EFECE4] rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#163229] hover:bg-[#0F231D] rounded-lg"
            >
              Issue Invoice
            </button>
          </div>
        </form>
      </Modal>

      {/* Record Payment Modal */}
      <Modal
        open={paymentTarget !== null}
        title="Record Tuition Payment"
        subtitle={
          paymentTarget
            ? `${paymentTarget.invoiceNumber} · Remaining balance ${formatCurrency(
                paymentTarget.amount - paymentTarget.paidAmount,
              )}`
            : ''
        }
        onClose={() => setPaymentTarget(null)}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="pay-amount">
              Payment Amount (USD)
            </label>
            <input
              id="pay-amount"
              type="number"
              min={1}
              max={paymentTarget ? paymentTarget.amount - paymentTarget.paidAmount : undefined}
              required
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#163229]"
            />
          </div>
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setPaymentTarget(null)}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EFECE4] rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#163229] hover:bg-[#0F231D] rounded-lg"
            >
              Apply Payment
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

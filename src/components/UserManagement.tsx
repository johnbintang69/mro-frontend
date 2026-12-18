import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { CheckCircle, Trash2 } from 'lucide-react';
import { DEPARTMENTS } from '../services/mroApi';
import { SquareLoader } from './SquareLoader';
import { ConfirmModal } from './ConfirmModal';

interface UserManagementProps {
  lang: 'ID' | 'EN' | 'CN';
  theme: 'light' | 'dark';
  currentDept: string;
}

const LABELS = {
  ID: {
    title: 'Manajemen Pengguna',
    subtitle: 'Kelola akun pengguna internal dengan status aktif/nonaktif',
    searchPlaceholder: 'Cari Nama, Email, atau NIK...',
    filterDept: 'Filter Departemen',
    allDept: 'Semua Departemen',
    no: 'No', name: 'Nama', email: 'Email/NIK', dept: 'Departemen RBAC', status: 'Status',
    select: 'PILIH', add: '+ Tambah User', btnAdd: 'Add new', btnEdit: 'Edit / Ubah Status', btnDelete: 'Delete / Hapus', edit: 'Edit', delete: 'Hapus', confirmTitle: 'Konfirmasi Penghapusan User', confirmDesc: 'Akun user ini akan dihapus secara permanen dari sistem.', btnCancel: 'Batal', confirmDelete: 'Yakin hapus?', yes: 'Ya', cancel: 'Batal',
    showing: 'Menampilkan', of: 'dari', rows: 'Baris', go: 'hal', page: 'Hal.',
    active: 'Aktif', inactive: 'Nonaktif', viewAll: 'Lihat Semua',
  },
  EN: {
    title: 'User Management',
    subtitle: 'Manage internal user accounts with active/inactive status',
    searchPlaceholder: 'Search Name, Email, or NIK...',
    filterDept: 'Filter Department',
    allDept: 'All Departments',
    no: 'No', name: 'Name', email: 'Email/NIK', dept: 'Department RBAC', status: 'Status',
    select: 'SELECT', add: '+ Add User', btnAdd: 'Add new', btnEdit: 'Edit / Toggle Status', btnDelete: 'Delete / Hapus', edit: 'Edit', delete: 'Delete', confirmTitle: 'Confirm User Deletion', confirmDesc: 'This user account will be permanently removed from the system.', btnCancel: 'Cancel', confirmDelete: 'Are you sure?', yes: 'Yes', cancel: 'No',
    showing: 'Showing', of: 'of', rows: 'rows', go: 'page', page: 'Page',
    active: 'Active', inactive: 'Inactive', viewAll: 'View All',
  },
  CN: {
    title: '管理用户账户',
    subtitle: '管理内部用户账户的状态（活动/非活动）',
    searchPlaceholder: '搜索姓名、邮箱或NIK...',
    filterDept: '筛选部门',
    allDept: '所有部门',
    no: '序号', name: '姓名', email: '邮箱/NIK', dept: 'RBAC部门', status: '状态',
    select: '选择', add: '+ 添加用户', btnAdd: '新增', btnEdit: '编辑 / 更改状态', btnDelete: '删除', edit: '编辑', delete: '删除', confirmTitle: '确认删除用户', confirmDesc: '此用户账户将从系统中永久删除。', btnCancel: '取消', confirmDelete: '确认删除？', yes: '是', cancel: '否',
    showing: '显示', of: '共', rows: '行', go: '页', page: '页.',
    active: '活跃', inactive: '非活跃', viewAll: '查看全部',
  },
};

const PAGE_SIZES = [5, 10, 25, 50, 100, 500];

const SEED_USERS = [
  { id: 1, name: 'Bintang Ilham Kurniawan', email: 'bintang@tmai.co.id', dept: 'IT', status: 'Aktif' },
  { id: 2, name: 'Hardi Sukoco', email: 'hardi@tmai.co.id', dept: 'IT', status: 'Aktif' },
  { id: 3, name: 'Ahmad Fauzi', email: 'ahmad@tmai.co.id', dept: 'CELL-EQUIPMENT', status: 'Aktif' },
  { id: 4, name: 'Dedi Setiawan', email: 'dedi@tmai.co.id', dept: 'FACILITY', status: 'Aktif' },
  { id: 5, name: 'Siti Nurhaliza', email: 'siti@tmai.co.id', dept: 'FINANCE', status: 'Aktif' },
  { id: 6, name: 'Joko Susilo', email: 'joko@tmai.co.id', dept: 'HRGA', status: 'Aktif' },
  { id: 7, name: 'Ratna Dewi', email: 'ratna@tmai.co.id', dept: 'HRGA', status: 'Nonaktif' },
  { id: 8, name: 'Anita Rahmawati', email: 'anita@tmai.co.id', dept: 'HRGS', status: 'Aktif' },
];

export const UserManagement: React.FC<UserManagementProps> = ({ lang, theme, currentDept }) => {
  const isDarkMode = theme === 'dark';
  const [query, setQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState<string>('');
  const [pageSize, setPageSize] = useState(25);
  const [currentPage, setCurrentPage] = useState(1);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addName, setAddName] = useState('');
  const [addEmail, setAddEmail] = useState('');
  const [addDept, setAddDept] = useState(currentDept);
  const [users, setUsers] = useState(SEED_USERS);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);

  const triggerLoading = () => {
    setIsLoading(true);
    setTimeout(() => setIsLoading(false), 350);
  };

  const handleAddUser = () => {
    if (!addName.trim() || !addEmail.trim()) return;
    setIsSubmitting(true);
    setTimeout(() => {
      setUsers(prev => [...prev, {
        id: Date.now(),
        name: addName.trim(),
        email: addEmail.trim(),
        dept: addDept,
        status: 'Aktif',
      }]);
      setAddName(''); setAddEmail(''); setAddDept(currentDept);
      setIsSubmitting(false);
      setShowAddModal(false);
    }, 450);
  };

  const handleToggleStatus = (id: number) => {
    setIsSubmitting(true);
    setTimeout(() => {
      setUsers(prev => prev.map(u => u.id === id ? { ...u, status: u.status === 'Aktif' ? 'Nonaktif' : 'Aktif' } : u));
      setIsSubmitting(false);
    }, 400);
  };

  const handleDeleteUser = (id: number) => {
    setShowDeleteModal(true);
  };
  const t = LABELS[lang];
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const filteredUsers = useMemo(() => {
    const q = query.toLowerCase();
    return users.filter(u => {
      const matchQuery = u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.dept.toLowerCase().includes(q) ||
        u.status.toLowerCase().includes(q);
      const matchDept = deptFilter === '' || u.dept === deptFilter;
      return matchQuery && matchDept;
    });
  }, [query, deptFilter, users]);

  const totalPages = Math.ceil(filteredUsers.length / pageSize) || 1;
  const startRow = (currentPage - 1) * pageSize + 1;
  const endRow = Math.min(currentPage * pageSize, filteredUsers.length);
  const pagedUsers = filteredUsers.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const nameOf = (user: any) => user.name;

  return (
    <div className="space-y-4">
      <div className="rounded-xl p-5 border shadow-sm"
           style={{ backgroundColor: 'var(--color-bg-card)', borderColor: 'var(--color-border)' }}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold">{t.title}</h2>
        </div>
        <p className="text-[11px] mb-3" style={{ color: 'var(--color-text-secondary)' }}>{t.subtitle}</p>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: 'var(--color-text-secondary)' }} />
            <input type="text" value={query}
                     onChange={e => { setQuery(e.target.value); setCurrentPage(1); triggerLoading(); }}
                     placeholder={t.searchPlaceholder}
                     className={`w-full rounded-lg pl-10 pr-4 py-2.5 border text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${isDarkMode ? "bg-neutral-900 border-neutral-700 text-neutral-100 placeholder-neutral-500" : "bg-white border-slate-300 text-slate-900"}`} />
            </div>
            <select
              value={deptFilter}
              onChange={e => { setDeptFilter(e.target.value); setCurrentPage(1); triggerLoading(); }}
            className={`rounded-lg px-3 py-2.5 border text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:w-56 ${isDarkMode ? "bg-neutral-800 border-neutral-700 text-neutral-100" : "bg-white border-slate-300 text-slate-900"}`}
            title={t.filterDept}>
            <option value="">{t.allDept}</option>
            {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>

        
        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <button onClick={() => setShowAddModal(true)}
                  className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-white transition-all hover:opacity-90 shadow-sm active:scale-95"
                  style={{ backgroundColor: '#0284C7' }}>
            <span className="text-sm">+</span> {t.btnAdd}
          </button>
          
          <button disabled={!selectedId}
                  onClick={() => {
                    const user = users.find(u => u.id === selectedId);
                    if (user) handleToggleStatus(user.id);
                  }}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-all shadow-sm active:scale-95 border ${
                    selectedId 
                    ? (isDarkMode ? 'bg-neutral-800 border-neutral-700 text-neutral-200 hover:bg-neutral-700' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50') 
                    : 'opacity-40 cursor-not-allowed'
                  }`}>
            <CheckCircle size={14} className={selectedId ? "text-blue-500" : ""} /> {t.btnEdit}
          </button>

          <button disabled={!selectedId}
                  onClick={() => selectedId && handleDeleteUser(selectedId)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-all shadow-sm active:scale-95 border ${
                    selectedId 
                    ? (isDarkMode ? 'bg-rose-950/30 border-rose-900/50 text-rose-400 hover:bg-rose-900/40' : 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100') 
                    : 'opacity-40 cursor-not-allowed'
                  }`}>
            <Trash2 size={14} /> {t.btnDelete}
          </button>
        </div>

        {/* Pagination Bar (Top) */}
        <div className={`flex flex-wrap items-center justify-between gap-3 mb-3 px-4 py-2.5 rounded-xl border ${isDarkMode ? 'bg-neutral-900/80 border-neutral-800 text-neutral-400' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
          <div className="text-[11px] font-mono">
            {t.showing} <span className={`font-bold ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>{startRow} - {endRow}</span> {t.of} {filteredUsers.length}
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold">
              <span>{lang === 'ID' ? 'Tampilkan' : lang === 'CN' ? '显示' : 'Show'}</span>
              <select value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}
                      className={`rounded px-1.5 py-0.5 border text-xs focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 ${isDarkMode ? "bg-neutral-800 border-neutral-700 text-neutral-100" : "bg-white border-slate-300 text-slate-900"}`}>
                {PAGE_SIZES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <span>{t.rows}</span>
            </div>
            <div className={`flex items-center border rounded overflow-hidden ${isDarkMode ? "border-neutral-700" : "border-slate-300"}`}>
              <button onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                      disabled={currentPage === 1}
                      className={`px-2 py-1.5 disabled:opacity-30 transition-colors border-r ${isDarkMode ? "border-neutral-700 hover:bg-neutral-800" : "border-slate-300 hover:bg-slate-100"}`}>
                <ChevronLeft size={14} />
              </button>
              <div className={`px-3 py-1.5 text-[11px] font-bold ${isDarkMode ? "bg-neutral-800 text-neutral-100" : "bg-white text-slate-900"}`}>
                {currentPage} {t.page} {totalPages}
              </div>
              <button onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                      disabled={currentPage >= totalPages}
                      className={`px-2 py-1.5 disabled:opacity-30 transition-colors border-l ${isDarkMode ? "border-neutral-700 hover:bg-neutral-800" : "border-slate-300 hover:bg-slate-100"}`}>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>

        <div className="relative overflow-auto max-h-[68vh] rounded-t-xl border border-slate-200 dark:border-neutral-800 table-scrollbar">
          {isLoading && (
            <div className={`absolute inset-0 z-40 flex items-center justify-center backdrop-blur-[1px] ${isDarkMode ? 'bg-neutral-900/75' : 'bg-white/75'}`}>
              <SquareLoader label={lang === 'ID' ? 'Memuat data...' : lang === 'CN' ? '加载数据中...' : 'Loading data...'} />
            </div>
          )}
          <table className="w-full text-xs border-separate border-spacing-0 min-w-[900px]">
            <thead className="text-[11px] font-bold uppercase tracking-wider">
              <tr>
                <th className="sticky top-0 left-0 z-30 px-4 py-3.5 text-center whitespace-nowrap bg-[#1e4068] text-white dark:bg-neutral-800 dark:text-neutral-100 border-b border-slate-300 dark:border-neutral-700">{t.select}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-center whitespace-nowrap bg-[#1e4068] text-white dark:bg-neutral-800 dark:text-neutral-100 border-b border-slate-300 dark:border-neutral-700">{t.no}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-left whitespace-nowrap bg-[#1e4068] text-white dark:bg-neutral-800 dark:text-neutral-100 border-b border-slate-300 dark:border-neutral-700">{t.name}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-left whitespace-nowrap bg-[#1e4068] text-white dark:bg-neutral-800 dark:text-neutral-100 border-b border-slate-300 dark:border-neutral-700">{t.email}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-center whitespace-nowrap bg-[#1e4068] text-white dark:bg-neutral-800 dark:text-neutral-100 border-b border-slate-300 dark:border-neutral-700">{t.dept}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-center whitespace-nowrap bg-[#1e4068] text-white dark:bg-neutral-800 dark:text-neutral-100 border-b border-slate-300 dark:border-neutral-700">{t.status}</th>
              </tr>
            </thead>
            <tbody className="[&>tr>td]:border-b [&>tr>td]:border-slate-200 dark:[&>tr>td]:border-neutral-800">
              {filteredUsers.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-6 text-center" style={{ color: 'var(--color-text-secondary)' }}>—</td></tr>
              )}
              {pagedUsers.map((user, idx) => {
                return (
                  <tr key={user.id} 
                      onClick={() => setSelectedId(user.id)}
                      className={`cursor-pointer transition-colors ${selectedId === user.id ? (isDarkMode ? 'bg-blue-900/20' : 'bg-blue-50/50') : 'hover:bg-slate-50 dark:hover:bg-neutral-800/30'}`}>
                    <td className="px-4 py-3.5 text-center whitespace-nowrap align-middle">
                      <input type="radio" checked={selectedId === user.id} onChange={() => setSelectedId(user.id)}
                             className="w-3.5 h-3.5 cursor-pointer accent-blue-600" />
                    </td>
                    <td className={`sticky left-0 z-10 px-4 py-3.5 text-center whitespace-nowrap align-middle font-mono text-neutral-500 ${isDarkMode ? 'bg-neutral-900' : 'bg-white'}`}>{startRow + idx}</td>
                    <td className="px-4 py-3.5 text-left whitespace-nowrap align-middle font-semibold">{nameOf(user)}</td>
                    <td className="px-4 py-3.5 text-left whitespace-nowrap align-middle font-mono">{user.email}</td>
                    <td className="px-4 py-3.5 text-center whitespace-nowrap align-middle">{user.dept}</td>
                    <td className="px-4 py-3.5 text-center whitespace-nowrap align-middle">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${user.status === "Aktif" ? (isDarkMode ? "bg-emerald-950/60 text-emerald-300 border border-emerald-800" : "bg-emerald-50 text-emerald-700 border border-emerald-200") : (isDarkMode ? "bg-rose-950/60 text-rose-300 border border-rose-800" : "bg-rose-50 text-rose-700 border border-rose-200")}`}>
                        {user.status === 'Aktif' ? t.active : t.inactive}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

      </div>

      {/* Add User Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto bg-black/60 animate-in fade-in duration-200">
          <div className={`w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden rounded-2xl shadow-2xl border ${isDarkMode ? 'bg-neutral-900 border-neutral-800 text-neutral-100' : 'bg-white border-slate-200 text-slate-900'}`}>
            <div className="shrink-0 flex items-center justify-between gap-2 px-6 py-4 border-b" style={{ borderColor: 'var(--color-border)' }}>
              <h3 className="font-bold text-sm">{t.add}</h3>
              <button type="button" onClick={() => setShowAddModal(false)} className="p-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors">
                <X size={18} className="text-neutral-400" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              <div>
                <label className="text-[11px] font-bold mb-1.5 block text-neutral-600 dark:text-neutral-400">{t.name}</label>
                <input type="text" value={addName} onChange={e => setAddName(e.target.value)}
                       placeholder={t.searchPlaceholder.split(',')[0]}
                       className={`w-full rounded-lg px-3 py-2 border text-xs ${isDarkMode ? 'bg-neutral-800 border-neutral-700 text-neutral-100' : 'bg-white border-slate-300 text-slate-900'}`} />
              </div>
              <div>
                <label className="text-[11px] font-bold mb-1.5 block text-neutral-600 dark:text-neutral-400">{t.email}</label>
                <input type="email" value={addEmail} onChange={e => setAddEmail(e.target.value)}
                       placeholder="user@tmai.co.id"
                       className={`w-full rounded-lg px-3 py-2 border text-xs ${isDarkMode ? 'bg-neutral-800 border-neutral-700 text-neutral-100' : 'bg-white border-slate-300 text-slate-900'}`} />
              </div>
              <div>
                <label className="text-[11px] font-bold mb-1.5 block text-neutral-600 dark:text-neutral-400">{t.dept}</label>
                <select value={addDept} onChange={e => setAddDept(e.target.value)}
                        className={`w-full rounded-lg px-3 py-2 border text-xs ${isDarkMode ? 'bg-neutral-800 border-neutral-700 text-neutral-100' : 'bg-white border-slate-300 text-slate-900'}`}>
                  {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
            </div>
            <div className="shrink-0 flex justify-end gap-3 px-6 py-4 border-t" style={{ borderColor: 'var(--color-border)', backgroundColor: isDarkMode ? '#18181B' : '#F9FAFB' }}>
              <button type="button" onClick={() => setShowAddModal(false)}
                      className={`px-4 py-2 rounded-lg text-xs font-bold border ${isDarkMode ? 'bg-neutral-800 border-neutral-700 text-neutral-300 hover:bg-neutral-700' : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'}`}>
                {t.cancel}
              </button>
              <button type="button" onClick={handleAddUser}
                      className="px-6 py-2 rounded-lg text-xs font-bold text-white" style={{ backgroundColor: '#0284C7' }}>
                {t.yes === 'Ya' ? 'Simpan' : t.yes}
              </button>
            </div>
          </div>
        </div>
      )}
      {isSubmitting && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-[1px]">
          <div className={`px-8 py-6 rounded-2xl shadow-2xl border ${isDarkMode ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-slate-200'}`}>
            <SquareLoader label={lang === 'ID' ? 'Memproses...' : lang === 'CN' ? '处理中...' : 'Processing...'} />
          </div>
        </div>
      )}
      {toast && (
        <div className="fixed bottom-5 right-5 z-[80] rounded-lg px-4 py-3 text-xs font-bold shadow-xl"
             style={{ backgroundColor: 'var(--color-bg-card)', color: 'var(--color-text-primary)', border: '1px solid var(--color-border)' }}>
          {toast}
        </div>
      )}
      <ConfirmModal
        open={showDeleteModal}
        isDarkMode={isDarkMode}
        title={t.confirmTitle}
        description={t.confirmDesc}
        confirmLabel={lang === 'ID' ? 'Ya, Hapus' : lang === 'CN' ? '确认删除' : 'Yes, Delete'}
        cancelLabel={t.btnCancel}
        details={(() => {
          const user = users.find(u => u.id === selectedId);
          if (!user) return [];
          return [
            { label: t.name, value: user.name },
            { label: t.email, value: user.email },
          ];
        })()}
        onConfirm={() => {
          if (!selectedId) return;
          setShowDeleteModal(false);
          setIsSubmitting(true);
          setTimeout(() => {
            setUsers(prev => prev.filter(u => u.id !== selectedId));
            setSelectedId(null);
            setIsSubmitting(false);
          }, 400);
        }}
        onCancel={() => setShowDeleteModal(false)}
      />
    </div>
  );
};
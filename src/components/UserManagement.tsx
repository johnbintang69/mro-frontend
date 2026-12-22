import React, { useState, useMemo } from 'react';
import { Search, X, SearchX } from 'lucide-react';
import { CheckCircle, Trash2 } from 'lucide-react';
import { DEPARTMENTS } from '../services/mroApi';
import { SquareLoader } from './SquareLoader';
import { ConfirmModal } from './ConfirmModal';
import { PaginationToolbar } from './PaginationToolbar';
import { CustomSelect } from './CustomSelect';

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
    showing: 'Menampilkan', of: 'dari', rows: 'Baris', go: 'hal', page: 'Halaman', data: 'Data', show: 'Tampilkan',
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
    showing: 'Showing', of: 'of', rows: 'rows', go: 'page', page: 'Page', data: 'Records', show: 'Show',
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
    showing: '显示', of: '共', rows: '行', go: '页', page: '页', data: '记录数', show: '显示',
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
      <div className="glass-surface rounded-xl p-5 border relative z-30"
           style={{ borderColor: 'var(--color-border)' }}>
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
                     className="glass-input w-full rounded-lg pl-10 pr-4 py-2.5 border text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" />
            </div>
            <CustomSelect
              value={deptFilter}
              onChange={val => { setDeptFilter(val); setCurrentPage(1); triggerLoading(); }}
              options={[
                { value: '', label: t.allDept },
                ...DEPARTMENTS.map(d => ({ value: d, label: d }))]}
              placeholder={t.allDept}
              className="sm:w-56"
              ariaLabel={t.filterDept}
            />
        </div>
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
                    ? (isDarkMode ? 'glass-pill' : 'glass-btn-secondary border-slate-300 text-slate-700 hover:bg-white/50 dark:hover:bg-white/[0.07]') 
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

        {/* Pagination + Tabel dalam 1 container glass */}
        <div className="glass-surface rounded-2xl overflow-hidden relative z-10">
        <PaginationToolbar
          startRow={startRow}
          endRow={endRow}
          total={filteredUsers.length}
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={pageSize}
          pageSizeOptions={PAGE_SIZES}
          onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }}
          onPrev={() => setCurrentPage(Math.max(1, currentPage - 1))}
          onNext={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
          recordsLabel={t.data}
          ofLabel={t.of}
          pageLabel={t.page}
          showLabel={t.show}
          rowsLabel={t.rows}
        />

        <div className="relative overflow-auto max-h-[68vh] table-scrollbar">
          {isLoading && (
            <div className={`absolute inset-0 z-40 flex items-center justify-center backdrop-blur-[1px] ${isDarkMode ? 'bg-slate-900/60' : 'bg-white/75'}`}>
              <SquareLoader label={lang === 'ID' ? 'Memuat data...' : lang === 'CN' ? '加载数据中...' : 'Loading data...'} />
            </div>
          )}
          <table className="w-full text-xs border-separate border-spacing-0 min-w-[900px]">
            <thead className="text-[11px] font-bold uppercase tracking-wider">
              <tr>
                <th className="sticky top-0 left-0 z-30 px-4 py-3.5 text-center whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.select}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-center whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.no}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-left whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.name}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-left whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.email}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-center whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.dept}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-center whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.status}</th>
              </tr>
            </thead>
            <tbody className="[&>tr>td]:border-b [&>tr>td]:border-slate-200 dark:[&>tr>td]:border-neutral-800">
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12">
                    <div className="flex flex-col items-center justify-center gap-2 text-center">
                      <div className="w-12 h-12 rounded-full bg-slate-100/70 dark:bg-white/[0.06] border border-slate-200/70 dark:border-white/15 flex items-center justify-center text-slate-400 dark:text-neutral-500">
                        <SearchX size={22} />
                      </div>
                      <span className="text-sm font-medium text-slate-700 dark:text-neutral-200">{lang === 'ID' ? 'Pengguna tidak ditemukan' : lang === 'CN' ? '未找到用户' : 'No users found'}</span>
                      <span className="text-xs text-slate-500 dark:text-neutral-400">
                        {lang === 'ID' ? 'Coba ubah kata kunci atau filter departemen' : lang === 'CN' ? '请尝试更改关键字或部门筛选' : 'Try changing keywords or department filter'}
                      </span>
                      <button onClick={() => { setQuery(''); setDeptFilter(''); setCurrentPage(1); }}
                              className="glass-btn-secondary mt-2 inline-flex items-center gap-1.5 px-3 h-8 rounded-lg text-xs font-semibold border border-slate-300 dark:border-neutral-700 transition-colors">
                        {lang === 'ID' ? 'Reset Filter' : lang === 'CN' ? '重置筛选' : 'Reset Filter'}
                      </button>
                    </div>
                  </td>
                </tr>
              )}
              {pagedUsers.map((user, idx) => {
                return (
                  <tr key={user.id} 
                      onClick={() => setSelectedId(user.id)}
                      className={`cursor-pointer transition-colors ${selectedId === user.id ? (isDarkMode ? 'bg-blue-900/20' : 'bg-blue-50/50') : 'hover:bg-white/45 dark:hover:bg-white/[0.07]'}`}>
                    <td className="px-4 py-3.5 text-center whitespace-nowrap align-middle">
                      <input type="radio" checked={selectedId === user.id} onChange={() => setSelectedId(user.id)}
                             className="w-3.5 h-3.5 cursor-pointer accent-blue-600" />
                    </td>
                    <td className="sticky left-0 z-10 px-4 py-3.5 text-center whitespace-nowrap align-middle font-mono text-neutral-500 bg-transparent">{startRow + idx}</td>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto glass-modal-backdrop animate-in fade-in duration-200">
          <div className={`w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden rounded-2xl border animate-in zoom-in-95 duration-200 glass-modal ${isDarkMode ? 'text-neutral-100' : 'text-slate-900'}`}>
            <div className="shrink-0 flex items-center justify-between gap-2 px-6 py-4 border-b border-slate-200/60 dark:border-white/10">
              <h3 className="font-bold text-sm">{t.add}</h3>
              <button type="button" onClick={() => setShowAddModal(false)} className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer">
                              <X size={18} />
                            </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              <div>
                <label className="text-[11px] font-bold mb-1.5 block text-neutral-600 dark:text-neutral-400">{t.name}</label>
                <input type="text" value={addName} onChange={e => setAddName(e.target.value)}
                       placeholder={t.searchPlaceholder.split(',')[0]}
                       className={`w-full rounded-lg px-3 py-2 border text-xs transition-colors hover:border-slate-400/80 dark:hover:border-white/30 focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500 ${isDarkMode ? 'bg-white/[0.09]/50 border-white/15 text-neutral-100' : 'bg-white/60 border-slate-300/70 text-slate-900'}`} />
              </div>
              <div>
                <label className="text-[11px] font-bold mb-1.5 block">{t.email}</label>
                <input type="email" value={addEmail} onChange={e => setAddEmail(e.target.value)}
                       placeholder="user@tmai.co.id"
                       className={`w-full rounded-lg px-3 py-2 border text-xs transition-colors hover:border-slate-400/80 dark:hover:border-white/30 focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500 ${isDarkMode ? 'bg-white/[0.09]/50 border-white/15 text-neutral-100' : 'bg-white/60 border-slate-300/70 text-slate-900'}`} />
              </div>
              <div>
                <label className="text-[11px] font-bold mb-1.5 block">{t.dept}</label>
                <CustomSelect
                  value={addDept}
                  onChange={val => setAddDept(val)}
                  options={DEPARTMENTS.map(d => ({ value: d, label: d }))}
                  placeholder=""
                  className={isDarkMode ? '' : 'w-full'}
                />
              </div>
            </div>
            <div className="shrink-0 flex justify-end gap-3 px-6 py-4 border-t border-slate-200/60 dark:border-white/10 bg-white/50 dark:bg-white/[0.08]">
              <button type="button" onClick={() => setShowAddModal(false)}
                      className="px-4 py-2 rounded-lg text-xs font-bold border transition-colors bg-white/70 hover:bg-slate-100/90 text-slate-700 border-slate-300/70 glass-pill">
                    {t.cancel}
                  </button>
                  <button type="button" onClick={handleAddUser}
                          className="px-6 py-2 rounded-lg text-xs font-bold text-white transition-colors bg-sky-600 hover:bg-sky-700 disabled:opacity-50 disabled:cursor-not-allowed">
                {t.yes === 'Ya' ? 'Simpan' : t.yes}
              </button>
            </div>
          </div>
        </div>
      )}
      {isSubmitting && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center glass-modal-backdrop">
          <div className={`px-8 py-6 rounded-2xl border glass-modal ${isDarkMode ? 'text-neutral-100' : 'text-slate-900'}`}>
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
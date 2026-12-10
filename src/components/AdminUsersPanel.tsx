import React, { useEffect, useState } from 'react';
import { fetchAdminUsers, type AdminUsers } from '../lib/adminUsers';

const fa = (n: number) => n.toLocaleString('fa-IR');

const AdminUsersPanel: React.FC<{ adminKey: string }> = ({ adminKey }) => {
  const [data, setData] = useState<AdminUsers | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    fetchAdminUsers(adminKey).then((d) => { setData(d); setFailed(d === null); });
  }, [adminKey]);

  const stats: [string, number | undefined][] = [
    ['کل کاربران', data?.total],
    ['ثبت‌نام امروز', data?.joined_today],
    ['ثبت‌نام ۷ روز اخیر', data?.joined_7d],
    ['ثبت‌نام ۳۰ روز اخیر', data?.joined_30d],
    ['فعال در ۷ روز اخیر', data?.active_7d],
  ];

  return (
    <div className="mb-8">
      <h2 className="text-lg font-bold text-violet-700 mb-3">کاربران</h2>
      {failed && <p className="text-sm text-red-500 mb-2">آمار کاربران دریافت نشد.</p>}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-3">
        {stats.map(([label, value]) => (
          <div key={label} className="bg-white rounded-2xl border border-gray-200 p-4 text-center">
            <p className="text-2xl font-extrabold text-gray-800">{value === undefined ? '—' : fa(value)}</p>
            <p className="text-xs text-gray-500">{label}</p>
          </div>
        ))}
      </div>
      {data && (
        <button onClick={() => setOpen((v) => !v)} className="text-sm font-bold text-violet-600 mb-2">
          {open ? 'بستن فهرست کاربران' : 'نمایش فهرست کاربران'}
        </button>
      )}
      {open && data && (
        <div className="bg-white rounded-2xl border border-gray-200 overflow-auto max-h-96">
          <table className="w-full text-sm text-right">
            <thead className="text-gray-400 sticky top-0 bg-white">
              <tr>
                {['نام', 'نام کاربری', 'مدرسه', 'تلفن', 'تاریخ ثبت‌نام'].map((h) => <th key={h} className="p-2">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {data.results.map((u) => (
                <tr key={u.username} className="border-t border-gray-100">
                  <td className="p-2">{u.name}</td>
                  <td className="p-2" dir="ltr">{u.username}</td>
                  <td className="p-2">{u.school_name ?? '—'}</td>
                  <td className="p-2" dir="ltr">{u.phone ?? '—'}</td>
                  <td className="p-2">{new Date(u.joined_at).toLocaleDateString('fa-IR')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminUsersPanel;

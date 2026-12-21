import { useEffect, useState } from 'react';
import api from '../api';

const badge = {
  active: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-rose-100 text-rose-700',
  completed: 'bg-slate-200 text-slate-700',
};

export default function MyBookings() {
  const [list, setList] = useState([]);
  const load = () => api.get('/bookings/my').then((res) => setList(res.data));

  useEffect(() => { load(); }, []);

  const cancel = async (id) => {
    await api.patch(`/bookings/${id}/cancel`);
    load();
  };

  const active = list.filter((b) => b.status === 'active').length;
  const refunded = list.filter((b) => b.paymentStatus === 'refunded').reduce((sum, b) => sum + b.amount, 0);

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-4">
      <h2 className="text-2xl font-bold text-slate-800">My Bookings</h2>
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl shadow p-4"><p className="text-xs text-slate-500">Active bookings</p><p className="text-2xl font-bold">{active}</p></div>
        <div className="bg-white rounded-2xl shadow p-4"><p className="text-xs text-slate-500">Refunded amount</p><p className="text-2xl font-bold">₹{refunded}</p></div>
      </div>
      {list.length === 0 && <p className="text-slate-500">No bookings yet.</p>}
      {list.map((b) => (
        <div key={b._id} className="bg-white rounded-2xl shadow p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <p className="font-semibold text-slate-800">Slot {b.slot?.slotNumber} · {b.vehicleNumber}</p>
            <p className="text-sm text-slate-500">
              {new Date(b.startTime).toLocaleString()} → {new Date(b.endTime).toLocaleString()}
            </p>
            <p className="text-sm text-slate-700 mt-1">₹{b.amount}</p>
            {b.passCode && b.status === 'active' && (
              <p className="mt-2 inline-block rounded border border-dashed px-2 py-1 text-xs font-mono text-indigo-700">Pass: {b.passCode}</p>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${badge[b.status]}`}>{b.status}</span>
            {b.status === 'active' && (
              <button onClick={() => cancel(b._id)} className="px-3 py-1.5 rounded-lg bg-rose-500 text-white text-sm hover:bg-rose-600">
                Cancel
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

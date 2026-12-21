import { useEffect, useState } from 'react';
import api from '../api';

const inp = 'w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500';

export default function Admin() {
  const [stats, setStats] = useState({});
  const [slots, setSlots] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [analytics, setAnalytics] = useState({ daily: [], byType: [], cancellations: 0 });
  const [form, setForm] = useState({ slotNumber: '', floor: 'G', type: 'car', pricePerHour: 40 });

  const load = async () => {
    const [s, sl, b, a] = await Promise.all([
      api.get('/admin/stats'),
      api.get('/slots'),
      api.get('/admin/bookings'),
      api.get('/admin/analytics'),
    ]);
    setStats(s.data);
    setSlots(sl.data);
    setBookings(b.data);
    setAnalytics(a.data);
  };

  useEffect(() => { load(); }, []);

  const addSlot = async (e) => {
    e.preventDefault();
    await api.post('/admin/slots', { ...form, pricePerHour: Number(form.pricePerHour) });
    setForm({ ...form, slotNumber: '' });
    load();
  };

  const toggleMaintenance = async (s) => {
    await api.patch(`/admin/slots/${s._id}`, { status: s.status === 'available' ? 'maintenance' : 'available' });
    load();
  };

  const removeSlot = async (s) => {
    if (!window.confirm(`Delete slot ${s.slotNumber}?`)) return;
    await api.delete(`/admin/slots/${s._id}`);
    load();
  };

  const cards = [
    { label: 'Total Slots', value: stats.totalSlots },
    { label: 'Active Bookings', value: stats.activeBookings },
    { label: 'Users', value: stats.totalUsers },
    { label: 'Revenue', value: `₹${stats.revenue || 0}` },
  ];

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6 space-y-6">
      <h2 className="text-2xl font-bold text-slate-800">Admin Dashboard</h2>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-2xl shadow p-5">
            <p className="text-sm opacity-80">{c.label}</p>
            <p className="text-3xl font-bold">{c.value ?? '-'}</p>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <form onSubmit={addSlot} className="bg-white rounded-2xl shadow p-5 space-y-3 h-fit">
          <h3 className="font-bold text-slate-800">Add Parking Slot</h3>
          <input className={inp} placeholder="Slot number (e.g. B01)" value={form.slotNumber}
            onChange={(e) => setForm({ ...form, slotNumber: e.target.value })} required />
          <select className={inp} value={form.floor} onChange={(e) => setForm({ ...form, floor: e.target.value })}>
            <option value="G">Ground floor</option>
            <option value="B1">Basement 1</option>
            <option value="B2">Basement 2</option>
          </select>
          <select className={inp} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            <option value="car">Car</option>
            <option value="bike">Bike</option>
            <option value="ev">EV Charging</option>
          </select>
          <input className={inp} type="number" min="1" placeholder="Price per hour" value={form.pricePerHour}
            onChange={(e) => setForm({ ...form, pricePerHour: e.target.value })} required />
          <button className="w-full py-2.5 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700">Add Slot</button>
        </form>

        <div className="md:col-span-2 bg-white rounded-2xl shadow p-5">
          <h3 className="font-bold text-slate-800 mb-3">Manage Slots</h3>
          <div className="grid sm:grid-cols-2 gap-3">
            {slots.map((s) => (
              <div key={s._id} className="border rounded-xl p-3 flex items-center justify-between">
                <div>
                  <p className="font-semibold">{s.slotNumber} <span className="text-xs text-slate-500 capitalize">· {s.type}</span></p>
                  <p className="text-xs text-slate-500">₹{s.pricePerHour}/hr · {s.status}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => toggleMaintenance(s)} className="px-2 py-1 text-xs rounded bg-amber-100 text-amber-800 hover:bg-amber-200">
                    {s.status === 'available' ? 'Maintenance' : 'Activate'}
                  </button>
                  <button onClick={() => removeSlot(s)} className="px-2 py-1 text-xs rounded bg-rose-100 text-rose-700 hover:bg-rose-200">Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl shadow p-5">
          <p className="text-sm text-slate-500">Cancellations (7 days)</p>
          <p className="text-3xl font-bold text-rose-600">{analytics.cancellations}</p>
        </div>
        <div className="bg-white rounded-2xl shadow p-5 md:col-span-2">
          <p className="text-sm text-slate-500 mb-3">Bookings by vehicle type</p>
          <div className="flex gap-3 flex-wrap">
            {analytics.byType.map((item) => (
              <span key={item._id} className="px-3 py-2 rounded-lg bg-blue-50 text-blue-700 text-sm capitalize">
                {item._id}: {item.count}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow p-5 overflow-x-auto">
        <h3 className="font-bold text-slate-800 mb-3">Recent Bookings</h3>
        <table className="w-full text-sm">
          <thead className="text-left text-slate-500 border-b">
            <tr><th className="py-2">User</th><th>Slot</th><th>Vehicle</th><th>Time</th><th>Amount</th><th>Status</th></tr>
          </thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={b._id} className="border-b last:border-0">
                <td className="py-2">{b.user?.name}</td>
                <td>{b.slot?.slotNumber}</td>
                <td>{b.vehicleNumber}</td>
                <td>{new Date(b.startTime).toLocaleString()}</td>
                <td>₹{b.amount}</td>
                <td className="capitalize">{b.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import parkingHero from '../assets/parking-hero.svg';
import carImage from '../assets/car.svg';
import bikeImage from '../assets/bike.svg';
import evImage from '../assets/ev.svg';

const inp = 'w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500';
const toInput = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
const vehicleImages = { car: carImage, bike: bikeImage, ev: evImage };
const vehicleNames = { car: 'Car', bike: 'Bike', ev: 'EV' };

export default function Dashboard() {
  const { user } = useAuth();
  const now = new Date();
  const [filters, setFilters] = useState({
    start: toInput(now),
    end: toInput(new Date(now.getTime() + 2 * 3600000)),
    type: '',
    floor: '',
  });
  const [slots, setSlots] = useState([]);
  const [selected, setSelected] = useState(null);
  const [vehicle, setVehicle] = useState(user.vehicleNumber || '');
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [passCode, setPassCode] = useState('');

  const search = async () => {
    const { data } = await api.get('/slots', {
      params: {
        start: new Date(filters.start).toISOString(),
        end: new Date(filters.end).toISOString(),
        type: filters.type || undefined,
        floor: filters.floor || undefined,
      },
    });
    setSlots(data);
    setSelected(null);
  };

  useEffect(() => {
    search();
    const timer = setInterval(search, 30000);
    return () => clearInterval(timer);
  }, []);

  const hours = Math.max(1, Math.ceil((new Date(filters.end) - new Date(filters.start)) / 3600000));
  const freeCount = slots.filter((s) => s.isFree).length;

  const book = async () => {
    try {
      const { data } = await api.post('/bookings', {
        slotId: selected._id,
        startTime: new Date(filters.start).toISOString(),
        endTime: new Date(filters.end).toISOString(),
        vehicleNumber: vehicle,
        paymentMethod,
      });
      setMsg({ type: 'ok', text: `Slot ${selected.slotNumber} booked! Amount ₹${data.amount}` });
      setPassCode(data.passCode);
      search();
    } catch (err) {
      setMsg({ type: 'err', text: err.response?.data?.message || 'Booking failed' });
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6 space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-slate-900 shadow-xl min-h-[250px]">
        <img src={parkingHero} alt="Smart parking illustration" className="absolute inset-0 h-full w-full object-cover opacity-75" />
        <div className="relative p-6 md:p-9 max-w-xl text-white">
          <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">LIVE PARKING AVAILABILITY</span>
          <h1 className="mt-4 text-3xl md:text-4xl font-bold">Park smarter. Arrive faster.</h1>
          <p className="mt-3 text-sm md:text-base text-blue-50">Find an available slot, choose your vehicle and confirm in just a few taps.</p>
        </div>
      </section>

      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow p-5 grid gap-4 md:grid-cols-4 items-end">
        <label className="text-sm font-medium text-slate-600">
          From
          <input type="datetime-local" className={inp} value={filters.start}
            onChange={(e) => setFilters({ ...filters, start: e.target.value })} />
        </label>
        <label className="text-sm font-medium text-slate-600">
          Floor
          <select className={inp} value={filters.floor} onChange={(e) => setFilters({ ...filters, floor: e.target.value })}>
            <option value="">All floors</option>
            <option value="G">Ground</option>
            <option value="B1">Basement 1</option>
            <option value="B2">Basement 2</option>
          </select>
        </label>
        <label className="text-sm font-medium text-slate-600">
          To
          <input type="datetime-local" className={inp} value={filters.end}
            onChange={(e) => setFilters({ ...filters, end: e.target.value })} />
        </label>
        <label className="text-sm font-medium text-slate-600">
          Vehicle type
          <select className={inp} value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value })}>
            <option value="">All</option>
            <option value="car">Car</option>
            <option value="bike">Bike</option>
            <option value="ev">EV Charging</option>
          </select>
        </label>
        <button onClick={search} className="py-2.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold hover:opacity-90 md:col-start-4">
          Search Slots
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl shadow p-5">
          <p className="text-sm text-slate-500">Total slots</p>
          <p className="text-3xl font-bold text-slate-800">{slots.length}</p>
        </div>
        <div className="bg-white rounded-2xl shadow p-5">
          <p className="text-sm text-slate-500">Free for selected time</p>
          <p className="text-3xl font-bold text-emerald-600">{freeCount}</p>
        </div>
      </div>

      {msg.text && (
        <div className={`p-3 rounded-xl text-sm ${msg.type === 'ok' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
          {msg.text}
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 bg-white rounded-2xl shadow p-5">
          <div className="flex gap-4 text-xs text-slate-600 mb-4">
            <span>🟩 Free</span><span>🟥 Booked</span><span>⬜ Maintenance</span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
            {slots.map((s) => {
              const color = s.status === 'maintenance' ? 'bg-slate-400 cursor-not-allowed'
                : s.isFree ? 'bg-emerald-500 hover:bg-emerald-600' : 'bg-rose-500 cursor-not-allowed';
              const label = s.status === 'maintenance' ? 'Maintenance' : s.isFree ? 'Free' : 'Booked';
              return (
                <button key={s._id} disabled={!s.isFree} onClick={() => setSelected(s)}
                  className={`slot-card rounded-xl p-3 text-white text-center shadow transition ${color} ${selected?._id === s._id ? 'ring-4 ring-indigo-300 scale-105' : ''}`}>
                  <img src={vehicleImages[s.type]} alt={vehicleNames[s.type]} className="mx-auto h-10 w-16 object-contain" />
                  <div className="font-bold">{s.slotNumber}</div>
                  <div className="text-xs opacity-90">{label}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow p-5 h-fit space-y-4">
          <h3 className="font-bold text-lg text-slate-800">Booking Summary</h3>
          {selected ? (
            <>
              <div className="text-sm space-y-1 text-slate-600">
                <p>Slot: <b className="text-slate-800">{selected.slotNumber}</b> ({selected.type})</p>
                <p>Duration: <b className="text-slate-800">{hours} hr</b></p>
                <p>Rate: ₹{selected.pricePerHour}/hr</p>
                <p className="text-lg font-bold text-indigo-700">Total: ₹{hours * selected.pricePerHour}</p>
              </div>
              <input className={inp} placeholder="Vehicle number" value={vehicle} onChange={(e) => setVehicle(e.target.value)} />
              <select className={inp} value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
                <option value="Cash">Pay at gate</option>
              </select>
              <button onClick={book} className="w-full py-2.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700">
                Confirm Booking
              </button>
              {passCode && (
                <div className="rounded-lg border border-dashed border-indigo-400 p-3 text-center">
                  <p className="text-xs text-slate-500">Entry pass</p>
                  <p className="font-mono font-bold text-indigo-700">{passCode}</p>
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-slate-500">Select a green slot to book.</p>
          )}
        </div>
      </div>
    </div>
  );
}

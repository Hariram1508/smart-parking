import { useEffect, useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext.jsx';

export default function Profile() {
  const { user, saveSession } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [message, setMessage] = useState('');

  useEffect(() => {
    setVehicles(user?.vehicles?.length ? user.vehicles : [
      { label: 'Primary', vehicleNumber: user?.vehicleNumber || '', type: 'car' },
    ]);
  }, [user]);

  const updateVehicle = (index, field, value) => {
    setVehicles((current) => current.map((vehicle, i) => i === index ? { ...vehicle, [field]: value } : vehicle));
  };

  const save = async (event) => {
    event?.preventDefault();
    try {
      const { data } = await api.patch('/auth/vehicles', { vehicles });
      saveSession({ token: localStorage.getItem('token'), user: data });
      setMessage('Vehicle details saved.');
    } catch (error) {
      setMessage(error.response?.data?.message || 'Could not save vehicles.');
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-6">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow p-6 space-y-4">
        <h2 className="text-2xl font-bold">My Vehicles</h2>
        {vehicles.map((vehicle, index) => (
          <div key={index} className="grid md:grid-cols-3 gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <input className="w-full px-3 py-2 rounded-lg border" placeholder="Label"
              value={vehicle.label || ''} onChange={(e) => updateVehicle(index, 'label', e.target.value)} />
            <input className="w-full px-3 py-2 rounded-lg border uppercase" placeholder="Vehicle number"
              value={vehicle.vehicleNumber || ''} onChange={(e) => updateVehicle(index, 'vehicleNumber', e.target.value.toUpperCase())} />
            <select className="w-full px-3 py-2 rounded-lg border" value={vehicle.type || 'car'}
              onChange={(e) => updateVehicle(index, 'type', e.target.value)}>
              <option value="car">Car</option>
              <option value="bike">Bike</option>
              <option value="ev">EV</option>
            </select>
          </div>
        ))}
        <div className="flex gap-3">
          <button type="button" onClick={() => setVehicles([...vehicles, { label: '', vehicleNumber: '', type: 'car' }])}
            className="px-4 py-2 rounded-lg border">Add vehicle</button>
          <button type="button" onClick={save} className="px-4 py-2 rounded-lg bg-blue-600 text-white">Save</button>
        </div>
        {message && <p className="text-sm text-emerald-600">{message}</p>}
      </div>
    </div>
  );
}

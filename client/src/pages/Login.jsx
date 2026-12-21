import { useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import parkingHero from '../assets/parking-hero.svg';

const input =
  'w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500';

export default function Login() {
  const { saveSession } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', vehicleNumber: '' });
  const [error, setError] = useState('');

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const { data } = await api.post(isRegister ? '/auth/register' : '/auth/login', form);
      saveSession(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-900 p-4">
      <div className="w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-2xl grid md:grid-cols-2">
      <div className="hidden md:flex flex-col justify-between bg-slate-900 p-8 text-white">
        <div>
          <p className="text-sm font-semibold text-blue-300">SMARTPARK</p>
          <h2 className="mt-3 text-3xl font-bold">Your parking space, ready before you arrive.</h2>
        </div>
        <img src={parkingHero} alt="Parking lot preview" className="mt-8 w-full rounded-2xl border border-white/10" />
      </div>
      <form onSubmit={submit} className="w-full rounded-3xl p-8 space-y-4">
        <div className="text-center">
          <div className="text-5xl">🅿️</div>
          <h1 className="text-2xl font-bold text-slate-800 mt-2">Smart Parking</h1>
          <p className="text-slate-500 text-sm">
            {isRegister ? 'Create your account' : 'Sign in to book a slot'}
          </p>
        </div>

        {isRegister && (
          <input className={input} name="name" placeholder="Full name" value={form.name} onChange={change} required />
        )}
        <input className={input} type="email" name="email" placeholder="Email" value={form.email} onChange={change} required />
        <input className={input} type="password" name="password" placeholder="Password (min 6 chars)" value={form.password} onChange={change} required />
        {isRegister && (
          <input className={input} name="vehicleNumber" placeholder="Vehicle number (e.g. TN01AB1234)" value={form.vehicleNumber} onChange={change} />
        )}

        {error && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <button className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold hover:opacity-90 transition">
          {isRegister ? 'Register' : 'Login'}
        </button>
        <button type="button" onClick={() => setIsRegister(!isRegister)} className="w-full text-sm text-blue-600 hover:underline">
          {isRegister ? 'Already have an account? Login' : 'New here? Create an account'}
        </button>
      </form>
      </div>
    </div>
  );
}

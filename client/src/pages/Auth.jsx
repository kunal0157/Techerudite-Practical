import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';

const EMPTY = { name: '', email: '', password: '' };

export default function Auth() {
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isRegister = mode === 'register';

  const field = (key) => ({
    id: key,
    name: key,
    value: form[key],
    required: true,
    onChange: (event) => setForm({ ...form, [key]: event.target.value }),
  });

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { name, email, password } = form;
      await (isRegister ? api.register({ name, email, password }) : api.login({ email, password }));
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <main className="page">
      <div className="auth panel">
        <section className="ticket">
          <span className="brand">Mini Calendly</span>
          <p className="pitch">Share your free hours. Let people pick a time.</p>
          <ol>
            <li>Add the dates and hours you are free</li>
            <li>Share your booking link</li>
            <li>Each time can be booked only once</li>
          </ol>
        </section>
        <section className="pane">
      <h1>{isRegister ? 'Create your account' : 'Log in'}</h1>
      <form onSubmit={submit}>
        {isRegister && (
          <label>
            Name
            <input {...field('name')} minLength={2} maxLength={60} autoComplete="name" />
          </label>
        )}
        <label>
          Email
          <input {...field('email')} type="email" autoComplete="email" />
        </label>
        <label>
          Password
          <input
            {...field('password')}
            type="password"
            minLength={isRegister ? 8 : 1}
            maxLength={128}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
          />
        </label>
        {error && (
          <p className="alert error" role="alert">
            {error}
          </p>
        )}
        <button className="primary wide" disabled={busy}>
          {busy ? 'Please wait…' : isRegister ? 'Register' : 'Log in'}
        </button>
      </form>
      <button
        type="button"
        className="link"
        onClick={() => {
          setMode(isRegister ? 'login' : 'register');
          setError('');
        }}
      >
        {isRegister ? 'Already have an account? Log in' : 'New here? Create an account'}
      </button>
        </section>
      </div>
    </main>
  );
}

'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api, saveSession } from '../../lib/api';

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' }); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(e) { e.preventDefault(); setBusy(true); setError(''); try { const data = await api('/auth/login', { method: 'POST', body: JSON.stringify(form) }); saveSession({ token: data.token, user: data.user }); window.location.href = data.user.role === 'admin' ? '/admin' : '/profile'; } catch (e) { setError(e.message); } finally { setBusy(false); } }
  return <AuthLayout eyebrow="Welcome back" title="The previews are over."><div className="auth-panel-inner"><h2>Sign in</h2><p className="muted" style={{ fontSize: 12, marginBottom: 25 }}>Pick up where your next night out begins.</p>{error && <p className="error-box">{error}</p>}<form className="form-stack" onSubmit={submit}><label className="form-label">Email address<input className="field" type="email" autoComplete="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label><label className="form-label">Password<input className="field" type="password" autoComplete="current-password" required value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /></label><button className="button" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button></form><p className="auth-switch">New to CinePass? <Link href="/signup">Create an account</Link></p></div></AuthLayout>;
}

function AuthLayout({ eyebrow, title, children }) { return <div className="auth-wrap"><aside className="auth-aside"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>Good films have a way of bringing people together. Find your next one with CinePass.</p></aside><section className="auth-panel">{children}</section></div>; }

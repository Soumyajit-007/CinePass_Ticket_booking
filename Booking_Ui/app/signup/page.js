'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api } from '../../lib/api';

export default function SignupPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '' }); const [error, setError] = useState(''); const [success, setSuccess] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(e) { e.preventDefault(); setBusy(true); setError(''); setSuccess(''); try { const data = await api('/auth/signup', { method: 'POST', body: JSON.stringify(form) }); setSuccess(data.message); } catch (e) { setError(e.message); } finally { setBusy(false); } }
  return <div className="auth-wrap"><aside className="auth-aside"><span className="eyebrow">Your next night out</span><h1>A little more cinema in your life.</h1><p>Create an account to book tickets and keep your plans together.</p></aside><section className="auth-panel"><div className="auth-panel-inner"><h2>Create account</h2><p className="muted" style={{ fontSize: 12, marginBottom: 25 }}>We’ll send you a link to verify your email.</p>{error && <p className="error-box">{error}</p>}{success && <p className="notice">{success}</p>}<form className="form-stack" onSubmit={submit}><label className="form-label">Your name<input className="field" required maxLength="100" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label><label className="form-label">Email address<input className="field" type="email" autoComplete="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label><label className="form-label">Password<input className="field" type="password" autoComplete="new-password" minLength="8" required value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /><span className="muted" style={{ fontWeight: 400 }}>At least 8 characters</span></label><button className="button" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button></form><p className="auth-switch">Already have an account? <Link href="/login">Sign in</Link></p></div></section></div>;
}

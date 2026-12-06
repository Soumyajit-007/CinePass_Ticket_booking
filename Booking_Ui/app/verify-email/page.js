'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '../../lib/api';

export default function VerifyEmailPage() {
  const [status, setStatus] = useState('Verifying your email…'); const [error, setError] = useState('');
  useEffect(() => { const params = new URLSearchParams(window.location.search); const token = params.get('token'); const email = params.get('email'); if (!token || !email) { setError('This verification link is incomplete.'); return; } api('/auth/verify-email', { method: 'POST', body: JSON.stringify({ token, email }) }).then(data => setStatus(data.message)).catch(e => setError(e.message)); }, []);
  return <section className="page-section"><div className="page-wrap" style={{ maxWidth: 560 }}><span className="eyebrow">Email verification</span><h1 className="page-title">Almost at the previews.</h1>{error ? <p className="error-box">{error}</p> : <p className="notice">{status}</p>}<p style={{ marginTop: 22 }}><Link className="button" href="/login">Continue to sign in</Link></p></div></section>;
}

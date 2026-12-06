'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { clearSession, getSession } from '../lib/api';

export default function TopNav() {
  const [session, setSession] = useState(null);
  useEffect(() => { setSession(getSession()); }, []);
  function signOut() { clearSession(); setSession(null); window.location.href = '/'; }

  return <header className="top-nav"><div className="page-wrap nav-inner">
    <Link href="/" className="wordmark">CINE<span>PASS</span></Link>
    <nav className="nav-links"><Link href="/">Now showing</Link><Link href="/#about">About</Link></nav>
    <div className="nav-actions">
      {session ? <>
        <span className="nav-user">{session.user?.name}</span>
        <Link className="button button-outline button-small" href="/profile">My account</Link>
        {session.user?.role === 'admin' && <Link className="button button-dark button-small" href="/admin">Manage</Link>}
        <button className="button button-outline button-small" onClick={signOut}>Sign out</button>
      </> : <><Link className="button button-outline button-small" href="/login">Sign in</Link><Link className="button button-small" href="/signup">Create account</Link></>}
    </div>
  </div></header>;
}

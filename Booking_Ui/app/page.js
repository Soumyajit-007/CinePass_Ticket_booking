'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import Poster from '../components/Poster';
import { api } from '../lib/api';

export default function HomePage() {
  const [movies, setMovies] = useState([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => { api('/movies').then(data => setMovies(data.movies || [])).catch(e => setError(e.message)).finally(() => setLoading(false)); }, []);
  const filtered = useMemo(() => movies.filter(movie => movie.name.toLowerCase().includes(query.toLowerCase()) || (movie.genre || []).join(' ').toLowerCase().includes(query.toLowerCase())), [movies, query]);
  const featured = movies[0];

  return <>
    <section className="hero"><div className="hero-backdrop" /><div className="hero-content">
      <span className="eyebrow">A good night starts here</span>
      <h1>Make room for a story.</h1>
      <p>Find a film worth leaving the house for. Browse what’s playing and book a seat at a cinema near you.</p>
      <a href="#films" className="button">Explore films <span aria-hidden="true">→</span></a>
    </div></section>
    <section className="page-section" id="films"><div className="page-wrap">
      <div className="section-head"><div><span className="eyebrow">The big screen</span><h2 className="section-title" style={{ marginTop: 8 }}>Now showing</h2></div><span className="muted" style={{ fontSize: 12 }}>{movies.length} {movies.length === 1 ? 'film' : 'films'} in cinemas</span></div>
      <div className="search-row"><input className="field search-field" placeholder="Search films or genres" value={query} onChange={e => setQuery(e.target.value)} /><span className="muted" style={{ fontSize: 11 }}>Pick a film to see local showtimes</span></div>
      {error && <div className="error-box">{error} Make sure the backend is running at the configured API address.</div>}
      {loading ? <div className="loading">Finding what’s on…</div> : filtered.length ? <div className="movie-grid">{filtered.map(movie => <article className="movie-card" key={movie._id}>
        <Link href={`/movies/${movie._id}`}><Poster movie={movie} /><div className="movie-info"><h3>{movie.name}</h3><div className="movie-sub"><span>{(movie.genre || []).slice(0, 2).join(' · ') || movie.language}</span><span>{movie.durationMinutes} min</span></div><span className="card-link">Find a showtime →</span></div></Link>
      </article>)}</div> : !error && <div className="empty-state"><h3>{query ? 'No films match that search' : 'The screen is quiet for now'}</h3><p>{query ? 'Try a different title or genre.' : 'Check back soon for the next screening.'}</p></div>}
    </div></section>
    <section id="about" style={{ padding: '46px 0', background: '#eeede8' }}><div className="page-wrap" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}><div><span className="eyebrow">Your seat is waiting</span><h2 className="section-title" style={{ marginTop: 8 }}>Less scrolling. More cinema.</h2></div><p className="muted" style={{ maxWidth: 400, fontSize: 13, lineHeight: 1.7 }}>A simple way to find a show, choose your tickets, and keep your plans in one place.</p></div></section>
  </>;
}

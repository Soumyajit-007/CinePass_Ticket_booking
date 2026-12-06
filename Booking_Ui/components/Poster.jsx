import { assetUrl } from '../lib/api';

const palettes = [
  ['#6b372e', '#bb7658'], ['#35535a', '#819a8d'], ['#655c3b', '#bea466'], ['#443b59', '#9c7895'], ['#34484d', '#778d8b']
];

export default function Poster({ movie, className = '' }) {
  const colors = palettes[(movie?.name?.length || 0) % palettes.length];
  return <div className={`poster ${className}`} style={{ background: `linear-gradient(145deg, ${colors[0]}, ${colors[1]})` }}>
    {movie?.posterUrl ? <img src={assetUrl(movie.posterUrl)} alt="" className="poster-art" style={{ objectFit: 'cover', width: '100%', height: '100%', opacity: .75 }} /> : <div className="poster-art" />}
    <span className="poster-kicker">CinePass presents</span>
    <span className="poster-title">{movie?.name || 'Now showing'}</span>
    <div className="poster-meta"><span>{movie?.language || 'Cinema'}</span><span>{movie?.durationMinutes ? `${movie.durationMinutes} min` : 'On screen'}</span></div>
  </div>;
}


import './globals.css';
import TopNav from '../components/TopNav';

export const metadata = {
  title: 'CinePass — Find your next film',
  description: 'Discover films and book a seat at your local cinema.'
};

export default function RootLayout({ children }) {
  return <html lang="en"><body><TopNav /><main>{children}</main><footer className="site-footer"><div className="page-wrap footer-inner"><span className="footer-brand">CINEPASS</span><span>Good films. Better nights.</span><span>© {new Date().getFullYear()} CinePass</span></div></footer></body></html>;
}

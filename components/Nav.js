import Link from 'next/link';

export default function Nav({ children }) {
  return (
    <header className="nav">
      <div className="wrap">
        <Link href="/" className="brand"><span className="logo">⚑</span>Flag<b>Forge</b></Link>
        <nav className="navlinks">{children}</nav>
      </div>
    </header>
  );
}

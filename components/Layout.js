import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { TABLES } from '../lib/tables';

export default function Layout({ title, demo, error, children }) {
  const { asPath } = useRouter();
  const path = asPath.split('?')[0];
  const nav = [['/', 'Overview'], ...Object.entries(TABLES).map(([k, t]) => [`/${k}`, t.label])];
  return (
    <div className="shell">
      <Head>
        <title>{title ? `${title} · She Prospers Dashboard` : 'She Prospers Dashboard'}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <aside className="side">
        <div className="brand">She Prospers<span>Dashboard</span></div>
        <nav>
          {nav.map(([href, label]) => (
            <Link key={href} href={href} className={path === href ? 'on' : ''}>
              {label}
            </Link>
          ))}
        </nav>
      </aside>
      <main>
        {demo && (
          <div className="banner">
            <strong>Sample data.</strong> These numbers are made up so you can see the layout. Add your Airtable
            token and base ID to <code>.env.local</code> to show your real data.
          </div>
        )}
        {error && (
          <div className="banner bad">
            <strong>Couldn't load from Airtable.</strong> {error}
          </div>
        )}
        {children}
      </main>
    </div>
  );
}

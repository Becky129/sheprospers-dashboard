import Link from 'next/link';
import { useRouter } from 'next/router';
import { BUSINESSES } from '../lib/tables';

export default function BusinessFilter({ value }) {
  const { pathname, query } = useRouter();
  const opts = [['', 'Both businesses'], ...BUSINESSES.map((b) => [b, b])];
  return (
    <div className="seg" role="group" aria-label="Business">
      {opts.map(([v, label]) => {
        const q = { ...query };
        if (v) q.b = v;
        else delete q.b;
        return (
          <Link key={label} href={{ pathname, query: q }} className={(value || '') === v ? 'on' : ''} scroll={false}>
            {label}
          </Link>
        );
      })}
    </div>
  );
}

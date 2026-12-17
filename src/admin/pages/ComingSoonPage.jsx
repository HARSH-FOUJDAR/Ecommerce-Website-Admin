import { useEffect } from 'react';
import { Link, useRouter } from '../../router';

export default function ComingSoonPage({ title, text, heading, tabs }) {
  const { path, search } = useRouter();
  useEffect(() => { document.title = title; }, [title]);
  return (
    <div className="a-page">
      <div className="a-page-title"><h1><span>{heading || title}</span></h1></div>
      {tabs?.length > 0 && (
        <div className="a-page-tabs">
          {tabs.map((t) => <Link key={t.to} to={t.to} className={t.to === path + search || t.to === path ? 'active' : ''}>{t.t}</Link>)}
        </div>
      )}
      <section className="a-card a-card--pad a-soon">
        <img src="/admin/icons/default.png" alt="" width="96" />
        <h2>{text ? title : `${title} is coming soon`}</h2>
        <p>{text || 'This admin page is not available yet. It will be added in the next phase.'}</p>
        <Link to="/admin/retail/dashboard" className="a-btn a-btn--primary">Back to Dashboard</Link>
      </section>
    </div>
  );
}

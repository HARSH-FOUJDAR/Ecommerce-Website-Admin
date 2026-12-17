import { useEffect, useMemo, useState } from 'react';
import { Link } from '../../router';
import { LineChart } from '../components/Charts';
import { EmptyState, Img, Pagination, SearchInput, usePaged } from '../components/ui';
import { exportCsv, parseDate } from '../format';
import { filterByPeriod, PERIODS, REPORTS } from '../reports';
import { useAdminData } from '../store';
import ComingSoonPage from './ComingSoonPage';

const cellText = (c) => (c && typeof c === 'object' ? c.t : c);

function ReportTable({ table, title }) {
  const [q, setQ] = useState('');
  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? table.rows.filter((r) => r.some((c) => String(cellText(c)).toLowerCase().includes(t))) : table.rows;
  }, [table, q]);
  const { rows: pageRows, page, pages, setPage, offset } = usePaged(rows, 15, [q, table]);
  return (
    <section className="a-card">
      <div className="a-toolbar">
        <h2>{table.title} <span className="a-count">{rows.length}</span></h2>
        <div className="a-toolbar__actions">
          <SearchInput value={q} onChange={setQ} placeholder="Search" />
          <button type="button" className="a-btn a-btn--outline" onClick={() => exportCsv(`${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`, table.th, rows.map((r) => r.map(cellText)))}><i className="bi bi-download" /> Export</button>
        </div>
      </div>
      <div className="a-table-wrap">
        <table className="a-table">
          <thead><tr><th>SL</th>{table.th.map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>
            {pageRows.map((r, i) => (
              <tr key={offset + i}>
                <td>{offset + i + 1}</td>
                {r.map((c, ci) => {
                  if (c && typeof c === 'object') {
                    const body = c.img !== undefined ? <span className="a-product-cell"><Img src={c.img} fallback="product" alt="" /><span>{c.t}</span></span> : c.t;
                    return <td key={ci}>{c.to ? <Link to={c.to} className="a-plain a-strong">{body}</Link> : body}</td>;
                  }
                  return <td key={ci} className="a-capitalize">{c}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {!pageRows.length && <EmptyState />}
      </div>
      <div className="a-table-foot"><Pagination page={page} pages={pages} onPage={setPage} /></div>
    </section>
  );
}

function Trends({ chart }) {
  const names = Object.keys(chart.metrics);
  const [metric, setMetric] = useState(names[0]);
  const m = chart.metrics[metric];
  const total = m.data.reduce((n, v) => n + v, 0);
  return (
    <section className="a-card a-card--pad a-report-trends">
      <div className="a-report-trends__head">
        <div>
          <span className="a-report-label">{chart.title}</span>
          {chart.sub && <p>{chart.sub}</p>}
        </div>
        <div className="a-report-trends__value">
          <span className="a-report-label">{metric}</span>
          <strong>{chart.count || metric === 'Orders' ? total : `$${total >= 1000 ? `${(total / 1000).toFixed(1)}k` : total.toFixed(2)}`}</strong>
          <small>{m.year}</small>
        </div>
        {names.length > 1 && (
          <div className="a-seg a-seg--dark" role="tablist">
            {names.map((n) => <button key={n} type="button" role="tab" aria-selected={metric === n} className={metric === n ? 'active' : ''} onClick={() => setMetric(n)}>{n}</button>)}
          </div>
        )}
      </div>
      <LineChart labels={m.labels} height={300} series={[{ name: `${metric} (${m.year})`, color: '#0ea5e9', data: m.data }]} />
    </section>
  );
}

export default function ReportPage({ slug }) {
  const data = useAdminData();
  const report = REPORTS[slug];
  const [period, setPeriod] = useState('all');
  const [range, setRange] = useState({ from: '', to: '' });
  const [generated, setGenerated] = useState(!report?.generator);

  useEffect(() => { if (report) document.title = `${report.title} | Admin Panel Report`; }, [report]);

  const scoped = useMemo(() => {
    let orders = filterByPeriod(data.orders, period);
    if (range.from || range.to) {
      const from = range.from ? new Date(range.from) : null;
      const to = range.to ? new Date(`${range.to}T23:59:59`) : null;
      orders = orders.filter((o) => { const d = parseDate(o.date); return d && (!from || d >= from) && (!to || d <= to); });
    }
    return { ...data, orders };
  }, [data, period, range]);

  if (!report) return <ComingSoonPage title="Report" />;
  const kpis = report.kpis(scoped);
  const strip = report.strip?.(scoped);
  const chart = report.chart?.(scoped);
  const table = report.table?.(scoped);

  const doExport = () => exportCsv(`${slug}-report.csv`, ['Metric', 'Value'], kpis.map((k) => [k.label, k.value]));

  return (
    <div className="a-page a-report">
      <div className="a-report__head">
        <div>
          <h1>{report.title}</h1>
          <p>{report.sub}</p>
          <small>{PERIODS.find(([k]) => k === period)[1]}{(range.from || range.to) && ` · ${range.from || '…'} – ${range.to || '…'}`}</small>
        </div>
        <div className="a-report__filters">
          <select className="a-select" value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Period">
            {PERIODS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <select className="a-select" defaultValue="all" aria-label="Business module"><option value="all">All Modules</option><option>Retail</option><option>Wholesale</option><option>Auction</option></select>
          <button type="button" className="a-btn a-btn--outline" onClick={doExport}><i className="bi bi-download" /> Export</button>
        </div>
      </div>

      {report.generator && (
        <section className="a-card a-card--pad a-report-gen">
          <label className="a-label" htmlFor="tr-from">From</label>
          <input id="tr-from" type="date" className="a-input" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} />
          <label className="a-label" htmlFor="tr-to">To</label>
          <input id="tr-to" type="date" className="a-input" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} />
          <button type="button" className="a-btn a-btn--primary" onClick={() => setGenerated(true)}>Generate</button>
        </section>
      )}

      {generated && (
        <>
          <span className="a-report-label a-report-section">{report.section}</span>
          <section className="a-card a-report-kpis" style={{ '--n': kpis.length }}>
            {kpis.map((k) => (
              <div key={k.label} className={`a-report-kpi ${k.highlight ? 'is-highlight' : ''}`}>
                <span className="a-report-label">{k.label}</span>
                <strong className={k.tone ? `a-text-${k.tone}` : ''}>{k.value}</strong>
                {k.note && <small>{k.note}</small>}
                {k.link && <Link to={k.link[1]} className="a-report-kpi__link">{k.link[0]} <i className="bi bi-arrow-right" /></Link>}
              </div>
            ))}
          </section>
          {strip && (
            <section className="a-card a-report-strip">
              {strip.map(([label, value, tone]) => <div key={label}><span>{label}</span><strong className={tone ? `a-text-${tone}` : ''}>{value}</strong></div>)}
            </section>
          )}
          {chart && <Trends chart={chart} />}
          {table && <ReportTable table={table} title={report.title} />}
        </>
      )}
    </div>
  );
}

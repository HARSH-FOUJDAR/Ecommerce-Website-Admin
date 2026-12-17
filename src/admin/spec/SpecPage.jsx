import { useEffect, useMemo, useRef, useState } from 'react';
import { useToast } from '../../components/Toast';
import { Link, useRouter } from '../../router';
import { LineChart } from '../components/Charts';
import { Badge, Confirm, EmptyState, Img, Pagination, SearchInput, Toggle, usePaged } from '../components/ui';
import { charts } from '../data/charts';
import { exportCsv } from '../format';
import { UploadBox } from '../pages/ProductAddPage';
import usePageState from './usePageState';

const SUBMIT_RE = /^(submit|save|update|add|confirm|save information|save changes|send|send notification|publish|create|apply|generate|import|upload|proceed)\b/i;
const RESET_RE = /^(reset|cancel|clear)\b/i;
const TONES = { success: 'success', danger: 'danger', warning: 'warning', info: 'info', primary: 'info', secondary: 'info', soft: 'info', dark: 'info' };

const ACTION_ICONS = [
  [/delete|trash|remove/i, 'bi-trash', 'danger'],
  [/edit|pencil|update/i, 'bi-pencil', 'info'],
  [/view|eye|details|show/i, 'bi-eye', 'success'],
  [/download|invoice|export/i, 'bi-download', 'success'],
  [/print/i, 'bi-printer', 'info'],
  [/barcode/i, 'bi-upc', 'warning'],
  [/approve|accept|check/i, 'bi-check-lg', 'success'],
  [/deny|reject|cross|close/i, 'bi-x-lg', 'danger'],
  [/copy|duplicate/i, 'bi-copy', 'info'],
  [/chat|message|reply/i, 'bi-chat-dots', 'info'],
  [/send|paper/i, 'bi-send', 'info'],
  [/key|password/i, 'bi-key', 'warning'],
];

const actionMeta = (name) => {
  const hit = ACTION_ICONS.find(([re]) => re.test(name));
  return hit ? { icon: hit[1], tone: hit[2], kind: hit[1] } : { icon: 'bi-three-dots', tone: 'info', kind: 'other' };
};

const BUTTON_LINKS = {
  'add new product': '/admin/retail/products/add',
  'add new vendor': '/admin/people/vendors/add',
  'add new deliveryman': '/admin/people/delivery-man/add',
  'add new delivery man': '/admin/people/delivery-man/add',
  'add new brand': '/admin/retail/brand/add-new',
  'add new blog': '/admin/settings/content/blog/add',
  'add blog': '/admin/settings/content/blog/add',
  'create auction': '/admin/auction/products/add',
  'add new employee': '/admin/people/employee/add-new',
  'add employee': '/admin/people/employee/add-new',
};

function SpecTable({ table, pageKey, blockIndex, search, buttons, title }) {
  const toast = useToast();
  const { navigate } = useRouter();
  const [state, update] = usePageState(pageKey);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('');
  const [showFilter, setShowFilter] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const tKey = `t${blockIndex}`;
  const slice = state[tKey] || {};

  const allRows = useMemo(() => {
    const removed = new Set(slice.removed || []);
    const added = (slice.added || []).map((cells, i) => ({ id: `a${i}`, cells }));
    const seed = table.rows.map((cells, i) => ({ id: `s${i}`, cells }));
    return [...added, ...seed].filter((r) => !removed.has(r.id));
  }, [table.rows, slice.added, slice.removed]);

  const badgeCol = useMemo(() => table.th.findIndex((_, ci) => table.rows.some((r) => r[ci]?.badge)), [table]);
  const badgeOptions = useMemo(() => (badgeCol < 0 ? [] : [...new Set(allRows.map((r) => r.cells[badgeCol]?.t).filter(Boolean))]), [allRows, badgeCol]);

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return allRows.filter((r) => (!t || r.cells.some((c) => (c?.t || '').toLowerCase().includes(t))) && (!filter || r.cells[badgeCol]?.t === filter));
  }, [allRows, q, filter, badgeCol]);
  const { rows: pageRows, page, pages, setPage, offset } = usePaged(rows, 25, [q, filter]);

  const toggleOn = (row, ci) => {
    const k = `${row.id}:${ci}`;
    return k in (slice.toggles || {}) ? slice.toggles[k] : Boolean(row.cells[ci]?.on);
  };
  const setToggle = (row, ci, v) => {
    update((s) => ({ ...s, [tKey]: { ...(s[tKey] || {}), toggles: { ...((s[tKey] || {}).toggles || {}), [`${row.id}:${ci}`]: v } } }));
    toast('Status updated successfully');
  };
  const remove = (row) => {
    update((s) => ({ ...s, [tKey]: { ...(s[tKey] || {}), removed: [...((s[tKey] || {}).removed || []), row.id] } }));
    toast('Deleted successfully');
  };

  const onAction = (row, name, cell) => {
    const meta = actionMeta(name);
    if (meta.kind === 'bi-trash') { setToDelete(row); return; }
    if (cell.href && cell.href.startsWith('/admin')) { navigate(cell.href); return; }
    if (meta.kind === 'bi-download') {
      exportCsv('row.csv', table.th, [row.cells.map((c) => c?.t || '')]);
      return;
    }
    toast(`${name.replace(/^bi-|^fi-?\S*/, '') || 'Action'} is not available in this demo`, 'info');
  };

  const doExport = () => exportCsv(`${(title || 'list').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`, table.th.filter((h) => !/^action$/i.test(h)),
    rows.map((r) => r.cells.filter((_, i) => !/^action$/i.test(table.th[i] || '')).map((c) => c?.t || '')));

  const hasExport = buttons.some((b) => /^export/i.test(b));
  const hasFilter = buttons.some((b) => /^filter/i.test(b)) && badgeOptions.length > 1;
  const extraButtons = buttons.filter((b) => !/^(export|filter)/i.test(b) && !SUBMIT_RE.test(b) && !RESET_RE.test(b));

  return (
    <>
      {(title || search || hasExport || extraButtons.length > 0) && (
        <div className="a-toolbar">
          {title ? <h2>{title} <span className="a-count">{rows.length}</span></h2> : search && <SearchInput value={q} onChange={setQ} placeholder={search} width={300} />}
          <div className="a-toolbar__actions">
            {title && search && <SearchInput value={q} onChange={setQ} placeholder={search} />}
            {hasExport && <button type="button" className="a-btn a-btn--outline" onClick={doExport}><i className="bi bi-download" /> Export</button>}
            {hasFilter && <button type="button" className="a-btn a-btn--primary" onClick={() => setShowFilter(!showFilter)} aria-expanded={showFilter}><i className="bi bi-sliders" /> Filter</button>}
            {extraButtons.slice(0, 3).map((b) => {
              const to = BUTTON_LINKS[b.toLowerCase().replace(/^\+\s*/, '')];
              return to
                ? <Link key={b} to={to} className="a-btn a-btn--primary">{b}</Link>
                : <button key={b} type="button" className="a-btn a-btn--primary" onClick={() => toast(`${b} is not available in this demo`, 'info')}>{b}</button>;
            })}
          </div>
        </div>
      )}
      {showFilter && (
        <div className="a-filter">
          <label>{table.th[badgeCol] || 'Status'}
            <select className="a-select" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">All</option>
              {badgeOptions.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </label>
          <button type="button" className="a-btn a-btn--light" onClick={() => setFilter('')}>Reset</button>
        </div>
      )}
      <div className="a-table-wrap">
        <table className="a-table a-table--spec">
          <thead><tr>{table.th.map((h, i) => <th key={i} className={i > 1 && table.rows.some((r) => r[i]?.on !== undefined || r[i]?.acts) ? 'text-center' : ''}>{h}</th>)}</tr></thead>
          <tbody>
            {pageRows.map((row, ri) => (
              <tr key={row.id}>
                {table.th.map((_, ci) => {
                  const cell = row.cells[ci] || { t: '' };
                  if (ci === 0 && /^\d+$/.test(cell.t)) return <td key={ci}>{offset + ri + 1}</td>;
                  if (cell.acts) {
                    return (
                      <td key={ci}>
                        <div className="a-actions">
                          {cell.acts.slice(0, 4).map((a, ai) => {
                            const m = actionMeta(a);
                            return <button key={ai} type="button" className={`a-action a-action--${m.tone}`} title={a} aria-label={a} onClick={() => onAction(row, a, cell)}><i className={`bi ${m.icon}`} /></button>;
                          })}
                        </div>
                      </td>
                    );
                  }
                  if (cell.on !== undefined) return <td key={ci} className="text-center"><Toggle checked={toggleOn(row, ci)} label={table.th[ci]} onChange={(v) => setToggle(row, ci, v)} /></td>;
                  if (cell.badge) return <td key={ci}><Badge tone={TONES[cell.badge] || 'info'}>{cell.t}</Badge></td>;
                  const body = cell.img
                    ? <div className="a-product-cell"><Img src={cell.img} alt="" /><span className="a-spec-cell">{cell.t}</span></div>
                    : <span className="a-spec-cell">{cell.t}</span>;
                  return <td key={ci}>{cell.href && cell.href.startsWith('/admin') ? <Link to={cell.href} className="a-plain">{body}</Link> : body}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {!pageRows.length && <EmptyState />}
      </div>
      <div className="a-table-foot"><Pagination page={page} pages={pages} onPage={setPage} /></div>
      <Confirm open={Boolean(toDelete)} title="Are you sure to delete this?" text="Once deleted, you will not be able to recover it." onConfirm={() => remove(toDelete)} onClose={() => setToDelete(null)} />
    </>
  );
}

function Field({ f, value, onChange }) {
  const id = `f-${f.k}`;
  const label = f.label && (
    <label className="a-label" htmlFor={id}>
      {f.label.replace(/\s*\*\s*$/, '')}{f.req && <span className="a-req"> *</span>}
    </label>
  );
  if (f.type === 'checkbox' && f.sw) {
    return (
      <div className="a-switch-row">
        <span>{f.label || 'Status'}</span>
        <Toggle checked={Boolean(value)} label={f.label || 'Status'} onChange={onChange} />
      </div>
    );
  }
  if (f.type === 'checkbox') {
    return <label className="a-check a-check--field"><input id={id} type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} /><span>{f.label}</span></label>;
  }
  if (f.type === 'radio') {
    return (
      <div>
        {f.group && <span className="a-label">{f.group}</span>}
        <div className="a-radio-group">
          {f.options.map((o) => <label key={o.val + o.label} className="a-radio"><input type="radio" name={id} checked={value === o.val} onChange={() => onChange(o.val)} /> {o.label || o.val}</label>)}
        </div>
      </div>
    );
  }
  if (f.type === 'file') {
    return <div>{label}<UploadBox value={value || ''} onChange={onChange} hint={f.accept ? `Allowed: ${f.accept.replace(/image\//g, '').replace(/,/g, ', ')}` : undefined} /></div>;
  }
  if (f.type === 'select') {
    return (
      <div>
        {label}
        <select id={id} className="a-select" value={value ?? ''} onChange={(e) => onChange(e.target.value)} disabled={f.dis}>
          {(f.opts || []).map((o, i) => <option key={i} value={o}>{o}</option>)}
        </select>
      </div>
    );
  }
  if (f.type === 'textarea') {
    return <div>{label}<textarea id={id} className="a-input" rows="4" placeholder={f.ph} value={value ?? ''} onChange={(e) => onChange(e.target.value)} disabled={f.dis} /></div>;
  }
  const type = ['text', 'email', 'number', 'tel', 'url', 'date', 'time', 'datetime-local', 'color', 'password', 'month'].includes(f.type) ? f.type : 'text';
  return <div>{label}<input id={id} type={type} className={`a-input ${type === 'color' ? 'a-input--color' : ''}`} placeholder={f.ph} value={value ?? ''} onChange={(e) => onChange(e.target.value)} disabled={f.dis} /></div>;
}

const initialValue = (f) => {
  if (f.type === 'checkbox') return Boolean(f.checked);
  if (f.type === 'radio') return (f.options.find((o) => o.checked) || f.options[0] || {}).val;
  if (f.type === 'select') return f.val || (f.opts || [])[0] || '';
  if (f.type === 'file') return '';
  return f.val || '';
};

function SpecForm({ form, buttons, pageKey, blockIndex, onAddRow, registry }) {
  const toast = useToast();
  const [state, update] = usePageState(pageKey);
  const fKey = `f${blockIndex}`;
  const fields = useMemo(() => form.sections.flatMap((s) => s.fields), [form]);
  const defaults = useMemo(() => Object.fromEntries(fields.map((f) => [f.k, initialValue(f)])), [fields]);
  const [values, setValues] = useState(() => ({ ...defaults, ...(state[fKey] || {}) }));
  const [lang, setLang] = useState(0);

  useEffect(() => { setValues({ ...defaults, ...(state[fKey] || {}) }); }, [pageKey]);

  const submitLabel = buttons.find((b) => SUBMIT_RE.test(b));
  const resetLabel = buttons.find((b) => RESET_RE.test(b));
  const set = (k) => (v) => setValues((s) => ({ ...s, [k]: v }));
  const isEmpty = (f, v) => !String(v ?? '').trim() || (f.type === 'select' && /^select\b/i.test(String(v)));
  const missingField = (vals, strict = true) => fields.find((f) => f.req && !['checkbox', 'radio', 'file'].includes(f.type) && isEmpty(f, vals[f.k]) && (strict || !isEmpty(f, initialValue(f))));
  const valuesRef = useRef(values);
  valuesRef.current = values;

  useEffect(() => {
    const meaningful = fields.length >= 3 || fields.some((f) => !['radio', 'select', 'checkbox'].includes(f.type));
    if (!registry || submitLabel || !meaningful) return undefined;
    registry.current[fKey] = {
      missing: () => missingField(valuesRef.current, false),
      save: () => update((s) => ({ ...s, [fKey]: valuesRef.current })),
      reset: () => setValues(defaults),
    };
    const reg = registry.current;
    return () => { delete reg[fKey]; };
  }, [registry, submitLabel, fKey, defaults]);

  const submit = () => {
    const missing = missingField(values);
    if (missing) { toast(`${(missing.label || 'This field').replace(/\s*\*\s*$/, '')} is required`, 'info'); return; }
    if (onAddRow && onAddRow(fields, values)) {
      setValues(defaults);
      update((s) => ({ ...s, [fKey]: undefined }));
      toast('Added successfully');
      return;
    }
    update((s) => ({ ...s, [fKey]: values }));
    toast('Saved successfully');
  };

  return (
    <div className="a-spec-form">
      {form.langs && (
        <div className="a-lang-tabs" role="tablist">
          {form.langs.map((l, i) => <button key={l} type="button" role="tab" aria-selected={lang === i} className={lang === i ? 'active' : ''} onClick={() => setLang(i)}>{l}</button>)}
        </div>
      )}
      {form.sections.map((s, si) => (
        <div key={si} className={`a-spec-section ${s.title ? 'has-title' : ''}`}>
          {s.title && <h3 className="a-spec-section__title">{s.title}</h3>}
          <div className="a-grid12">
            {s.fields.map((f) => <div key={f.k} style={{ gridColumn: `span ${f.span}` }}><Field f={f} value={values[f.k]} onChange={set(f.k)} /></div>)}
          </div>
        </div>
      ))}
      {(submitLabel || resetLabel) && (
        <div className="a-form-actions">
          {resetLabel && <button type="button" className="a-btn a-btn--light" onClick={() => setValues(defaults)}>{resetLabel}</button>}
          {submitLabel && <button type="button" className="a-btn a-btn--primary" onClick={submit}>{submitLabel}</button>}
        </div>
      )}
    </div>
  );
}

function SpecLines({ lines }) {
  const positioned = lines.some((row) => row.length > 1);
  return (
    <div className={`a-lines ${positioned ? 'has-positioned' : ''}`}>
      <div className="a-lines__inner">
      {lines.map((row, ri) => {
        const positioned = row.length > 1;
        const height = Math.max(...row.map((it) => (it.img ? Math.min(it.h, 160) : Math.min(it.fs, 28) * 1.45)));
        return (
          <div key={ri} className={`a-lines__row ${positioned ? 'is-positioned' : ''}`} style={positioned ? { '--h': `${Math.ceil(height)}px` } : undefined}>
            {row.map((it, ii) => {
              const next = row[ii + 1];
              const style = positioned ? { '--x': `${it.x}%`, '--mw': `${Math.max(8, (next ? next.x : 100) - it.x - 1)}%` } : {};
              return it.img
                ? <Img key={ii} src={it.img} alt="" style={{ ...style, width: Math.min(it.w, 160), height: Math.min(it.h, 160) }} className="a-lines__item a-lines__img" />
                : <span key={ii} className="a-lines__item" style={{ ...style, fontSize: Math.min(it.fs, 28), fontWeight: it.fw, color: it.c }}>{it.t}</span>;
            })}
          </div>
        );
      })}
      </div>
    </div>
  );
}

function SpecChart({ title }) {
  const [tab, setTab] = useState('year');
  const d = charts['earning-statistics'][tab];
  return (
    <>
      <div className="a-sec-head a-sec-head--chart">
        <span />
        <div className="a-seg" role="tablist">
          {[['year', 'This Year'], ['month', 'This Month'], ['week', 'This Week']].map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{l}</button>)}
        </div>
      </div>
      <LineChart labels={d.label} height={300} series={[
        { name: title && /order/i.test(title) ? 'Orders' : 'In-house', color: '#4fa7ff', data: d['inhouse-earn'] },
        { name: 'Vendor', color: '#82c662', data: d['vendor-earn'] },
      ]} />
    </>
  );
}

function Block({ block, pageKey, index, tableIndex, addRow, registry }) {
  const { path, search } = useRouter();
  const hasTable = Boolean(block.table);
  return (
    <section className={`a-card ${hasTable ? '' : 'a-card--pad'} a-spec-block`} style={block.bg ? { background: block.bg } : undefined}>
      {!hasTable && (block.title || block.sub || block.filters) && (
        <div className="a-spec-head">
          <div>
            {block.title && <h2>{block.icon && <img src={block.icon} alt="" width="20" />}{block.title}</h2>}
            {block.sub && <p>{block.sub}</p>}
          </div>
          {block.filters && (
            <div className="a-spec-filters">
              {block.filters.map((f) => (
                <select key={f.k} className="a-select a-select--sm" defaultValue={f.val || f.opts?.[0]} aria-label={f.label || 'Filter'}>
                  {(f.opts || []).map((o, i) => <option key={i}>{o}</option>)}
                </select>
              ))}
            </div>
          )}
        </div>
      )}
      {block.tabs && block.tabs.length > 0 && !block.form?.langs && (
        <div className="a-subtabs">
          {block.tabs.map((t) => {
            const active = t.to ? t.to === path + search || t.to === path : t.active;
            return t.to ? <Link key={t.t + t.to} to={t.to} className={active ? 'active' : ''}>{t.t}</Link> : <span key={t.t} className={t.active ? 'active' : ''}>{t.t}</span>;
          })}
        </div>
      )}
      {block.chart && <SpecChart title={block.title} />}
      {block.lines && !block.chart && <SpecLines lines={block.lines} />}
      {block.form && <SpecForm form={block.form} buttons={block.buttons} pageKey={pageKey} blockIndex={index} onAddRow={tableIndex >= 0 && block.addsRows ? addRow : null} registry={registry} />}
      {hasTable && <SpecTable table={block.table} pageKey={pageKey} blockIndex={index} search={block.search} buttons={block.buttons} title={block.title} />}
    </section>
  );
}

export default function SpecPage({ spec, pageKey }) {
  const [, update] = usePageState(pageKey);
  const toast = useToast();
  const registry = useRef({});
  const [hasLooseForms, setHasLooseForms] = useState(false);
  useEffect(() => { setHasLooseForms(Object.keys(registry.current).length > 0); }, [spec]);
  const saveAll = () => {
    const forms = Object.values(registry.current);
    const missing = forms.map((f) => f.missing()).find(Boolean);
    if (missing) { toast(`${(missing.label || 'This field').replace(/\s*\*\s*$/, '')} is required`, 'info'); return; }
    forms.forEach((f) => f.save());
    toast('Saved successfully');
  };
  const allBlocks = spec.rows.flatMap((r) => r.cols.flatMap((c) => c.blocks));
  const tableIndex = allBlocks.findIndex((b) => b.table);
  const tableBlock = tableIndex >= 0 ? allBlocks[tableIndex] : null;
  const { path, search } = useRouter();

  useEffect(() => { document.title = spec.docTitle || spec.title; }, [spec]);

  const addRow = (fields, values) => {
    if (!tableBlock) return false;
    const norm = (s) => (s || '').toLowerCase().replace(/[^a-z]/g, '');
    const cells = tableBlock.table.th.map((h, i) => {
      if (i === 0) return { t: '0' };
      const f = fields.find((x) => x.label && (norm(x.label).includes(norm(h)) || norm(h).includes(norm(x.label).slice(0, 8))) && norm(h));
      const sample = tableBlock.table.rows[0]?.[i] || {};
      if (sample.acts) return { t: '', acts: sample.acts };
      if (sample.on !== undefined) return { t: '', on: true };
      if (!f) return { t: sample.badge ? 'Active' : '-', badge: sample.badge };
      const v = values[f.k];
      if (f.type === 'file') return { t: '', img: v };
      return { t: typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v ?? '') };
    });
    update((s) => {
      const k = `t${tableIndex}`;
      return { ...s, [k]: { ...(s[k] || {}), added: [cells, ...((s[k] || {}).added || [])] } };
    });
    return true;
  };

  let blockIndex = -1;
  return (
    <div className="a-page a-spec">
      <div className="a-page-title">
        <h1>
          {spec.icon && <img src={spec.icon} alt="" width="24" height="24" />}
          <span>{spec.title}</span>
          {spec.count != null && <span className="a-count">{spec.count}</span>}
        </h1>
        {spec.sub && <p className="a-page-sub">{spec.sub}</p>}
        {spec.actions?.length > 0 && (
          <div className="a-page-actions">
            {spec.actions.map((a) => (a.to ? <Link key={a.t} to={a.to} className="a-btn a-btn--primary">{a.t}</Link> : null))}
          </div>
        )}
      </div>
      {spec.tabs?.length > 0 && (
        <div className="a-page-tabs">
          {spec.tabs.map((t) => {
            const active = t.to ? (t.to === path + search || t.to === path) : t.active;
            return t.to ? <Link key={t.t + t.to} to={t.to} className={active ? 'active' : ''}>{t.t}</Link> : <span key={t.t} className={t.active ? 'active' : ''}>{t.t}</span>;
          })}
        </div>
      )}
      {spec.rows.map((row, ri) => (
        <div key={ri} className="a-grid12 a-spec-row">
          {row.cols.map((col, ci) => (
            <div key={ci} style={{ gridColumn: `span ${col.span}` }} className={`a-spec-col ${col.blocks.length === 1 && row.cols.length > 1 ? 'a-spec-col--fill' : ''}`}>
              {col.blocks.map((block) => {
                blockIndex += 1;
                return <Block key={blockIndex} block={block} pageKey={pageKey} index={blockIndex} tableIndex={tableIndex} addRow={addRow} registry={registry} />;
              })}
            </div>
          ))}
        </div>
      ))}
      {hasLooseForms && (
        <div className="a-sticky-actions">
          <button type="button" className="a-btn a-btn--light" onClick={() => Object.values(registry.current).forEach((f) => f.reset())}>Reset</button>
          <button type="button" className="a-btn a-btn--primary" onClick={saveAll}>Save Information</button>
        </div>
      )}
    </div>
  );
}

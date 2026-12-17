import { useEffect, useState } from 'react';
import { useToast } from '../../components/Toast';
import { Link, useRouter } from '../../router';
import { Badge, Confirm, Img, Toggle } from '../components/ui';
import { money, ORDER_STATUS } from '../format';
import { useAdminData } from '../store';
import ComingSoonPage from './ComingSoonPage';

const DELIVERY_MEN = ['Will Smith (+88012**** )', 'Demo Deliveryman (+88011**** )', 'Demo Deliveryman 1 (01**** )', 'Test test (+88017**** )'];

function InfoCard({ icon, title, action, children }) {
  return (
    <section className="a-card a-card--pad a-info-card">
      <div className="a-info-card__head">
        <h3><img src={icon} alt="" width="18" />{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function KeyValue({ rows }) {
  return (
    <table className="a-kv">
      <tbody>
        {rows.filter(([, v]) => v).map(([k, v]) => (
          <tr key={k}><td>{k}</td><td>:</td><td className={k === 'Name' || k === 'Contact' || k === 'Zip Code' ? 'a-strong' : ''}>{v}</td></tr>
        ))}
      </tbody>
    </table>
  );
}

export default function OrderDetailsPage({ id }) {
  const { orders, updateOrder } = useAdminData();
  const { query } = useRouter();
  const toast = useToast();
  const order = orders.find((o) => String(o.id) === String(id));
  const [pending, setPending] = useState(null);
  const [incentive, setIncentive] = useState('0');
  const [expected, setExpected] = useState('');

  useEffect(() => { document.title = `Order Details - #${id}`; }, [id]);
  useEffect(() => {
    if (order && query.get('print') === '1') {
      const t = setTimeout(() => window.print(), 400);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [order, query]);

  if (!order) return <ComingSoonPage title="Order not found" text={`Order #${id} does not exist.`} />;

  const status = ORDER_STATUS[order.status];
  const ship = order.shipping;
  const addressRows = (a) => [['Name', a.Name], ['Contact', a.Contact], ['Country', a.Country], ['City', a.City], ['Zip Code', a['Zip Code']], ['Address', a.Address]];
  const mapUrl = ship ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([ship.Address, ship.City, ship.Country].filter(Boolean).join(', '))}` : null;

  const applyStatus = (value) => {
    updateOrder(order, { status: value });
    toast(`Order status updated to ${ORDER_STATUS[value].label}`);
  };

  return (
    <div className="a-page a-order">
      <div className="a-page-title">
        <h1><img src="/admin/icons/all-orders.png" alt="" width="24" height="24" /><span>Order Details</span></h1>
      </div>
      <div className="a-order__grid">
        <section className="a-card a-card--pad a-order__main">
          <div className="a-order__top">
            <div>
              <h2>Order Details #{order.id}{order.pos && ' (POS)'}</h2>
              <p className="a-muted">{order.date.replace(/^(\d+ \w+) (\d{4}), /, '$1, $2 , ')}</p>
              {order.linked.length > 0 && (
                <p className="a-linked">Linked orders ({order.linked.length}) : {order.linked.map((l) => <Link key={l} to={`/admin/retail/orders/details/${l}`}>#{l}</Link>)}</p>
              )}
              {order.note && <p className="a-note"><strong># Note:</strong> {order.note}</p>}
            </div>
            <div className="a-order__top-right">
              <div className="a-order__btns">
                {!order.pos && <button type="button" className="a-btn a-btn--outline" onClick={() => toast('Editing products is not available in this demo', 'info')}><i className="bi bi-pencil" /> Edit Products</button>}
                <button type="button" className="a-btn a-btn--primary" onClick={() => window.print()}><i className="bi bi-receipt" /> Print Invoice</button>
              </div>
              <p className="a-order__status">Status: <Badge tone={status.tone}>{status.label}</Badge></p>
              {order.pos && (
                <>
                  <p className="a-order__status">Payment Method : <strong>{order.paymentMethod}</strong></p>
                  <p className="a-order__status">Payment Status: <strong className={order.paid ? 'a-text-success' : 'a-text-danger'}>{order.paid ? 'Paid' : 'Unpaid'}</strong></p>
                </>
              )}
            </div>
          </div>

          <div className="a-table-wrap">
            <table className="a-table a-table--items">
              <thead><tr><th>Serial</th><th>Item Details</th><th className="text-center">Quantity</th><th className="text-end">Item Price</th><th className="text-end">Discount</th><th className="text-end">Total Price</th></tr></thead>
              <tbody>
                {order.items.map((it, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td>
                      <div className="a-item">
                        <Img src={it.img} fallback="product" alt="" />
                        <div>
                          <strong>{it.name}</strong>
                          <small><b>Unit Price :</b> {money(it.unit)}</small>
                          {it.variation && <small><b>Variation :</b> {it.variation}</small>}
                        </div>
                      </div>
                    </td>
                    <td className="text-center">{it.qty}</td>
                    <td className="text-end">{money(it.price)}</td>
                    <td className="text-end">{money(it.discount)}</td>
                    <td className="text-end">{money(it.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <dl className="a-summary">
            {order.summary.map(([k, v]) => (
              <div key={k} className={k === 'Total' ? 'is-total' : ''}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
        </section>

        <div className="a-order__side">
          {!order.pos && (
            <section className="a-card a-card--pad">
              <div className="a-pay-head">
                <h3>Payment</h3>
                <Badge tone={order.paid ? 'success' : 'danger'}>{order.paid ? 'Paid' : 'Unpaid'}</Badge>
              </div>
              <KeyValue rows={[['Payment Method', order.paymentMethod], ['Reference Code', order.paymentRef], ['Order Amount', money(order.total)]]} />
            </section>
          )}

          {!order.pos && (
            <section className="a-card a-order__manage">
              <h3 className="a-order__manage-title">Order & Shipping Information</h3>
              <div className="a-card__body">
                <label className="a-label" htmlFor="ord-status">Change Order Status</label>
                <select id="ord-status" className="a-select" value={order.status} onChange={(e) => setPending(e.target.value)}>
                  {Object.entries(ORDER_STATUS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
                </select>

                <div className="a-paybox">
                  <span>Payment Status</span>
                  <strong className={order.paid ? 'a-text-success' : 'a-text-danger'}>{order.paid ? 'Paid' : 'Unpaid'}</strong>
                  <Toggle checked={order.paid} label="Payment status" onChange={(v) => { updateOrder(order, { paid: v }); toast(`Payment status updated to ${v ? 'Paid' : 'Unpaid'}`); }} />
                </div>

                <select className="a-select" value={order.deliveryType === 'By third party delivery service' ? order.deliveryType : 'self'}onChange={(e) => updateOrder(order, { deliveryType: e.target.value === 'self' ? 'By self delivery man' : 'By third party delivery service' })} aria-label="Delivery type">
                  <option value="self">By self delivery man</option>
                  <option value="By third party delivery service">By third party delivery service</option>
                </select>

                {order.deliveryType !== 'By third party delivery service' && (
                  <>
                    <label className="a-label" htmlFor="ord-dm">Delivery Man</label>
                    <select id="ord-dm" className="a-select" value={order.deliveryMan || ''} onChange={(e) => { updateOrder(order, { deliveryMan: e.target.value || null }); toast('Delivery man assigned'); }}>
                      <option value="">Select delivery man</option>
                      {DELIVERY_MEN.map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                    {order.deliveryMan && (
                      <div className="a-dm-mini">
                        <Img src="" fallback="user" alt="" />
                        <span><strong>{order.deliveryMan.split(' (')[0]}</strong><small>{order.deliveryMan.match(/\((.*)\)/)?.[1]}</small></span>
                      </div>
                    )}
                    <label className="a-label" htmlFor="ord-inc">Delivery man incentive ($) <i className="bi bi-info-circle" title="Encourage your deliveryman by giving him incentive" /></label>
                    <div className="a-inline-form">
                      <input id="ord-inc" type="number" min="0" className="a-input" value={incentive} onChange={(e) => setIncentive(e.target.value)} />
                      <button type="button" className="a-btn a-btn--primary" onClick={() => toast('Delivery man incentive updated')}>Update</button>
                    </div>
                    <label className="a-label" htmlFor="ord-exp">Expected delivery date</label>
                    <input id="ord-exp" type="date" className="a-input" value={expected} onChange={(e) => { setExpected(e.target.value); toast('Expected delivery date updated'); }} />
                  </>
                )}
              </div>
            </section>
          )}

          {ship && (
            <InfoCard icon="/admin/icons/vendor-information.png" title="Shipping address" action={<button type="button" className="a-icon-outline" title="Edit" aria-label="Edit shipping address" onClick={() => toast('Address editing is not available in this demo', 'info')}><i className="bi bi-pencil-fill" /></button>}>
              <KeyValue rows={addressRows(ship)} />
            </InfoCard>
          )}
          {ship && (
            <section className="a-card a-card--pad a-map-card">
              <h3>Shipping Location</h3>
              <a href={mapUrl} target="_blank" rel="noreferrer" className="a-btn a-btn--outline">On Map</a>
            </section>
          )}
          {order.billing && (
            <InfoCard icon="/admin/icons/vendor-information.png" title="Billing address" action={<button type="button" className="a-icon-outline" title="Edit" aria-label="Edit billing address" onClick={() => toast('Address editing is not available in this demo', 'info')}><i className="bi bi-pencil-fill" /></button>}>
              {order.billing === 'same' ? <p className="a-strong a-muted-strong">Same as shipping address</p> : <KeyValue rows={addressRows(order.billing)} />}
            </InfoCard>
          )}
          {order.customerInfo && (
            <InfoCard icon="/admin/icons/vendor-information.png" title="Customer Information">
              <div className="a-media">
                <Img src={order.customerInfo.img} fallback="user" alt="" className="a-avatar-70 a-round" />
                <div>
                  {order.customerId ? <Link to={`/admin/people/customer/view/${order.customerId}`} className="a-strong">{order.customerInfo.name}</Link> : <span className="a-strong">{order.customerInfo.name}</span>}
                  <small><b>{order.customerInfo.orders}</b> Orders</small>
                  {order.customerInfo.phone && <small className="a-strong">{order.customerInfo.phone}</small>}
                  {order.customerInfo.email && <small>{order.customerInfo.email}</small>}
                </div>
              </div>
            </InfoCard>
          )}
          {order.shop && (
            <InfoCard icon="/admin/icons/shop-information.png" title="Shop Information">
              <div className="a-media a-media--center">
                <Img src={order.shop.img} alt="" className="a-avatar-70" />
                <div>
                  {order.vendorId ? <Link to={`/admin/people/vendors/view/${order.vendorId}`} className="a-strong">{order.shop.name}</Link> : <span className="a-strong">{order.shop.name}</span>}
                  <small><b>{order.shop.orders}</b> Orders Served</small>
                </div>
              </div>
            </InfoCard>
          )}
        </div>
      </div>
      <Confirm
        open={Boolean(pending)}
        tone="primary"
        title="Are you sure Change this?"
        text={pending ? `Order status will be changed to ${ORDER_STATUS[pending].label}.` : ''}
        confirmLabel="Yes, Change it!"
        onConfirm={() => applyStatus(pending)}
        onClose={() => setPending(null)}
      />
    </div>
  );
}

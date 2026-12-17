import { useEffect, useState } from 'react';
import data from '../../data/siteData';
import { useRouter } from '../../router';
import { DEMO_ADMIN, signIn } from '../auth';

export default function LoginPage({ onLogin }) {
  const { navigate, query } = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { document.title = 'Admin | Login'; }, []);

  const submit = (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Please enter a valid email address');
    if (password.length < 8) return setError('Password must be at least 8 characters');
    const session = signIn(email, password, remember);
    if (!session) return setError('Credentials does not match.');
    onLogin(session);
    const next = query.get('next');
    navigate(next && next.startsWith('/admin') ? next : '/admin/retail/dashboard', { replace: true });
    return null;
  };

  const fill = () => {
    setEmail(DEMO_ADMIN.email);
    setPassword(DEMO_ADMIN.password);
    setError('');
  };

  return (
    <div className="a-login">
      <div className="a-login__art" style={{ backgroundImage: 'url(/admin/icons/login-bg.webp)' }}>
        <div className="a-login__intro">
          <img src={data.logo} alt="Logo" className="a-login__logo" />
          <h1>Make Your Business <strong>Profitable...</strong></h1>
        </div>
      </div>
      <div className="a-login__panel">
        <span className="a-login__version">Software version : 16.7</span>
        <form className="a-login__form" onSubmit={submit} noValidate>
          <h2>Sign In</h2>
          <p className="a-login__lead">Welcome back to Admin Login</p>
          <label htmlFor="adm-email">Email</label>
          <input id="adm-email" type="email" className="a-input" placeholder="email@address.com" value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} autoComplete="username" />
          <label htmlFor="adm-password">Password</label>
          <div className="a-input-group">
            <input id="adm-password" type={show ? 'text' : 'password'} className="a-input" placeholder="Minimum 8 characters required" value={password} onChange={(e) => { setPassword(e.target.value); setError(''); }} autoComplete="current-password" />
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}><i className={`bi ${show ? 'bi-eye' : 'bi-eye-slash'}`} /></button>
          </div>
          <label className="a-check">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            <span>Remember me</span>
          </label>
          {error && <p className="a-form-error" role="alert">{error}</p>}
          <button type="submit" className="a-btn a-btn--primary a-btn--block">Sign In</button>
          <div className="a-login__demo">
            <div>
              <span>Email : {DEMO_ADMIN.email}</span>
              <span>Password : {DEMO_ADMIN.password}</span>
            </div>
            <button type="button" onClick={fill} aria-label="Fill demo credentials" title="Copy"><i className="bi bi-copy" /></button>
          </div>
        </form>
      </div>
    </div>
  );
}

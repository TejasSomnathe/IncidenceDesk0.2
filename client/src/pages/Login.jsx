import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/layout/AuthLayout';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import ErrorMessage from '../components/common/ErrorMessage';
import { useAuth } from '../hooks/useAuth';
import { getErrorMessage } from '../api/axios';
import { validateLogin } from '../utils/validators';

export default function Login() {
  const { login, isAuthenticated, initializing } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const registered = Boolean(location.state?.registered);
  const redirectTo = location.state?.from || '/dashboard';

  if (!initializing && isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  function update(field, value) {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setServerError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validation = validateLogin(values);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setLoading(true);
    setServerError('');
    try {
      await login(values.email.trim(), values.password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err, 'Login failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <div className="auth-card">
        <h1 className="auth-card__title">Sign in</h1>
        <p className="auth-card__subtitle">Use your IncidentDesk Pro account to continue.</p>

        {registered && (
          <p className="notice notice--success" role="status">
            Registration successful. Sign in with your new engineer account.
          </p>
        )}
        {serverError && <ErrorMessage message={serverError} />}

        <form onSubmit={handleSubmit} noValidate className="auth-form">
          <Input
            label="Email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@company.com"
            value={values.email}
            onChange={(event) => update('email', event.target.value)}
            error={errors.email}
            autoFocus
          />
          <Input
            label="Password"
            type="password"
            required
            autoComplete="current-password"
            placeholder="Enter your password"
            value={values.password}
            onChange={(event) => update('password', event.target.value)}
            error={errors.password}
          />
          <Button type="submit" fullWidth loading={loading} disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>

        <p className="auth-card__switch">
          New to IncidentDesk Pro? <Link to="/register">Create an engineer account</Link>
        </p>
      </div>
    </AuthLayout>
  );
}

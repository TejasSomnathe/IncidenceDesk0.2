import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/layout/AuthLayout';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import ErrorMessage from '../components/common/ErrorMessage';
import { useAuth } from '../hooks/useAuth';
import { getErrorMessage } from '../api/axios';
import { validateRegister } from '../utils/validators';

export default function Register() {
  const { register, isAuthenticated, initializing } = useAuth();
  const navigate = useNavigate();

  const [values, setValues] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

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
    const validation = validateRegister(values);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setLoading(true);
    setServerError('');
    try {
      await register({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      });
      navigate('/login', { replace: true, state: { registered: true } });
    } catch (err) {
      setServerError(getErrorMessage(err, 'Registration failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <div className="auth-card">
        <h1 className="auth-card__title">Create an account</h1>
        <p className="auth-card__subtitle">
          New accounts are created with the <strong>Engineer</strong> role. Admin accounts are created by the
          database seed script.
        </p>

        {serverError && <ErrorMessage message={serverError} />}

        <form onSubmit={handleSubmit} noValidate className="auth-form">
          <Input
            label="Full name"
            required
            autoComplete="name"
            placeholder="Jane Engineer"
            value={values.name}
            onChange={(event) => update('name', event.target.value)}
            error={errors.name}
            autoFocus
            maxLength={80}
          />
          <Input
            label="Email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@company.com"
            value={values.email}
            onChange={(event) => update('email', event.target.value)}
            error={errors.email}
          />
          <Input
            label="Password"
            type="password"
            required
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={values.password}
            onChange={(event) => update('password', event.target.value)}
            error={errors.password}
            hint="Use at least 8 characters."
          />
          <Input
            label="Confirm password"
            type="password"
            required
            autoComplete="new-password"
            placeholder="Repeat your password"
            value={values.confirmPassword}
            onChange={(event) => update('confirmPassword', event.target.value)}
            error={errors.confirmPassword}
          />
          <Button type="submit" fullWidth loading={loading} disabled={loading}>
            {loading ? 'Creating account…' : 'Create engineer account'}
          </Button>
        </form>

        <p className="auth-card__switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </AuthLayout>
  );
}

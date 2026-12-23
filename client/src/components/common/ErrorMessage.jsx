import Button from './Button';
import { AlertIcon } from './Icons';

export default function ErrorMessage({ message, onRetry, retryLabel = 'Try again' }) {
  if (!message) return null;
  return (
    <div className="error-box" role="alert">
      <span className="error-box__icon">
        <AlertIcon />
      </span>
      <div className="error-box__content">
        <p className="error-box__message">{message}</p>
        {onRetry && (
          <Button variant="secondary" size="sm" onClick={onRetry}>
            {retryLabel}
          </Button>
        )}
      </div>
    </div>
  );
}

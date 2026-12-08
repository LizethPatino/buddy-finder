
/**
 * Shared loading, error and empty-state component.
 */

import './ApiStatus.css';

interface ApiStatusProps {
  status: 'loading' | 'error' | 'empty';
  message: string;
  onRetry?: () => void;
}

/**
 * Displays the current status of an API-driven screen.
 */
function ApiStatus({
  status,
  message,
  onRetry,
}: ApiStatusProps) {
  return (
    <div
      className={`api-status api-status-${status}`}
      role={status === 'error' ? 'alert' : 'status'}
    >
      {status === 'loading' && (
        <span
          className="api-loading-spinner"
          aria-hidden="true"
        />
      )}

      <p>{message}</p>

      {status === 'error' && onRetry && (
        <button
          type="button"
          className="secondary-button"
          onClick={onRetry}
        >
          Try again
        </button>
      )}
    </div>
  );
}

export default ApiStatus;

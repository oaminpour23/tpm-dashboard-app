export function ErrorBanner({ message, hasData }: { message: string; hasData: boolean }) {
  return (
    <div className="banner" role="alert">
      <strong>{message}.</strong>{' '}
      {hasData ? 'Showing the last data that loaded. Try Refresh data again.' : 'Try Refresh data again in a moment.'}
    </div>
  );
}

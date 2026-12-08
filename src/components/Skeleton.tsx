export function Skeleton() {
  return (
    <div className="skeleton" aria-busy="true" aria-label="Loading data from the source sheets">
      <div className="grid-2">
        <div className="card sk-block tall" />
        <div className="card sk-block tall" />
      </div>
      <div className="grid">
        {Array.from({ length: 5 }, (_, i) => <div key={i} className="card sk-block" />)}
      </div>
    </div>
  );
}

export function PageHeader({
  pretitle,
  title,
  actions,
}: {
  pretitle: string;
  title: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
      <div className="min-w-0 flex-1">
        <p className="text-muted text-caption font-medium">{pretitle}</p>
        <h1 className="text-primary text-h5 font-semibold">{title}</h1>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

const VARIANT_CLASS = {
  primary: 'card-reviews',
  skills: 'card-skills',
  certs: 'card-certs',
  notes: 'card-notes',
};

export default function StatCard({ icon: Icon, label, value, sublabel, variant = 'primary' }) {
  return (
    <div className={`card ${VARIANT_CLASS[variant] || VARIANT_CLASS.primary} flex items-center gap-4`}>
      {Icon && (
        <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-md bg-primary-50 text-primary-700 dark:bg-primary-900/50 dark:text-primary-200">
          <Icon size={20} />
        </div>
      )}
      <div>
        <p className="font-mono text-2xl font-semibold leading-tight">{value}</p>
        <p className="text-sm text-ink-light/60 dark:text-ink-dark/60">{label}</p>
        {sublabel && <p className="text-xs text-ink-light/40 dark:text-ink-dark/40">{sublabel}</p>}
      </div>
    </div>
  );
}

const LEVELS = [
  { name: "Too easy to guess", color: "var(--danger)" },
  { name: "Weak", color: "var(--danger)" },
  { name: "Fair", color: "var(--links)" },
  { name: "Strong", color: "var(--accent)" },
];

/** Length counts most, then how many kinds of signs there are. */
function strengthOf(password: string) {
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^a-zA-Z\d]/].filter((kind) =>
    kind.test(password),
  ).length;
  const variety = new Set(password).size;
  const score = Math.min(password.length, variety * 1.6) + kinds * 1.5;
  return score < 8 ? 0 : score < 12 ? 1 : score < 17 ? 2 : 3;
}

export function PasswordStrength({ password }: { password: string }) {
  if (!password) return null;
  const level = strengthOf(password);
  const { name, color } = LEVELS[level]!;
  return (
    <div className="-mt-2.5 flex items-center gap-3">
      <span aria-hidden className="grid flex-1 grid-cols-4 gap-1">
        {LEVELS.map((step, i) => (
          <i
            key={step.name}
            className="h-1 rounded-full bg-line transition-colors"
            style={i <= level ? { background: color } : undefined}
          />
        ))}
      </span>
      <output className="text-[13px] text-muted">{name}</output>
    </div>
  );
}

const LEVELS = ['Too Short', 'Weak', 'Fair', 'Good', 'Strong'];

export function password_score(password: string): number {
  if (password.length < 8) return 0;
  let score = 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
}

export function PasswordMeter({ password }: { password: string }) {
  const score = password_score(password);

  return (
    <div className="password_meter" data-level={score} role="status" aria-live="polite">
      <div className="password_meter_bars" aria-hidden="true">
        {[1, 2, 3, 4].map((step) => (
          <span key={step} className="password_meter_bar" />
        ))}
      </div>
      <span className="password_meter_label">Password Strength: {LEVELS[score]}</span>
    </div>
  );
}

import * as Flags from "country-flag-icons/react/3x2";

export default function CountryFlag({ cca2, name, className = "country-flag" }) {
  const FlagIcon = cca2 ? Flags[cca2.toUpperCase()] : null;

  if (FlagIcon) {
    return (
      <span className={`${className}-wrap`} aria-hidden="false">
        <FlagIcon className={className} role="img" aria-label={`${name} flag`} />
      </span>
    );
  }

  return (
    <span
      className={`${className}-fallback`}
      role="img"
      aria-label={`${name} flag unavailable`}
      title="Flag unavailable for this territory"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
        <circle cx="12" cy="12" r="9" />
        <path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
      </svg>
    </span>
  );
}

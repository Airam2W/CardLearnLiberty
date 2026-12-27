import { useId, useState } from "react";

type PasswordFieldProps = {
  label: string;
  showLabel: string;
  hideLabel: string;
  autoComplete: "current-password" | "new-password";
  disabled: boolean;
};

export default function PasswordField({
  label, showLabel, hideLabel, autoComplete, disabled,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const id = useId();

  return (
    <div className="password-control">
      <label htmlFor={id}>{label}</label>
      <span className="password-field">
        <input
          id={id}
          name="password"
          type={visible ? "text" : "password"}
          minLength={6}
          autoComplete={autoComplete}
          required
          disabled={disabled}
        />
        <button
          type="button"
          className="password-toggle"
          aria-label={visible ? hideLabel : showLabel}
          aria-pressed={visible}
          disabled={disabled}
          onClick={() => setVisible(!visible)}
        >
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/>
            <circle cx="12" cy="12" r="3"/>
            {visible && <path d="m3 3 18 18"/>}
          </svg>
        </button>
      </span>
    </div>
  );
}

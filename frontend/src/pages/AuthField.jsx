import { useState } from "react";

export default function AuthField({ label, name, type = "text", value, onChange, error, autoComplete }) {
    const [show, setShow] = useState(false);
    const isPassword = type === "password";

    return (
        <div className="fm-field">
            <label htmlFor={name}>{label}</label>
            <div className="fm-input-wrap">
                <input
                    id={name}
                    name={name}
                    type={isPassword && show ? "text" : type}
                    value={value}
                    onChange={onChange}
                    autoComplete={autoComplete}
                    className={`fm-input ${error ? "invalid" : ""}`}
                    style={isPassword ? { paddingRight: 64 } : undefined}
                />
                {isPassword && (
                    <button type="button" className="fm-eye" onClick={() => setShow((s) => !s)}>
                        {show ? "Hide" : "Show"}
                    </button>
                )}
            </div>
            {error && <div className="fm-field-error">{error}</div>}
        </div>
    );
}

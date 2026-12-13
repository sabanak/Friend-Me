const COLORS = [
    "linear-gradient(135deg,#6366f1,#a855f7)", "linear-gradient(135deg,#ec4899,#f97316)",
    "linear-gradient(135deg,#06b6d4,#3b82f6)", "linear-gradient(135deg,#10b981,#06b6d4)",
    "linear-gradient(135deg,#f59e0b,#ef4444)", "linear-gradient(135deg,#8b5cf6,#ec4899)",
];

export default function Avatar({ name = "?", size = 40 }) {
    const i = [...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % COLORS.length;
    return (
        <div
            className="fm-avatar"
            style={{ width: size, height: size, background: COLORS[i], fontSize: size * 0.42 }}
        >
            {name.charAt(0).toUpperCase()}
        </div>
    );
}

const COLORS = ["#4CBB17", "#2E9E6B", "#3A86FF", "#8E5CF7", "#E9724C", "#D6457A", "#F0A202"];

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

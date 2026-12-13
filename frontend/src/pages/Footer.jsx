import React from "react";

export default function Footer() {
    return (
        <footer className="fm-footer">
            <span className="fm-footer-brand">FriendMe 💬</span>
            <span>© {new Date().getFullYear()} Friend-Me All rights reserved.Developed by Sabana K K</span>
            <span className="fm-footer-made">Built with React &amp; Django</span>
        </footer>
    );
}

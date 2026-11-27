"use client";

import Link from "next/link";
import { useSession } from "@/components/session-provider";

const tools = [
  { href: "/studio", number: "01", label: "Content studio", description: "Shape your thoughts into ready-to-share content.", icon: "✦", tone: "lavender" },
  { href: "/helpdesk", number: "02", label: "Helpdesk chat", description: "Get clear answers with a little help from AI.", icon: "◌", tone: "peach" },
  { href: "/images", number: "03", label: "Image studio", description: "Turn a simple prompt into a visual direction.", icon: "▧", tone: "mint" }
];

export default function DashboardPage() {
  const { user } = useSession();
  const dashboardTools = user?.role === "admin"
    ? [...tools, { href: "/admin/students", number: "04", label: "Student directory", description: "Manage student records and review academic summaries.", icon: "♙", tone: "mint" }]
    : tools;

  return (
    <div className="workspace-page">
      <div className="workspace-heading">
        <div><p className="eyebrow">YOUR SPACE, YOUR PACE</p><h1>A little room to create.</h1><p>Choose a studio and turn your next idea into something real.</p></div>
        <div className="date-pill"><span className="online-dot" /> Your workspace is ready</div>
      </div>
      <section className="welcome-panel">
        <div><span className="welcome-kicker">WELCOME TO ASTER</span><h2>Make something<br />wonderful today.</h2><p>Your creative tools, conversations, and ideas all start here.</p><Link className="button button-dark" href="/studio">Start creating <span aria-hidden="true">↗</span></Link></div>
        <div className="welcome-art" aria-hidden="true"><div className="art-sun" /><div className="art-arc art-arc-one" /><div className="art-arc art-arc-two" /><span className="art-spark">✳</span><span className="art-note">ideas<br />live here</span></div>
      </section>
      <div className="section-title-row"><div><p className="eyebrow">YOUR TOOLKIT</p><h2>Pick up where inspiration leads</h2></div><span className="tool-count">03 studios</span></div>
      <section className="tool-grid">
        {dashboardTools.map((tool) => <Link className="tool-card" href={tool.href} key={tool.href}>
          <div className={`tool-icon ${tool.tone}`}>{tool.icon}</div><span className="tool-number">{tool.number}</span>
          <h3>{tool.label}</h3><p>{tool.description}</p><span className="tool-arrow">Explore studio <b>↗</b></span>
        </Link>)}
      </section>
      <section className="gentle-note"><span>✦</span><p><strong>A note from Aster</strong> Your ideas belong to you. We keep your workspace simple, secure, and ready when inspiration strikes.</p></section>
    </div>
  );
}

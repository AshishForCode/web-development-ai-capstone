import Link from "next/link";

const services = [
  { id: "01", title: "Content studio", description: "Turn a topic into a blog, email, social post, or a first draft worth refining.", href: "/register", icon: "✎", label: "WRITE A FIRST DRAFT" },
  { id: "02", title: "Helpdesk chat", description: "Ask a question and keep the conversation going with a friendly assistant.", href: "/register", icon: "◌", label: "FIND A CLEAR ANSWER" },
  { id: "03", title: "Image studio", description: "Explore visual directions with keyless image generation and prompt tools.", href: "/register", icon: "▧", label: "MAKE A VISUAL IDEA" }
];

export default function ServicesPage() {
  return (
    <div className="public-wrap subpage">
      <section className="subpage-hero">
        <p className="eyebrow"><span className="eyebrow-dot" /> YOUR IDEAS, WITH A LITTLE HELP</p>
        <h1>Three studios.<br /><span>So many places to go.</span></h1>
        <p className="hero-lede">Pick the kind of help you need right now. You can always switch direction later.</p>
      </section>
      <section className="service-list">{services.map((service) => <article className="service-row" key={service.id}><span className="service-id">{service.id}</span><div className="service-icon">{service.icon}</div><div className="service-copy"><p className="eyebrow">{service.label}</p><h2>{service.title}</h2><p>{service.description}</p></div><Link href={service.href} aria-label={`Open ${service.title}`} className="round-arrow">↗</Link></article>)}</section>
      <section className="service-note"><span>✦</span><div><h2>Good to know</h2><p>Aster shows which AI provider is active and whether a tool is using its local demo mode. Your API keys stay on the server.</p></div></section>
      <div className="subpage-cta"><p>Want to see what’s possible?</p><Link className="button button-dark" href="/register">Create your account <span>↗</span></Link></div>
    </div>
  );
}

import Link from "next/link";

export default function AboutPage() {
  return (
    <div className="public-wrap subpage">
      <section className="subpage-hero">
        <p className="eyebrow"><span className="eyebrow-dot" /> A LITTLE ABOUT US</p>
        <h1>Technology should<br />feel <span>more human.</span></h1>
        <p className="hero-lede">Aster Studio is a small, welcoming space for turning everyday ideas into words, conversations, and images.</p>
      </section>
      <section className="about-story">
        <div className="about-poster"><span>MAKE<br />SPACE<br /><i>✳</i><br />FOR IDEAS</span><small>ASTER STUDIO · EST. TODAY</small></div>
        <div><p className="eyebrow">OUR POINT OF VIEW</p><h2>Good tools make room for good thinking.</h2><p>We believe AI works best as a thoughtful assistant, not a loud replacement. Aster brings a few useful creative tools into one calm workspace, so you can focus on the idea and decide what happens next.</p><p>Every feature is designed to be straightforward, transparent about its AI provider, and useful even when live AI credentials are not configured.</p><Link className="text-link" href="/services">Explore the studios <span>→</span></Link></div>
      </section>
      <section className="values-grid"><article><span>01</span><h3>Clear by design</h3><p>Simple paths, honest status, and no mysterious black boxes.</p></article><article><span>02</span><h3>People stay in charge</h3><p>You bring the context and make the call on every result.</p></article><article><span>03</span><h3>Built to be useful</h3><p>Small, practical tools for the work you want to do today.</p></article></section>
      <div className="subpage-cta"><p>Curious what you can make?</p><Link className="button button-dark" href="/services">Take a look <span>↗</span></Link></div>
    </div>
  );
}

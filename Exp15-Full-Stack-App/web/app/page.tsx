import Link from "next/link";

const highlights = [
  { number: "01", title: "Words with a little more wonder", copy: "Draft thoughtful content that still sounds like you.", color: "lavender" },
  { number: "02", title: "Answers without the runaround", copy: "A friendly helpdesk for the questions on your mind.", color: "peach" },
  { number: "03", title: "A picture for that feeling", copy: "Explore a visual idea from a few words and a spark.", color: "mint" }
];

export default function HomePage() {
  return (
    <>
      <section className="hero public-wrap">
        <div className="hero-copy">
          <p className="eyebrow"><span className="eyebrow-dot" /> A CALMER KIND OF CREATIVE SPACE</p>
          <h1>Good ideas deserve <span>a little room.</span></h1>
          <p className="hero-lede">Aster brings your writing, questions, and visual ideas together in one thoughtful AI workspace.</p>
          <div className="hero-actions"><Link className="button button-dark" href="/register">Create your account <span aria-hidden="true">↗</span></Link><Link className="text-link" href="/services">See what you can make <span>→</span></Link></div>
          <div className="hero-proof"><div className="proof-avatars"><span>A</span><span>M</span><span>J</span><b>+</b></div><p>Made for curious minds<br /><strong>and everyday makers</strong></p></div>
        </div>
        <div className="hero-visual" aria-label="Abstract illustration of creative ideas">
          <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" /><div className="hero-orbit orbit-three" />
          <div className="hero-sun">✦</div><div className="hero-card hero-card-note"><span className="mini-label">A GOOD START</span><p>One idea at a time.<br /><strong>See where it takes you.</strong></p><span className="note-line" /></div>
          <div className="hero-card hero-card-stamp"><span>MAKE</span><b>SPACE</b><span>FOR IDEAS</span></div><span className="hero-sticker">✳</span><span className="hero-caption">YOUR NEXT CHAPTER<br />STARTS HERE</span>
        </div>
      </section>
      <section className="trust-strip"><div className="public-wrap trust-inner"><span>THOUGHTFUL TOOLS</span><i>✳</i><span>ONE SIMPLE WORKSPACE</span><i>✳</i><span>YOUR IDEAS, YOURS</span></div></section>
      <section className="public-section public-wrap">
        <div className="section-intro"><p className="eyebrow">A SMALL TOOLKIT, A BIG HORIZON</p><h2>Meet your next<br /><span>favorite workspace.</span></h2><p>Less tab-hopping. More making. Find just the right help, right when an idea starts to take shape.</p></div>
        <div className="feature-grid">{highlights.map((item) => <article className="feature-card" key={item.number}><span className="feature-number">{item.number}</span><div className={`feature-mark ${item.color}`}>{item.number === "01" ? "✎" : item.number === "02" ? "◌" : "▧"}</div><h3>{item.title}</h3><p>{item.copy}</p></article>)}</div>
      </section>
      <section className="architecture-section public-wrap">
        <div className="section-intro"><p className="eyebrow">ONE CONNECTED FULL-STACK APP</p><h2>From your first click<br /><span>to a finished idea.</span></h2><p>A responsive Next.js interface connects to a protected Express API, MongoDB data, and server-side AI providers.</p></div>
        <ol className="architecture-flow">
          <li><span>01</span><strong>Responsive frontend</strong><small>Next.js · TypeScript</small></li>
          <li><span>02</span><strong>Accounts & access</strong><small>Registration · JWT · roles</small></li>
          <li><span>03</span><strong>Persistent data</strong><small>MongoDB · student records</small></li>
          <li><span>04</span><strong>Generative AI</strong><small>OpenAI · image tools · chat</small></li>
        </ol>
      </section>
      <section className="closing-panel public-wrap"><div><p className="eyebrow">NO BIG PLAN REQUIRED</p><h2>Start with the<br />thing on your mind.</h2><p>Bring a rough thought, a curious question, or a blank canvas. Aster will meet you there.</p><Link className="button button-light" href="/login">Make a little something <span>↗</span></Link></div><span className="closing-star" aria-hidden="true">✳</span></section>
    </>
  );
}

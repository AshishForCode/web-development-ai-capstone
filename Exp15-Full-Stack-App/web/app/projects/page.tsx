const projects = [
  {
    number: "01",
    title: "Personal Portfolio",
    description: "A responsive portfolio introducing Ashish and showcasing his development work.",
    category: "HTML · CSS",
    href: "http://localhost:4101",
    action: "Open portfolio"
  },
  {
    number: "02",
    title: "Nexora Landing Page",
    description: "A polished marketing page for an AI infrastructure product.",
    category: "HTML · CSS",
    href: "http://localhost:4102",
    action: "Open landing page"
  },
  {
    number: "03",
    title: "DOM Lab",
    description: "An interactive playground for practicing essential JavaScript DOM skills.",
    category: "JAVASCRIPT",
    href: "http://localhost:4103",
    action: "Open DOM Lab"
  },
  {
    number: "04",
    title: "OFFCUT Multi-page Website",
    description: "A multi-page streetwear brand site with home, about, services, and contact pages.",
    category: "HTML · CSS · JS",
    href: "http://localhost:4104",
    action: "Open OFFCUT"
  },
  {
    number: "05",
    title: "Task Manager",
    description: "A CRUD task manager backed by an Express REST API and MongoDB.",
    category: "EXPRESS · MONGODB",
    href: "http://localhost:4105",
    action: "Open task manager"
  },
  {
    number: "06",
    title: "Authentication & Authorization",
    description: "A working authentication demo with registration, login, and role-based access.",
    category: "AUTH · EXPRESS",
    href: "http://localhost:4106",
    action: "Open auth demo"
  },
  {
    number: "07",
    title: "Product REST API",
    description: "Explore a documented product API and its interactive Swagger interface.",
    category: "REST API · SWAGGER",
    href: "http://localhost:4107/api-docs",
    action: "Open API docs"
  },
  {
    number: "08",
    title: "Student Management",
    description: "A student directory and management interface with database-backed records.",
    category: "EXPRESS · MONGODB",
    href: "http://localhost:4108",
    action: "Open student app"
  },
  {
    number: "09",
    title: "AI Text Generation",
    description: "Generate, summarize, rewrite, explain, and brainstorm text in local demo mode.",
    category: "AI · EXPRESS",
    href: "http://localhost:4109",
    action: "Open text studio"
  },
  {
    number: "10",
    title: "Campus Helpdesk Chatbot",
    description: "Ask a campus assistant questions using its built-in local FAQ demo.",
    category: "CHATBOT · EXPRESS",
    href: "http://localhost:4110",
    action: "Open helpdesk"
  },
  {
    number: "11",
    title: "AI Content Generator",
    description: "Create structured content using the built-in generator when no AI key is set.",
    category: "AI · EXPRESS",
    href: "http://localhost:4111",
    action: "Open content studio"
  },
  {
    number: "12",
    title: "AI Image Studio",
    description: "Create a local demo image, explore visual styles, and enhance prompts.",
    category: "IMAGE AI · EXPRESS",
    href: "http://localhost:4112?provider=demo",
    action: "Open image studio"
  },
  {
    number: "13",
    title: "Deployment & Version Control",
    description: "A practical guide to release setup, environment variables, deployment, and rollback.",
    category: "PROJECT GUIDE",
    href: "https://github.com/AshishForCode/web-development-ai-capstone/blob/main/Exp13-Deployment/README.md",
    action: "Read the guide"
  },
  {
    number: "14",
    title: "Testing, Performance & Security",
    description: "Review the test evidence, performance baseline, and security checklist.",
    category: "PROJECT GUIDE",
    href: "https://github.com/AshishForCode/web-development-ai-capstone/blob/main/Exp14-Testing-Security/README.md",
    action: "Read the guide"
  },
  {
    number: "15",
    title: "Aster Studio",
    description: "The full-stack capstone: a creative workspace with auth, AI tools, and student administration.",
    category: "NEXT.JS · EXPRESS",
    href: "/",
    action: "Open Aster Studio"
  }
];

export default function ProjectsPage() {
  return (
    <section className="projects-page public-wrap subpage">
      <header className="projects-heading subpage-hero">
        <p className="eyebrow"><span className="eyebrow-dot" /> WEB DEVELOPMENT AI CAPSTONE</p>
        <h1>15 experiments.<br /><span>One place to explore.</span></h1>
        <p className="hero-lede">
          From the first HTML pages to a full-stack AI workspace, browse every project and open its
          working demo or guide.
        </p>
      </header>

      <div className="projects-launch-note">
        <span aria-hidden="true">↗</span>
        <p>
          <strong>Want to run the local demos?</strong>
          <span>From the repository root, start the frontend and run <code>npm run demos:start</code>.</span>
        </p>
      </div>

      <div className="projects-grid">
        {projects.map((project) => {
          const external = project.href.startsWith("http");
          return (
            <a
              className="project-card"
              href={project.href}
              key={project.number}
              target={external ? "_blank" : undefined}
              rel={external ? "noreferrer" : undefined}
            >
              <span className="project-card-top">
                <span className="project-number">EXP {project.number}</span>
                <span className="project-arrow" aria-hidden="true">↗</span>
              </span>
              <span className="project-category">{project.category}</span>
              <strong className="project-title">{project.title}</strong>
              <span className="project-description">{project.description}</span>
              <span className="project-action">{project.action} <b aria-hidden="true">→</b></span>
            </a>
          );
        })}
      </div>
      <p className="projects-footer-note">
        Experiments 13 and 14 are documentation projects, so their cards open the project guides.
      </p>
    </section>
  );
}

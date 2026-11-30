# 🌐 Ravi Bhosale — Developer Portfolio

<p align="center">
  <strong>A creative, interactive portfolio showcasing my journey, projects, skills, and passion for technology.</strong>
</p>

<p align="center">
  <a href="https://ravi-portfolio-two-sigma.vercel.app/">🌍 Live Portfolio</a> •
  <a href="https://github.com/RAVIxTREME">GitHub</a> •
  <a href="https://www.linkedin.com/in/ravi-bhosale-a6291a393">LinkedIn</a>
</p>

---

## ✨ About the Project

This is my personal developer portfolio, designed and developed to showcase my technical skills, projects, education, and development journey.

Built with **Next.js, React, and TypeScript**, the portfolio combines a modern interface with interactive elements, animations, and a distinctive day-to-night visual experience.

It also features live GitHub activity, an interactive project showcase, and a dedicated résumé page.

## 🚀 Features

- **Interactive Hero Section** — Animated day-to-night transition with a sun, moon, and starry sky.
- **Responsive Design** — Optimized layouts for desktop, tablet, and mobile devices.
- **Dark & Light Mode** — Switch between themes.
- **About Me** — Introduction, technical interests, and technology stack.
- **Interactive Project Showcase** — Draggable and flip-style project cards.
- **Command Palette** — Navigate the portfolio using `Ctrl + K` or `⌘ + K`.
- **Interactive Terminal** — Explore portfolio information using terminal-style commands.
- **Technology Stack** — Visual presentation of development tools and technologies.
- **GitHub Contributions** — Contribution calendar displaying GitHub activity.
- **Live GitHub Projects** — Recently updated repositories and contribution activity.
- **Experience Timeline** — Dedicated section for professional experience.
- **Dynamic Résumé** — Dedicated résumé page with downloadable PDF and automatically generated résumé data.
- **Contact Section** — Direct email, GitHub, LinkedIn, and LeetCode links.

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React, Next.js |
| Language | TypeScript, JavaScript |
| Styling | CSS3 |
| Icons | Simple Icons |
| Backend / Data | Next.js Server Components, GitHub REST API |
| PDF Processing | PDF.js |
| Code Quality | ESLint |
| Deployment | Vercel |
| Version Control | Git, GitHub |

## 📂 Project Structure

```text
PORFOLIO-RAVI/
│
├── app/
│   ├── resume/
│   │   └── page.tsx
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
│
├── components/
│   ├── CommandPalette.tsx
│   ├── GithubGraph.tsx
│   ├── RightNow.tsx
│   ├── ResumeDoc.tsx
│   ├── SkyHero.tsx
│   ├── StackBento.tsx
│   └── ...
│
├── docs/
│   └── superpowers/
│
├── lib/
│   ├── content.ts
│   ├── github.ts
│   ├── resume.ts
│   └── resume.generated.json
│
├── public/
│   ├── logos/
│   └── ...
│
├── scripts/
│   └── parse-resume.mjs
│
├── .gitignore
├── eslint.config.mjs
├── next.config.ts
├── package.json
├── package-lock.json
└── tsconfig.json
```

## ⚙️ Getting Started

Follow these steps to run the project locally.

### 1. Clone the Repository

```bash
git clone https://github.com/RAVIxTREME/PORFOLIO-RAVI.git
```

### 2. Navigate to the Project

```bash
cd PORFOLIO-RAVI
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📄 Résumé Generation

The project includes a custom PDF parsing script that extracts résumé information and generates structured JSON data.

To regenerate the résumé data after replacing your PDF in the `public/` directory, run:

```bash
npm run resume
```

The generated data is saved to:

```text
lib/resume.generated.json
```

Keep the résumé PDF and generated JSON file in the repository.

## 🔑 Environment Variables

The portfolio can retrieve public GitHub information without an authentication token.

For higher GitHub API rate limits, you can optionally configure:

```env
GITHUB_TOKEN=your_github_token
```

Add this to your local `.env.local` file. Never commit your actual token.

## 📦 Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |
| `npm run resume` | Generate résumé JSON from the PDF |

## 🌍 Deployment

The portfolio is deployed using **Vercel**.

You can deploy your own version by importing the repository into Vercel and following its Next.js deployment setup.

## 👨‍💻 About Me

I'm **Ravi Bhosale**, an aspiring AI Engineer and software developer from Maharashtra, India.

I'm interested in Python, full-stack development, and artificial intelligence. Currently, I'm pursuing a Diploma in Artificial Intelligence & Machine Learning while developing my own programming language, **Ravix**.

I enjoy learning new technologies, experimenting with ideas, and building projects that turn concepts into reality.

## 🔗 Connect With Me

- **Portfolio:** https://ravi-portfolio-two-sigma.vercel.app/
- **GitHub:** https://github.com/RAVIxTREME
- **LinkedIn:** https://www.linkedin.com/in/ravi-bhosale-a6291a393
- **LeetCode:** https://leetcode.com/u/YpcNNHCeup/
- **Email:** ravixtreme.dev@proton.me

---

<p align="center">
  <strong>Think. Design. Build. Ship.</strong>
  <br/>
  Made with ❤️ by Ravi Bhosale
</p>

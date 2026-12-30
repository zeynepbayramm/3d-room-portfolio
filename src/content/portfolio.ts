/**
 * Everything the room says about Zeynep lives in this one file.
 *
 * - Text in [square brackets] is still to be filled in. The room shows it with a
 *   yellow marker, so nothing unfinished can be mistaken for real content.
 * - An empty string ("") or an empty list hides that field.
 * - Images: put the file in public/content/ and write its path, e.g. "/content/project-1.webp".
 */

export type Project = {
  name: string;
  /** one sentence: who it is for and what it does */
  summary: string;
  year: string;
  role: string;
  /** up to five */
  tech: string[];
  /** two or three sentences: the problem, your part, the outcome */
  detail: string;
  liveUrl: string;
  codeUrl: string;
  image: string;
};

export type ExperienceItem = {
  role: string;
  company: string;
  place: string;
  period: string;
  points: string[];
  tech: string[];
};

/** A short entry: a paper pinned next to the bio, or a line in the small frame beside the certificates. */
export type BoardNote = { title: string; when: string; text: string };

export type EducationItem = {
  kind: "Education" | "Certificate";
  title: string;
  institution: string;
  period: string;
  /** grade average, e.g. "GPA 3.29 / 4.00" */
  gpa?: string;
  url: string;
};

export type ContactLink = {
  kind: "email" | "linkedin" | "github" | "cv";
  label: string;
  /** e-mail address, https:// address, or a file in public/ such as "/content/cv.pdf" */
  value: string;
};

export type Portfolio = {
  projects: { title: string; items: Project[] };
  /** newest first */
  experience: { title: string; items: ExperienceItem[] };
  /** up to eight tools and two notes fit on the board */
  about: { title: string; paragraphs: string[]; toolsTitle: string; tools: string[]; notes: BoardNote[]; photo: string };
  education: { title: string; items: EducationItem[] };
  /** the small frame beside the certificates; up to three */
  achievements: { title: string; items: BoardNote[] };
  contact: { title: string; text: string; links: ContactLink[] };
};

export const portfolio: Portfolio = {
  projects: {
    title: "Projects",
    items: [
      {
        name: "Pawmate",
        summary: "An AI-powered pet care mobile application.",
        year: "",
        role: "",
        tech: ["Machine Learning", "CNN", "TensorFlow", "Flutter", "Firebase"],
        detail:
          "A mobile application we are building because pets are often adopted without knowing their needs and then abandoned. A CNN model recognizes the dog breed in an uploaded photo, and the app provides personalized care recommendations based on user lifestyle data. The project won a TÜBİTAK 2209-A research grant (2025, first call). Still in development.",
        liveUrl: "",
        codeUrl: "",
        image: "",
      },
      {
        name: "Smart Calculator",
        summary: "A calculator that processes typed input and drawn expressions.",
        year: "",
        role: "",
        tech: ["Python"],
        detail: "It corrects mistakes in the input and uses AI-assisted visual interpretation to read expressions drawn by hand.",
        liveUrl: "",
        codeUrl: "",
        image: "",
      },
      {
        name: "Memory Game",
        summary: "A command-line memory game.",
        year: "",
        role: "",
        tech: ["C"],
        detail: "Developed with randomized card generation, dynamic memory allocation, pointer-based game state, and multiround scoring.",
        liveUrl: "",
        codeUrl: "",
        image: "",
      },
    ],
  },
  experience: {
    title: "Experience",
    items: [
      {
        role: "Android Developer Intern",
        company: "Hepsiburada",
        place: "Istanbul, Turkey",
        period: "Jun 2026 – Sep 2026",
        points: [
          "Contributed to Android development in a large-scale mobile product environment using Kotlin and Jetpack Compose.",
          "Worked with MVVM architecture, ViewModel, and UI state management to understand application structure and behavior.",
          "Applied Android development practices while contributing to real product work in a collaborative team.",
        ],
        tech: ["Kotlin", "Jetpack Compose", "MVVM", "ViewModel"],
      },
      {
        role: "Long-Term AI Intern",
        company: "Kızılay Teknoloji",
        place: "",
        period: "Feb 2026 – Jun 2026",
        points: [
          "Researched LLM applications, retrieval-augmented generation (RAG), enterprise chatbots, Agentic AI, and retrieval strategies for organizational use cases.",
          "Compared retrieval and chunking strategies using MRR, Precision@K, Recall@K, DCG/NDCG, relevance, correctness, and completeness metrics, and reported the findings.",
          "Conducted exploratory data analysis (EDA) and data visualization.",
          "Documented business requirements, prepared use cases, and contributed to technical documentation.",
        ],
        tech: ["LLM", "RAG", "Agentic AI", "EDA"],
      },
      {
        role: "Full-Stack Developer Intern",
        company: "Verbivore",
        place: "Tallinn, Estonia",
        period: "Nov 2025 – Feb 2026",
        points: [
          "Developed responsive full-stack features using JavaScript, HTML, CSS, Next.js, and Supabase, including API integration.",
          "Optimized UI components for performance and accessibility and built reusable frontend structures.",
          "Collaborated with a remote Agile team on feature delivery and code improvements.",
        ],
        tech: ["JavaScript", "HTML", "CSS", "Next.js", "Supabase"],
      },
      {
        role: "Software Developer Intern",
        company: "Teracity Software Technologies",
        place: "Bursa, Turkey",
        period: "Jul 2025 – Sep 2025",
        points: [
          "Developed an AI-assisted desktop file organization tool.",
          "Implemented multithreaded file recognition and renaming; contributed to debugging and code optimization.",
          "Prepared technical documentation for internal use.",
        ],
        tech: ["Python", "Tkinter", "Watchdog", "OCR", "GPT API"],
      },
    ],
  },
  about: {
    title: "Hi, I’m Zeynep",
    paragraphs: [
      "I’m a Computer Engineering graduate from Manisa Celal Bayar University.",
      "I have internship experience across Android, full-stack development, and AI.",
      "I’m seeking software development opportunities in these areas.",
    ],
    toolsTitle: "Tools I use",
    tools: ["Kotlin", "Jetpack Compose", "JavaScript", "Next.js", "Supabase", "Python", "GPT API", "Git"],
    notes: [
      { title: "LÖSEV volunteer", when: "", text: "I support donation coordination and public awareness campaigns." },
    ],
    photo: "",
  },
  education: {
    title: "Education and Certifications",
    items: [
      { kind: "Education", title: "B.Sc. in Computer Engineering", institution: "Manisa Celal Bayar University", period: "Aug 2022 – Jun 2026", gpa: "GPA 3.29 / 4.00", url: "" },
      { kind: "Certificate", title: "Machine Learning Certificate", institution: "Miuul", period: "", url: "" },
      { kind: "Certificate", title: "Artificial Intelligence and Machine Learning Training", institution: "BTK Academy", period: "", url: "" },
      { kind: "Certificate", title: "Backend Application Development with Django", institution: "BTK Academy", period: "", url: "" },
      { kind: "Certificate", title: "English Certificate, Level 7", institution: "Berlitz", period: "", url: "" },
    ],
  },
  achievements: {
    title: "Achievements and Events",
    items: [
      { title: "TÜBİTAK 2209-A Research Grant", when: "2025, first call", text: "Our team won a research grant for our project, Pawmate." },
      { title: "Goldman Sachs Speed Mentoring Event", when: "Jul 2026", text: "I took part in one-on-one and group mentoring sessions on career development and skills." },
    ],
  },
  contact: {
    title: "Get in touch",
    text: "I’m open to software development opportunities in Android, full-stack, or AI-enabled products.",
    links: [
      { kind: "email", label: "Email", value: "zeeyneepbayram@gmail.com" },
      { kind: "linkedin", label: "LinkedIn", value: "https://www.linkedin.com/in/zeynep-bayram-9112292b4/" },
      { kind: "github", label: "GitHub", value: "https://github.com/zeynepbayramm" },
      { kind: "cv", label: "CV", value: "/content/zeynep-bayram-cv.pdf" },
    ],
  },
};

const PLACEHOLDER = /\[[^\]]+\]/;
export const isPlaceholder = (s: string) => PLACEHOLDER.test(s);

/** Address a link opens, or null while it is empty or still a placeholder. */
export function linkTarget(value: string): string | null {
  if (!value || isPlaceholder(value)) return null;
  if (/^(https?:\/\/|\/(?!\/))/.test(value)) return value;
  return value.includes("@") ? `mailto:${value}` : `https://${value}`;
}

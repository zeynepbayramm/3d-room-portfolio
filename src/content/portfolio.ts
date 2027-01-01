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
  /** five or so read best; longer lists wrap */
  tech: string[];
  /** two or three sentences: the problem, your part, the outcome */
  detail: string;
  liveUrl: string;
  codeUrl: string;
  image: string;
  /** upright phone screenshot beside the title, never cropped */
  cover?: string;
  /** drawing that explains the project, right after the text */
  diagram?: { src: string; alt: string; width: number; height: number };
  /** the main result or technical detail, in its own box */
  highlight?: { title: string; text: string };
  features?: string[];
  /** pictures shown in full below the text; width and height in pixels */
  gallery?: { src: string; caption: string; width: number; height: number }[];
  /** small print under the link */
  note?: string;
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
        name: "Hoopsie",
        summary: "An Android app for cross stitch on a phone or tablet.",
        year: "",
        role: "",
        tech: ["Kotlin", "Jetpack Compose", "Material 3", "MVVM", "Coroutines", "Room", "DataStore", "Hilt", "Robolectric"],
        detail: "Pick one of 100 patterns or start with a blank cloth, and stitch it one little x at a time. Any design can then become a printable chart for real fabric and thread.",
        liveUrl: "",
        codeUrl: "https://github.com/zeynepbayramm/hoopsie-app",
        image: "",
        cover: "/content/hoopsie/stitching.webp",
        highlight: {
          title: "Technical highlight",
          text: "One cross is about ten lines, and a pattern can have thousands. So the app draws the stitch once per thread color, stamps that picture wherever it is needed, and only draws the part of the cloth that is on the screen.",
        },
        features: ["Drag with one finger to stitch, zoom with two", "A journey with 100 levels and four ways to play", "Your own designs, with a mirror mode", "Every stitch is saved, finished pieces go to a journal", "Works offline and collects no data"],
        gallery: [
          { src: "/content/hoopsie/journey.webp", caption: "The next two levels are always open", width: 415, height: 900 },
          { src: "/content/hoopsie/patterns.webp", caption: "All patterns on one board", width: 415, height: 900 },
          { src: "/content/hoopsie/chart.webp", caption: "The chart for real fabric: sizes and threads on page one, the grid on page two", width: 1472, height: 1038 },
        ],
        note: "DMC is a trademark of its owner. Hoopsie is not affiliated with DMC.",
      },
      {
        name: "Rick and Morty App",
        summary: "An Android app for exploring Rick and Morty characters.",
        year: "",
        role: "",
        tech: ["Kotlin", "Jetpack Compose", "Material 3", "MVVM", "Coroutines/Flow", "Retrofit", "Coil", "Firebase Authentication", "Cloud Firestore", "Crashlytics", "JUnit"],
        detail: "Each one appears on a card that flips in 3D when tapped, and users can create an account to keep their favorites and profile.",
        liveUrl: "",
        codeUrl: "https://github.com/zeynepbayramm/RickAndMortyApp",
        image: "",
        cover: "/content/rick-and-morty-app/characters.webp",
        highlight: {
          title: "Technical highlight",
          text: "Search does not send a request for every letter. It waits 500 ms after typing stops and cancels the running request when the text changes, so a late response can never overwrite newer results. Unit tests cover this behavior.",
        },
        features: ["Character search and pagination", "Cards that flip in 3D", "Sign-in with e-mail or Google", "Favorites saved to the account", "Profile and avatar selection"],
        gallery: [
          { src: "/content/rick-and-morty-app/home.webp", caption: "Where the app starts", width: 422, height: 890 },
          { src: "/content/rick-and-morty-app/characters.webp", caption: "Search and browse characters", width: 422, height: 890 },
          { src: "/content/rick-and-morty-app/card-details.webp", caption: "Tap a card to see its back", width: 422, height: 890 },
          { src: "/content/rick-and-morty-app/favorites.webp", caption: "Favorites, saved to the account", width: 422, height: 890 },
          { src: "/content/rick-and-morty-app/profile.webp", caption: "The user’s profile", width: 422, height: 890 },
          { src: "/content/rick-and-morty-app/edit-profile.webp", caption: "Choose a name and an avatar", width: 422, height: 890 },
        ],
        note: "This is an unofficial fan project.",
      },
      {
        name: "DocQuorum",
        summary: "A local AI app that extracts data from invoices and application forms and checks every value against the document text.",
        year: "",
        role: "",
        tech: ["Python", "Ollama", "LiteLLM", "ChromaDB", "Streamlit", "Tesseract"],
        detail: "I used it to measure whether three agents are more reliable than one.",
        liveUrl: "",
        codeUrl: "https://github.com/zeynepbayramm/docquorum",
        image: "",
        highlight: {
          title: "Key finding",
          text: "On 30 synthetic documents, one good model (F1 0.989) matched the three-agent system (0.987-0.993) in about a quarter of the time.",
        },
        features: ["Reads PDFs, scans and photos", "Human review screen", "Q&A that cites its sources", "Quiz mode", "SQL reports"],
        diagram: {
          src: "/content/docquorum/how-it-works.webp",
          alt: "Three agents read an invoice number. Agents A and B find KS-2026-4294, agent C says it is not in the document. The number is looked up in the text, where it is printed, so agent C was wrong. A person checks what is still uncertain.",
          width: 1280,
          height: 1328,
        },
        gallery: [
          { src: "/content/docquorum/result.webp", caption: "One model alone compared with the three agents", width: 1280, height: 652 },
        ],
      },
      {
        name: "Pawmate",
        summary: "An AI-powered pet care mobile application.",
        year: "",
        role: "",
        tech: ["Machine Learning", "CNN", "TensorFlow", "Flutter", "Firebase"],
        detail:
          "We are building it because pets are often adopted without knowing their needs and then abandoned. The project won a TÜBİTAK 2209-A research grant (2025, first call). Still in development.",
        liveUrl: "",
        codeUrl: "",
        image: "",
        highlight: {
          title: "How it works",
          text: "The user uploads a photo of a dog and a CNN model recognizes the breed. The app then combines the breed with what the user says about their lifestyle and provides personalized care recommendations.",
        },
        features: ["Dog breed recognition from a photo", "Care recommendations based on user lifestyle data"],
      },
      {
        name: "Memory Game",
        summary: "An electronic game that tests short-term memory, built on a PIC16F877A microcontroller.",
        year: "2025",
        role: "Interdisciplinary team project",
        tech: ["C", "PIC16F877A", "Proteus", "16x2 LCD", "Breadboard prototyping"],
        detail:
          "Five numbers appear on the LCD one after another, each with an LED in its own color. Then one number comes back, and the player presses the button of the color that belonged to it. Our team brought together computer and electrical-electronics engineering students. With a teammate, I wrote the code, tested it in simulation and fixed the bugs.",
        liveUrl: "",
        codeUrl: "",
        image: "",
        highlight: {
          title: "Technical highlight",
          text: "On the real circuit, the numbers and colors changed at a speed that was hard to follow. We adjusted the delays in the code after testing on the hardware, which made the game clear and playable.",
        },
        features: ["Random number and color pairs", "20 points for a correct answer, minus 5 for a wrong one", "Buzzer for wrong answers", "Final score on the LCD"],
        gallery: [
          { src: "/content/memory-game/playing.webp", caption: "The LCD shows the color the player chose (“seçilen” is Turkish for “chosen”)", width: 1156, height: 867 },
          { src: "/content/memory-game/breadboard.webp", caption: "The circuit on the breadboard", width: 1200, height: 783 },
          { src: "/content/memory-game/circuit.webp", caption: "The circuit in the Proteus simulation", width: 1170, height: 822 },
        ],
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

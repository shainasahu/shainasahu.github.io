// ─────────────────────────────────────────────────────────────
// Everything you'd want to edit lives in this file.
// Anything in [square brackets] is a placeholder to replace.
// (All text shows in lowercase on the site, whatever case you type.)
//
// Songs: open the song in Spotify → Share → Copy Song Link.
// The link looks like https://open.spotify.com/track/XXXXXXXX
// Paste the XXXXXXXX part after "spotify:track:" below.
// ─────────────────────────────────────────────────────────────

window.PORTFOLIO = {
  name: "Shaina Sahu",
  // the short bio pinned on the cork board (and under your name on phones)
  byline: "Engineer and founder, building tools for how kids learn.",
  byline2: "CS @ Columbia",

  contact: [
    { label: "Email", href: "mailto:ss7017@columbia.edu" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/shaina-sahu-32b330284/" },
    { label: "GitHub", href: "https://github.com/shainasahu" },
    { label: "Substack", href: "https://shainasahu.substack.com" },
  ],

  albums: [
    {
      id: "edtech",
      title: "Edtech",
      blurb:
        "I'm into how little kids learn, and into building the tools that help them. Two early-childhood projects, both in India.",
      // cover colours: background, text, pattern accent, record label
      colors: { bg: "#d98ca0", fg: "#fff4ef", accent: "#ffe0ea", label: "#f9d3de" },
      pattern: "dots",
      song: { uri: "spotify:track:1VI29k31nGdasgJ8BBpPu8", label: "oh! carol · neil sedaka" },
      tracks: [
        {
          title: "Liana",
          meta: "Founder · Jul 2026 – now",
          notes:
            "An early-childhood English language learning product. 134 self-contained lessons, used daily by teachers with ~60 children. 3 school pilots so far, after customer discovery with 10+ schools. Now building an AI speech-analysis pipeline (Deepgram, Azure Pronunciation Assessment, spaCy) that tracks each child's progress from classroom audio, plus a test-verified content compiler (Node, 154 tests) that turns bilingual Hindi-English stories into playable lessons in one command.",
          links: [],
        },
        {
          title: "Little Ivy",
          meta: "Founding team · Dec 2025 – now",
          notes:
            "A preschool in Jaipur that I helped launch in 7 months: hiring, admissions, curriculum, operations. Built its parent and teacher portal (Next.js, TypeScript, Supabase, Railway) to replace a paid Wix site: 75% of invited parents activated and 74% of progress updates were read. Cut media storage 83% and bandwidth ~90% to keep the school on free tiers, and automated admin work that saves staff ~4 hours a week.",
          links: [],
        },
      ],
    },
    {
      id: "student",
      title: "Student",
      blurb: "Computer science at Columbia, in New York.",
      colors: { bg: "#6b4677", fg: "#fbeaff", accent: "#d9b8ea", label: "#d9b8ea" },
      pattern: "plaid",
      song: { uri: "spotify:track:4HgReMuQv5J6XgrVVBMMIp", label: "falling in love · no na" },
      tracks: [
        {
          title: "Columbia University",
          meta: "B.S. Computer Science · May 2027",
          notes:
            "GPA 3.7, Dean's List every semester. Favourite classes so far: data structures & algorithms, systems programming, computer architecture, complexity theory, machine learning, NLP, databases and quantum computing.",
          links: [],
        },
        {
          title: "Cursor Campus Lead",
          meta: "2025 – 26",
          notes: "",
          links: [],
        },
        {
          title: "ADI mentorship lead",
          meta: "2025 – now",
          notes: "",
          links: [],
        },
      ],
    },
    {
      id: "writer",
      title: "Writer",
      blurb: "A YA fantasy novel, written when I was sixteen, and a newsletter now.",
      colors: { bg: "#f7eadf", fg: "#5b3a5e", accent: "#5b3a5e", label: "#b57fb8" },
      pattern: "lines",
      song: { uri: "spotify:track:2MIpkAQVJqQIDf9k4YWoHR", label: "past life · ariana grande" },
      tracks: [
        {
          title: "Pearls of Wisdom",
          meta: "Novel · 2022",
          notes:
            "A young adult fantasy, published by Notion Press. Adelaide Mysfiere finds a mysterious pearl in the ruins of a castle in her hometown, and it leads her to a magical city where she becomes trapped.",
          links: [
            { label: "Notion Press", href: "https://notionpress.com/in/read/pearls-of-wisdom-1370163/" },
            { label: "Amazon", href: "https://www.amazon.in/dp/B0B728F7Y2" },
          ],
        },
        {
          title: "subpar substack",
          meta: "Newsletter",
          notes: "Where I write about AI, tech, art and whatever else I'm thinking about.",
          links: [{ label: "Read on Substack", href: "https://shainasahu.substack.com" }],
        },
      ],
    },
    {
      id: "engineer",
      title: "Software Engineer",
      blurb: "Full-stack, AI/ML and voice: I like building things people actually use.",
      colors: { bg: "#3a2440", fg: "#fbe6ee", accent: "#f2a7c3", label: "#f2a7c3" },
      pattern: "grid",
      song: { uri: "spotify:track:69kOkLUCkxIZYexIgSG8rq", label: "get lucky · daft punk" },
      tracks: [
        {
          title: "Columbia CS · AI Course Assistant",
          meta: "Sep 2024 – May 2025",
          notes:
            "Software developer under Professor Vishal Misra. Led backend development of an AI course assistant, working with faculty across 4 departments through a beta with 70+ users. Designed the APIs and AWS infrastructure behind automated study guides and instructor analytics dashboards.",
          links: [],
        },
        {
          title: "Network Tree",
          meta: "SWE intern · Jan – May 2025",
          notes:
            "A CRM startup in New York. Turned wireframes into 5+ production frontend modules and built 2 core user workflows (Next.js, MongoDB, Tailwind).",
          links: [],
        },
        {
          title: "HyreFox",
          meta: "SWE intern · Jun – Aug 2024",
          notes:
            "A recruitment marketplace in Jaipur. Built an AI interview-simulation prototype to test a new product idea (React, Node.js, Python, speech and language APIs), cutting iteration time ~30%.",
          links: [],
        },
        {
          title: "Toolbox",
          meta: "",
          notes:
            "Python, TypeScript, JavaScript, Java, C, SQL · React, Next.js, Node.js, FastAPI · PyTorch, Hugging Face, OpenCV, YOLO · RAG, embeddings, LoRA, LLM evaluation · Postgres, Supabase, MongoDB, AWS, GCP, Docker.",
          links: [],
        },
      ],
    },
  ],
};

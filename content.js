// ─────────────────────────────────────────────────────────────
// Everything you'd want to edit lives in this file.
// (All text shows in lowercase on the site, whatever case you type.)
//
// Each project (a "track") can have:
//   title, meta     the row on the paper (meta = role and dates)
//   summary         one line that shows even when the project is closed
//   notes           the story that opens on click; a blank line starts a new paragraph
//   media           [{ image, alt, caption }] or [{ video, poster, caption }] or [{ youtube: "id" }]
//   links           [{ label, href }]
//
// Songs: open the song in Spotify → Share → Copy Song Link.
// The link looks like https://open.spotify.com/track/XXXXXXXX
// Paste the XXXXXXXX part after "spotify:track:" below.
// ─────────────────────────────────────────────────────────────

window.PORTFOLIO = {
  name: "Shaina Sahu",
  // what the cork board says (on phones, it shows as text instead)
  greeting: "hi, i'm shaina!",
  byline: "building technology for education",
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
      blurb: "I build learning tools for young kids.",
      // cover colours: background, text, pattern accent, record label
      colors: { bg: "#d98ca0", fg: "#fff4ef", accent: "#ffe0ea", label: "#f9d3de" },
      pattern: "dots",
      song: { uri: "spotify:track:5ee20xB17u8TX7IUWDNed6", label: "top of the world · carpenters" },
      tracks: [
        {
          title: "Liana",
          meta: "Founder · Jul 2026 – now",
          summary: "An app that teaches preschoolers to speak English through stories. I'm the solo founder.",
          notes: `Kids learn language fastest between 3 and 6, but most screen time at that age is entertainment, not learning. In India, many families speak Hindi at home and want their kids to grow up speaking English too.

Liana started as a teacher-led web app for preschool classrooms. I built the content library: illustrated, animated lessons a teacher could play in class. I tested it in classrooms and talked to 10+ schools, parents and teachers.

Now I'm building Liana at home: short story episodes with two characters, Luma and Mimo, that teach kids to hear and then speak English, with Hindi support. Parents can let the story play on its own, or read it aloud themselves. It's being tested at Little Ivy.`,
          links: [{ label: "Liana for classrooms", href: "https://liana-classroom.pages.dev/" }],
        },
        {
          title: "Little Ivy",
          meta: "Founding team · Dec 2025 – now",
          summary: "A new preschool in Jaipur, India. I'm on the founding team and built its parent and teacher portal.",
          notes: `I helped launch the school over 7 months, working on hiring, admissions, curriculum and operations. It opened with its first class of 15 students.

I built the parent and teacher portal from scratch. It's used daily by 50+ parents and staff, and automates fee collection, student registration and teachers' daily class logs.

I now lead its growth, including its social media.`,
          links: [{ label: "Little Ivy", href: "https://www.littleivy.co.in/" }],
        },
      ],
    },
    {
      id: "student",
      title: "Student",
      blurb: "CS at Columbia, with one foot in the startup world.",
      colors: { bg: "#6b4677", fg: "#fbeaff", accent: "#d9b8ea", label: "#d9b8ea" },
      pattern: "plaid",
      song: { uri: "spotify:track:3L8sCmehYV3QaVJvEpP5ky", label: "autumn in new york · ella & louis" },
      tracks: [
        {
          title: "Columbia University",
          meta: "SEAS · May 2027",
          summary: "BS in Computer Science with a minor in Entrepreneurship and Innovation.",
          notes: `Dean's List every semester. My coursework leans toward AI and systems: Machine Learning, Natural Language Processing, Databases, Systems Programming, and Data Structures and Algorithms.

The Entrepreneurship and Innovation minor is where I learn the business side of what I build.`,
          links: [],
        },
        {
          title: "CleanHands",
          meta: "Human-centered design · Fall 2026",
          summary: "A concept for free sanitizer by every NYC subway car door, paid for by sponsors. Team project with Edie, Maxime and Yiling.",
          media: [{ video: "media/cleanhands.mp4", poster: "media/cleanhands-poster.jpg", caption: "our pitch video" }],
          notes: `Riders try to avoid subway poles, but hold on when the train shakes. All 5 riders we interviewed said so. Most carry sanitizer but forget it, and the existing 2020 station dispensers were hard to find and often empty.

We designed CleanHands: a sealed steel unit by the doors of every car. A rider who paid a fare taps their card or phone for a touchless dose of foam, up to 3 per trip. A sanitizer brand supplies the gel, and ads from sponsors like health insurers pay for crews and repairs. London did something similar with Dettol.

I interviewed riders, and I worked with the team on the design, prototype and pitch.

Four daily riders rated it. They found it easy to understand (5.0 out of 5) and relevant (4.75), but less believable (3.5) and not very different (1.75). Their doubts led to three changes: a visible fill level with refill alerts, a bolted and sealed casing with a locked lid, and tap-to-dispense with a cap on doses.`,
          links: [{ label: "pitch deck (pdf)", href: "media/cleanhands-deck.pdf" }],
        },
        {
          title: "ADI",
          meta: "Mentorship lead · 2025 – now",
          summary: "Committee member and Mentorship Lead at ADI, Columbia's student tech and entrepreneurship club.",
          notes: `I help run CodeCollab, ADI's program for students building startups and side projects.

I set up a partnership with the Columbia Entrepreneurs Organization so CodeCollab's 12 teams could get feedback from MBA mentors, and I connect each team with its mentor.`,
          links: [],
        },
        {
          title: "Columbia in Tech",
          meta: "Growth & community · 2026 – now",
          summary: "Growth and community for Columbia in Tech, a community of Columbia alumni working in tech.",
          notes: `I write Spotlights, short profiles of alumni based on interviews with them.

I proposed and now write a series of researched posts for LinkedIn and Instagram, so the community has regular content.`,
          links: [],
        },
        {
          title: "Cursor",
          meta: "Campus lead · 2025 – 26",
          summary: "Cursor's campus lead at Columbia.",
          notes: "",
          links: [],
        },
      ],
    },
    {
      id: "writer",
      title: "Writer",
      blurb: "I write about AI, tech and education, and I've written fiction since I was a kid.",
      colors: { bg: "#f7eadf", fg: "#5b3a5e", accent: "#5b3a5e", label: "#b57fb8" },
      pattern: "lines",
      song: { uri: "spotify:track:7yAslROTLRHGwuiLBpdErT", label: "it's my house · diana ross" },
      tracks: [
        {
          title: "Substack",
          meta: "Newsletter",
          summary: "Long-form essays on AI, tech and education, plus stories from founders and builders.",
          notes:
            "I write about three things: AI and tech (startups, software engineering, company deep dives), what I'm learning while building in education, and interviews with founders and builders.",
          links: [{ label: "read on substack", href: "https://shainasahu.substack.com" }],
        },
        {
          title: "Pearls of Wisdom",
          meta: "Novel · 2022",
          summary: "A 60,000-word YA fantasy novel I wrote and self-published at 16.",
          notes: `Adelaide Mysfiere finds a mysterious pearl in the ruins of a castle in her hometown, and it leads her to a magical city where she becomes trapped.

It helped me win my school's Writer of the Year award (the Bhupinder Hooja Trophy) in 2022.`,
          links: [
            { label: "Notion Press", href: "https://notionpress.com/in/read/pearls-of-wisdom-1370163/" },
            { label: "Amazon", href: "https://www.amazon.in/dp/B0B728F7Y2" },
          ],
        },
      ],
    },
    {
      id: "engineer",
      title: "Software Engineer",
      blurb: "I've built AI tools, web apps and backends for startups and for Columbia.",
      colors: { bg: "#3a2440", fg: "#fbe6ee", accent: "#f2a7c3", label: "#f2a7c3" },
      pattern: "grid",
      song: { uri: "spotify:track:1XwAKjAZ1xDZOcuyZoqce4", label: "moon river · audrey hepburn" },
      tracks: [
        {
          title: "Network Tree",
          meta: "SWE intern · Jan – May 2025",
          summary: "Software engineer intern at a CRM startup in New York.",
          notes: `I built 5+ frontend modules that went to production, turning wireframes into a working web app with a small engineering team.

I built 2 core user workflows with Next.js, MongoDB and Tailwind CSS.`,
          links: [],
        },
        {
          title: "HyreFox Consultants",
          meta: "SWE intern · Jun – Aug 2024",
          summary: "Software engineer intern at a recruitment startup in Jaipur.",
          notes: `I built a prototype AI interview simulator to test a new product idea, with a React frontend, a Node.js and Python backend, and speech and language APIs.

I cut development iteration time by about 30%.`,
          links: [],
        },
        {
          title: "Columbia Computer Science Department",
          meta: "Software developer · Sep 2024 – May 2025",
          summary: "Software developer on the AI Course Assistant, under Professor Vishal Misra.",
          notes: `I led backend development of the AI Course Assistant, working with faculty across 4 departments. It went to a beta with 70+ users.

I designed its APIs and built the AWS infrastructure that connects it to university systems, so it could generate study guides for students and analytics dashboards for instructors.`,
          links: [],
        },
      ],
    },
  ],
};

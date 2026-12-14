// ─────────────────────────────────────────────────────────────
// Everything you'd want to edit lives in this file.
// (All text shows in lowercase on the site, whatever case you type.)
//
// Each item (a "track") shows only what it has:
//   title           the name
//   role, dates     shown under / beside the name, the same way everywhere
//   text            a line or a short paragraph; a blank line starts a new paragraph
//   links           [{ label, href }]
//   group           a small heading over this item and the ones after it (e.g. "Education")
//   media           optional: [{ image, alt, caption, small, width }] or [{ video, poster, caption }] or [{ youtube: "id" }]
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
      // cover colours: background, text, pattern accent, record label
      colors: { bg: "#d98ca0", fg: "#fff4ef", accent: "#ffe0ea", label: "#f9d3de" },
      pattern: "dots",
      song: { uri: "spotify:track:5ee20xB17u8TX7IUWDNed6", label: "top of the world · carpenters" },
      tracks: [
        {
          title: "Liana",
          role: "Founder",
          media: [{ image: "media/liana.jpg", alt: "a liana lesson: a girl and a cow on a farm, with the caption bye cow!", small: true, width: 150 }],
          text: `Liana teaches young children to speak a new language through stories.

The long-term goal is to help children everywhere learn to speak the languages they need. We're starting with English for Hindi-speaking families in India.`,
          links: [{ label: "liana-classroom.pages.dev", href: "https://liana-classroom.pages.dev/" }],
        },
        {
          title: "Little Ivy",
          role: "Founding Team",
          text: "A preschool in Jaipur, India, where I use technology to automate how the school runs.",
          links: [{ label: "littleivy.co.in", href: "https://www.littleivy.co.in/" }],
        },
      ],
    },
    {
      id: "student",
      title: "Student",
      colors: { bg: "#6b4677", fg: "#fbeaff", accent: "#d9b8ea", label: "#d9b8ea" },
      pattern: "plaid",
      song: { uri: "spotify:track:3L8sCmehYV3QaVJvEpP5ky", label: "autumn in new york · ella & louis" },
      tracks: [
        {
          group: "Education",
          title: "Columbia University",
          role: "BS in Computer Science, Minor in Entrepreneurship and Innovation",
          dates: "Expected May 2027",
          text: "Relevant coursework: Data Structures and Algorithms, Systems Programming, Fundamentals of Computer Systems, Computational Complexity Theory, Machine Learning, Natural Language Processing, Databases, Quantum Computing.",
        },
        {
          group: "Extracurriculars",
          title: "ADI",
          role: "Committee Member and Initiative Lead",
          text: "I previously led the mentorship program and CodeCollab, ADI's program for student builders.",
          links: [{ label: "adicu.com", href: "https://www.adicu.com/" }],
        },
        {
          title: "Cursor",
          role: "Campus Lead at Columbia",
          links: [{ label: "cursor.com", href: "https://cursor.com/" }],
        },
        {
          title: "Columbia in Tech",
          role: "Growth and Community",
        },
        {
          group: "Projects",
          title: "CleanHands",
          text: "A concept for free sanitizer by every NYC subway car door, paid for by sponsors. Made for human-centered design and innovation (ieme 4200).",
          media: [{ image: "media/cleanhands-unit.jpg", alt: "the cleanhands dispenser: a steel unit with ad screens, a tap reader and a fill level", small: true }],
          links: [
            { label: "video", href: "media/cleanhands.mp4" },
            { label: "pitch deck", href: "media/cleanhands-deck.pdf" },
          ],
        },
        {
          title: "PennyWiser",
          role: "DivHacks 2025",
          text: "A tool that helps college students build a simulated credit score from their real spending and savings goals, with AI guidance along the way.",
          links: [{ label: "github", href: "https://github.com/shainasahu/pennywiser" }],
        },
        {
          title: "Crazy Eights",
          text: "An online multiplayer card game, made for multiplayer games in ocaml (coms 4995).",
          links: [{ label: "play it", href: "https://shainasahu.github.io/oxcaml/" }],
        },
      ],
    },
    {
      id: "writer",
      title: "Writer",
      colors: { bg: "#f7eadf", fg: "#5b3a5e", accent: "#5b3a5e", label: "#b57fb8" },
      pattern: "lines",
      song: { uri: "spotify:track:1XwAKjAZ1xDZOcuyZoqce4", label: "moon river · audrey hepburn" },
      tracks: [
        {
          title: "Substack",
          text: "Long-form essays on AI, tech and education, plus stories from founders and builders. (In the works!)",
          links: [{ label: "shainasahu.substack.com", href: "https://shainasahu.substack.com" }],
        },
        {
          title: "Pearls of Wisdom",
          text: "A 60,000-word YA fantasy novel I wrote and self-published at 16.",
          media: [{ image: "media/pearls-of-wisdom.jpg", alt: "the cover of pearls of wisdom", small: true }],
          links: [{ label: "amazon", href: "https://www.amazon.in/dp/B0B728F7Y2" }],
        },
      ],
    },
    {
      id: "engineer",
      title: "Software Engineer",
      colors: { bg: "#3a2440", fg: "#fbe6ee", accent: "#f2a7c3", label: "#f2a7c3" },
      pattern: "grid",
      song: { uri: "spotify:track:7yAslROTLRHGwuiLBpdErT", label: "it's my house · diana ross" },
      tracks: [
        {
          title: "Columbia Computer Science Department",
          role: "Software Developer",
          text: "Led backend development of an AI course assistant, beta tested across courses with 70+ users.",
        },
        {
          title: "Network Tree",
          role: "Software Engineer Intern",
          text: "Built frontend features for a CRM startup's web app.",
        },
        {
          title: "HyreFox Consultants",
          role: "Software Engineer Intern",
          text: "Built a prototype AI interview simulator for a recruitment startup.",
        },
      ],
    },
  ],
};

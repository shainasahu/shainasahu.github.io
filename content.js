// ─────────────────────────────────────────────────────────────
// Everything you'd want to edit lives in this file.
// Anything in [square brackets] is a placeholder to replace.
//
// Songs: open the song in Spotify → Share → Copy Song Link.
// The link looks like https://open.spotify.com/track/XXXXXXXX
// Paste the XXXXXXXX part after "spotify:track:" below.
// The current songs are placeholders just to test the player.
// ─────────────────────────────────────────────────────────────

window.PORTFOLIO = {
  name: "Shaina Sahu",
  intro:
    "Four records, four sides of me. Pull one from the crate and drop it on the turntable to read the liner notes. Press play if you want the soundtrack.",

  contact: [
    { label: "Email", href: "mailto:[you@example.com]" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/[your-handle]" },
    { label: "GitHub", href: "https://github.com/[your-username]" },
    { label: "Substack", href: "https://[your-substack].substack.com" },
  ],

  albums: [
    {
      id: "educator",
      title: "Educator",
      years: "[years]",
      blurb: "[One or two lines on why you care about early education.]",
      // cover colours: background, text, pattern accent, record label
      colors: { bg: "#d98ca0", fg: "#fff4ef", accent: "#ffe0ea", label: "#f9d3de" },
      pattern: "dots",
      song: { uri: "spotify:track:6dGnYIeXmHdcikdzNNDMm2", label: "[Your Educator song]" },
      tracks: [
        {
          title: "Liana",
          meta: "Founder",
          notes:
            "A voice-AI spoken-English curriculum for preschoolers. [What you built, who uses it, and one number you're proud of.]",
          links: [{ label: "[Demo link]", href: "#" }],
        },
        {
          title: "Little Ivy",
          meta: "[Your role]",
          notes: "[What Little Ivy is and what you do there.]",
          links: [],
        },
        {
          title: "[Workshop, talk or another project]",
          meta: "[When]",
          notes: "[A sentence or two.]",
          links: [],
        },
      ],
    },
    {
      id: "student",
      title: "Student",
      years: "[years]",
      blurb: "[Where you study and what you're into.]",
      colors: { bg: "#6b4677", fg: "#fbeaff", accent: "#d9b8ea", label: "#d9b8ea" },
      pattern: "plaid",
      song: { uri: "spotify:track:0VjIjW4GlUZAMYd2vXMi3b", label: "[Your Student song]" },
      tracks: [
        {
          title: "[University] · [Degree]",
          meta: "[Grad year]",
          notes: "[Major, minor, anything worth knowing.]",
          links: [],
        },
        {
          title: "[Favourite course or class project]",
          meta: "[Term]",
          notes: "[What you made or learned.]",
          links: [],
        },
        {
          title: "[Club, award or research]",
          meta: "[When]",
          notes: "[A sentence or two.]",
          links: [],
        },
      ],
    },
    {
      id: "writer",
      title: "Writer",
      years: "[years]",
      blurb: "[What you write about.]",
      colors: { bg: "#f7eadf", fg: "#5b3a5e", accent: "#5b3a5e", label: "#b57fb8" },
      pattern: "lines",
      song: { uri: "spotify:track:003vvx7Niy0yvhvHt4a68B", label: "[Your Writer song]" },
      tracks: [
        {
          title: "[Substack name]",
          meta: "Newsletter",
          notes: "[What it's about, how often you post.]",
          links: [{ label: "Read on Substack", href: "https://[your-substack].substack.com" }],
        },
        {
          title: "[Favourite post title]",
          meta: "[Date]",
          notes: "[One line on it.]",
          links: [{ label: "Read it", href: "#" }],
        },
        {
          title: "[Novel title]",
          meta: "Bonus track · in progress",
          notes: "[A one-line pitch for the novel.]",
          links: [],
        },
      ],
    },
    {
      id: "engineer",
      title: "Software Engineer",
      menu: "engineer", // shorter label for the menu
      years: "[years]",
      blurb: "[The kind of engineering you like doing.]",
      colors: { bg: "#3a2440", fg: "#fbe6ee", accent: "#f2a7c3", label: "#f2a7c3" },
      pattern: "grid",
      song: { uri: "spotify:track:4cOdK2wGLETKBW3PvgPWqT", label: "[Your Engineer song]" },
      tracks: [
        {
          title: "[Company] · [Role]",
          meta: "[Season year]",
          notes: "[What you built, the stack, the impact.]",
          links: [],
        },
        {
          title: "[Company] · [Role]",
          meta: "[Season year]",
          notes: "[What you built, the stack, the impact.]",
          links: [],
        },
        {
          title: "[Side project]",
          meta: "[Year]",
          notes: "[What it does.]",
          links: [{ label: "GitHub", href: "#" }],
        },
      ],
    },
  ],
};

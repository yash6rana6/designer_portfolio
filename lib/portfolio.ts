export const OWNER = {
  name: "QPIE SHOWCASE",
  firstName: "Amar",
  lastName: "Giri",
  role: "Graphic Designer",
  tagline: "Posters, identities & editorial — hung like art.",
  email: "hello@miravale.design",
  socials: [
    { label: "Instagram", href: "https://instagram.com" },
    { label: "Behance", href: "https://behance.net" },
    { label: "Dribbble", href: "https://dribbble.com" },
  ],
};

export type ArtStyle = "poster" | "brand" | "album" | "packaging" | "editorial" | "identity";

export type Project = {
  id: string;
  title: string;
  category: string;
  year: string;
  blurb: string;
  style: ArtStyle;
  /** [background, accent 1, accent 2, accent 3] */
  palette: [string, string, string, string];
  /** artwork size in world units (frame is added around it) */
  w: number;
  h: number;
};

export const PROJECTS: Project[] = [
  {
    id: "solstice",
    title: "Solstice Festival",
    category: "Poster Series",
    year: "2026",
    blurb:
      "A sun-bleached poster system for a three-day summer music festival — one bold sun, endlessly re-cut for every stage.",
    style: "poster",
    palette: ["#f2e8d5", "#e4572e", "#17313e", "#f3a712"],
    w: 2.1,
    h: 2.9,
  },
  {
    id: "kiln",
    title: "Kiln & Co.",
    category: "Brand Identity",
    year: "2025",
    blurb:
      "A modular geometric identity for a ceramics studio. Twelve shapes, four colours, one playful grid.",
    style: "brand",
    palette: ["#1d3557", "#e63946", "#f1faee", "#a8dadc"],
    w: 3.0,
    h: 2.1,
  },
  {
    id: "night-bloom",
    title: "Night Bloom",
    category: "Album Artwork",
    year: "2025",
    blurb:
      "Concentric rings that pulse like a vinyl groove — cover art for a late-night synth record.",
    style: "album",
    palette: ["#12081f", "#ff5d8f", "#ffb703", "#7b2cbf"],
    w: 2.5,
    h: 2.5,
  },
  {
    id: "oat-ember",
    title: "Oat & Ember",
    category: "Packaging",
    year: "2024",
    blurb:
      "Warm diagonal stripes and a hand-set label for a small-batch granola range.",
    style: "packaging",
    palette: ["#f7f0e1", "#2a9d8f", "#e76f51", "#264653"],
    w: 2.1,
    h: 2.9,
  },
  {
    id: "fold",
    title: "Fold Quarterly",
    category: "Editorial Design",
    year: "2024",
    blurb:
      "A magazine system built on oversized numerals, tight columns and one loud colour block per spread.",
    style: "editorial",
    palette: ["#ece7df", "#111111", "#ff4d2e", "#8a8a8a"],
    w: 2.2,
    h: 2.9,
  },
  {
    id: "meridian",
    title: "Meridian Studio",
    category: "Visual Identity",
    year: "2023",
    blurb:
      "Overlapping organic forms and a soft serif wordmark for an architecture practice.",
    style: "identity",
    palette: ["#0b3d2e", "#d9ff66", "#ff8fab", "#f4f1de"],
    w: 3.0,
    h: 2.1,
  },
];

export const uid = () =>
  Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const DEFAULT_THEME = {
  primaryColor: "#4f46e5",
  backgroundColor: "#ffffff",
  textColor: "#0f172a",
  fontFamily: "SANS",
};

export const SECTION_TYPES = {
  ABOUT: {
    label: "About",
    defaultTitle: "About the event",
    defaultContent: () => ({ text: "", imageUrl: "" }),
  },
  SCHEDULE: {
    label: "Schedule",
    defaultTitle: "Schedule",
    defaultContent: () => ({ items: [] }),
  },
  SPEAKERS: {
    label: "Speakers",
    defaultTitle: "Speakers",
    defaultContent: () => ({ items: [] }),
  },
  SPONSORS: {
    label: "Sponsors",
    defaultTitle: "Sponsors",
    defaultContent: () => ({ items: [] }),
  },
  VENUE: {
    label: "Venue",
    defaultTitle: "Venue",
    defaultContent: () => ({ name: "", address: "", mapUrl: "", notes: "" }),
  },
  FAQS: {
    label: "FAQs",
    defaultTitle: "Frequently asked questions",
    defaultContent: () => ({ items: [] }),
  },
  CONTACT: {
    label: "Contact",
    defaultTitle: "Contact us",
    defaultContent: () => ({ email: "", phone: "", website: "", notes: "" }),
  },
};

export const SECTION_ORDER = Object.keys(SECTION_TYPES);

export const createSection = (type) => ({
  id: uid(),
  type,
  enabled: true,
  title: SECTION_TYPES[type].defaultTitle,
  content: SECTION_TYPES[type].defaultContent(),
});

/** Makes sure a config coming from the server never contains null text values. */
export const normalizeConfig = (config) => ({
  theme: { ...DEFAULT_THEME, ...(config?.theme || {}) },
  tagline: config?.tagline ?? "",
  ctaLabel: config?.ctaLabel ?? "",
  sections: (config?.sections || []).map((section) => ({
    ...section,
    title: section.title ?? "",
    content: section.content || {},
  })),
});
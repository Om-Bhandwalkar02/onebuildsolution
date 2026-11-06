/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/templates/**/*.html",
    "./public/static/js/**/*.js",
  ],
  theme: {
    extend: {
      colors: {
        // Brand palette — exact hex, the OneBuildSolution identity.
        concrete: "#EDEBE6", // light background
        charcoal: "#22201C", // primary text / dark sections
        steel: "#35566E",    // construction accent — blueprint blue
        oak: "#A8703F",      // interior design accent — warm wood
        slate: "#6B675F",    // muted / secondary text
      },
      fontFamily: {
        display: ["Archivo", "system-ui", "sans-serif"],
        body: ["'Work Sans'", "system-ui", "sans-serif"],
        mono: ["'IBM Plex Mono'", "ui-monospace", "monospace"],
      },
      letterSpacing: {
        eyebrow: "0.22em",
      },
      maxWidth: {
        content: "1200px",
      },
      transitionTimingFunction: {
        build: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      keyframes: {
        "bracket-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
      },
    },
  },
  plugins: [],
};

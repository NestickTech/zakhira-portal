
export const THEME = {
  // BRAND COLORS
  colors: {
    warmIvory: "#F7F3EA",
    deepForest: "#123C32",
    mutedOlive: "#66745A",
    charcoal: "#252A28",
    warmBrass: "#C49A5A",
    white: "#FFFFFF",
    border: "#E6E1D6",
    success: "#43866B",
    warning: "#D39B45",
    danger: "#C75C52",
  },

  // GRADIENTS
  gradients: {
    primary: "linear-gradient(135deg, #15443A, #123C32)",
    page: "linear-gradient(90deg, #F8F4EB 0%, #F7F3EA 55%, #EEEAE0 88%, #E6E3D8 100%)",
    card: "linear-gradient(145deg, #FFFEFA 0%, #F5F1E8 52%, #EAE5D9 100%)",
    brass: "linear-gradient(135deg, #D7B477, #C49A5A)",
  },

  // 3D SHADOWS
  shadows: {
    card: `
      0 0 0 1px rgba(255,255,255,0.78),
      0 18px 30px -12px rgba(18,60,50,0.48),
      0 7px 13px -3px rgba(37,42,40,0.28),
      inset 0 2px 0 rgba(255,255,255,0.98),
      inset 0 -3px 0 rgba(102,116,90,0.14)
    `,

    cardHover: `
      0 0 0 1px rgba(255,255,255,0.82),
      0 20px 32px -12px rgba(18,60,50,0.50),
      0 8px 14px -3px rgba(37,42,40,0.29),
      inset 0 2px 0 rgba(255,255,255,0.98),
      inset 0 -3px 0 rgba(102,116,90,0.14)
    `,

    elevated: "0 12px 30px rgba(18,60,50,0.14)",
    button: `
      0 3px 0 rgba(7,43,36,0.5),
      0 7px 14px rgba(18,60,50,0.2),
      inset 0 1px 0 rgba(255,255,255,0.2),
      inset 0 -2px 0 rgba(0,0,0,0.12)
    `,
    modal: `
      0 0 0 1px rgba(255,255,255,0.78),
      0 18px 30px -12px rgba(18,60,50,0.48),
      0 7px 13px -3px rgba(37,42,40,0.28),
      inset 0 2px 0 rgba(255,255,255,0.98),
      inset 0 -3px 0 rgba(102,116,90,0.14)
    `,
  },

  // BORDER RADIUS
  radius: {
    small: "8px",
    medium: "12px",
    card: "16px",
    large: "20px",
    full: "999px",
  },

  // TYPOGRAPHY
  typography: {
    fontFamily: "Inter, sans-serif",
    headingWeight: 700,
    subheadingWeight: 600,
    bodyWeight: 400,
  },

  // 3D EFFECTS & ANIMATIONS
  effects: {
    transition: "all 250ms ease",
    cardHover: "translateY(-3px)",
    buttonHover: "translateY(-2px)",
    buttonActive: "translateY(1px)",
  },

  // COMPONENT STYLES
  components: {
    card: {
      background: "linear-gradient(145deg, #FFFEFA 0%, #F5F1E8 52%, #EAE5D9 100%)",
      border: "1px solid rgba(102,116,90,0.22)",
      borderRadius: "20px",
      boxShadow: `
        0 0 0 1px rgba(255,255,255,0.78),
        0 18px 30px -12px rgba(18,60,50,0.48),
        0 7px 13px -3px rgba(37,42,40,0.28),
        inset 0 2px 0 rgba(255,255,255,0.98),
        inset 0 -3px 0 rgba(102,116,90,0.14)
      `,
    },

    button: {
      background: "linear-gradient(145deg, #1B5145 0%, #123C32 65%, #0E332B 100%)",
      color: "#FFFFFF",
      borderRadius: "12px",
    },

    input: {
      background: "#FFFFFF",
      border: "1px solid #E6E1D6",
      borderRadius: "10px",
      boxShadow: `
        0 0 0 1px rgba(255,255,255,0.82),
        0 4px 8px -3px rgba(37,42,40,0.22),
        inset 0 2px 3px rgba(37,42,40,0.07),
        inset 0 -1px 0 rgba(255,255,255,0.95)
      `,
    },
  },
} as const;

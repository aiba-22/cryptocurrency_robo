"use client";

import { createTheme } from "@mui/material/styles";

// うずらの卵の殻と羽の色
export const theme = createTheme({
  palette: {
    primary: { main: "#7A4B2A" },
    secondary: { main: "#3F7D62" },
    info: { main: "#3F7D62" },
    background: { default: "#ECE9D8", paper: "#FFFDF6" },
    text: { primary: "#3E2C20", secondary: "#735F4F" },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: "var(--font-rounded), sans-serif",
    h4: { fontSize: "1.75rem", fontWeight: 700 },
    h5: { fontSize: "1.25rem", fontWeight: 700 },
    h6: { fontSize: "1.05rem", fontWeight: 700 },
    button: { fontWeight: 700 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: 999, paddingInline: 24 } },
    },
    MuiSwitch: { defaultProps: { color: "secondary" } },
  },
});

import { createTheme } from "@mui/material/styles";

export const theme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: "#006d77",
      contrastText: "#ffffff"
    },
    secondary: {
      main: "#d97706"
    },
    error: {
      main: "#b42318"
    },
    warning: {
      main: "#b54708"
    },
    success: {
      main: "#027a48"
    },
    background: {
      default: "#f5f7fa",
      paper: "#ffffff"
    },
    text: {
      primary: "#1f2937",
      secondary: "#667085"
    }
  },
  typography: {
    fontFamily: "'Inter', 'Segoe UI', Arial, sans-serif",
    h1: { letterSpacing: 0 },
    h2: { letterSpacing: 0 },
    h3: { letterSpacing: 0 },
    h4: { letterSpacing: 0 },
    h5: { letterSpacing: 0 },
    h6: { letterSpacing: 0 },
    button: { textTransform: "none", letterSpacing: 0 }
  },
  shape: {
    borderRadius: 8
  },
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          border: "1px solid #e4e7ec",
          boxShadow: "0 1px 2px rgba(16, 24, 40, 0.06)"
        }
      }
    },
    MuiButton: {
      styleOverrides: {
        root: {
          minHeight: 40
        }
      }
    }
  }
});

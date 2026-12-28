import { Box, Typography } from "@mui/material";
import { Quail, type QuailMood } from "./Quail";

type QuailHeroProps = { title: string; message: string; mood: QuailMood };

export const QuailHero = ({ title, message, mood }: QuailHeroProps) => (
  <Box
    sx={{
      display: "flex",
      alignItems: "center",
      gap: { xs: 2, sm: 4 },
      mb: 4,
    }}
  >
    <Box
      sx={{
        flexShrink: 0,
        width: { xs: 104, sm: 168 },
        "& svg": { width: "100%" },
      }}
    >
      <Quail mood={mood} size={168} />
    </Box>
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        {title}
      </Typography>
      <Box
        sx={{
          position: "relative",
          display: "inline-block",
          bgcolor: "background.paper",
          borderRadius: "18px",
          px: 2.5,
          py: 1.5,
          "&::before": {
            content: '""',
            position: "absolute",
            left: -10,
            top: 14,
            border: "8px solid transparent",
            borderRightColor: "background.paper",
            borderLeftWidth: 0,
            borderRightWidth: 12,
          },
        }}
      >
        <Typography>{message}</Typography>
      </Box>
    </Box>
  </Box>
);

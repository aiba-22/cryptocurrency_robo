import { Paper, Typography } from "@mui/material";

type PanelProps = { title?: string; children: React.ReactNode };

export const Panel = ({ title, children }: PanelProps) => (
  <Paper
    elevation={0}
    sx={{
      flex: 1,
      minWidth: { xs: "100%", sm: 300 },
      p: { xs: 2.5, sm: 3 },
      borderRadius: "24px",
    }}
  >
    {title && (
      <Typography variant="h5" component="h2" sx={{ mb: 2.5 }}>
        {title}
      </Typography>
    )}
    {children}
  </Paper>
);

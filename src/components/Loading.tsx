import { Box, Typography } from "@mui/material";
import { Chick } from "./quail/Quail";

export const Loading = () => (
  <Box
    role="status"
    sx={{ display: "flex", alignItems: "center", gap: 1.5, py: 2 }}
  >
    <Chick size={48} />
    <Typography color="textSecondary">読み込んでいます</Typography>
  </Box>
);

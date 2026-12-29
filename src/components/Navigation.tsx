"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Box, Button, Container, Typography } from "@mui/material";
import { Quail } from "./quail/Quail";

const PAGES = [
  { href: "/priceAlert", label: "価格アラート" },
  { href: "/automaticTrading", label: "自動取引" },
  { href: "/wallet", label: "ウォレット" },
  { href: "/setting", label: "各種設定" },
  { href: "/guide", label: "使い方" },
];

export const Navigation = () => {
  const pathname = usePathname();

  return (
    <Box component="header" sx={{ bgcolor: "primary.main", color: "#FFF3DA" }}>
      <Container
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          columnGap: 3,
          py: 1,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Box
            sx={{
              display: "grid",
              placeItems: "center",
              width: 52,
              height: 52,
              borderRadius: "50%",
              bgcolor: "#FFF3DA",
            }}
          >
            <Quail mood="work" size={42} />
          </Box>
          <Typography variant="h6" component="p">
            出稼ぎウズラ
          </Typography>
        </Box>
        <Box component="nav" sx={{ display: "flex", flexWrap: "wrap" }}>
          {PAGES.map(({ href, label }) => {
            const isCurrent = pathname === href;
            return (
              <Button
                key={href}
                component={Link}
                href={href}
                color="inherit"
                aria-current={isCurrent ? "page" : undefined}
                sx={{
                  px: { xs: 1.5, sm: 2.5 },
                  ...(isCurrent && {
                    bgcolor: "#FFF3DA",
                    color: "primary.main",
                    "&:hover": { bgcolor: "#FFF3DA" },
                  }),
                }}
              >
                {label}
              </Button>
            );
          })}
        </Box>
      </Container>
    </Box>
  );
};

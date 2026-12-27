"use client";

import Link from "next/link";
import { AppBar, Button, Toolbar } from "@mui/material";

export const Navigation = () => {
  return (
    <AppBar position="static">
      <Toolbar>
        <Button color="inherit" component={Link} href="/priceAlert">
          価格アラート
        </Button>
        <Button color="inherit" component={Link} href="/automaticTrading">
          自動取引
        </Button>
        <Button color="inherit" component={Link} href="/setting">
          各種設定
        </Button>
      </Toolbar>
    </AppBar>
  );
};

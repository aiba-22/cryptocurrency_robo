"use client";

import { useEffect } from "react";
import { Alert, Button } from "@mui/material";

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Alert
      severity="error"
      action={
        <Button color="inherit" size="small" onClick={() => retry()}>
          再試行
        </Button>
      }
    >
      設定を読み込めませんでした。データベースが起動しているか確認してください。
    </Alert>
  );
}

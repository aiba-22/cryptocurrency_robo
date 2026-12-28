"use client";

import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  FormControlLabel,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { postTestDiary, saveX, switchX } from "@/app/setting/actions";
import { callAction } from "../callAction";
import { Snackbar } from "../SnackBar";

const FIELDS = ["clientId", "clientSecret"] as const;

type XAccount = Record<(typeof FIELDS)[number], string>;

type XFormProps = {
  isConfigured: boolean;
  isConnected: boolean;
  isEnabled: boolean;
  // 連携の画面から戻ってきたときの結果
  connectResult?: "connected" | "failed";
  connectUrl: string;
};

export const XForm = ({
  isConfigured,
  isConnected,
  isEnabled,
  connectResult,
  connectUrl,
}: XFormProps) => {
  const { t } = useTranslation("translation", { keyPrefix: "x" });
  const [snackBarMessage, setSnackBarMessage] = useState("");
  const [isPending, setIsPending] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<XAccount>({
    defaultValues: { clientId: "", clientSecret: "" },
  });

  const run = async (
    key: string,
    action: () => Promise<{ status: string }>
  ) => {
    setIsPending(true);
    const status = await callAction(action);
    setIsPending(false);
    setSnackBarMessage(
      t(`${key}.${status}`, { defaultValue: t("systemError") })
    );
    return status;
  };

  const onSubmit = async (form: XAccount) => {
    if ((await run("save", () => saveX(form))) === "success") reset();
  };

  const handleSwitch = (checked: boolean) =>
    run(checked ? "enable" : "disable", () => switchX({ isEnabled: checked }));

  const handleTestPost = () => {
    if (window.confirm(t("form.testConfirm"))) run("post", postTestDiary);
  };

  return (
    <>
      <Typography color="textSecondary">{t("description")}</Typography>
      {connectResult && (
        <Alert
          severity={connectResult === "connected" ? "success" : "error"}
          sx={{ mt: 2 }}
        >
          {t(`connect.${connectResult}`)}
        </Alert>
      )}
      <FormControlLabel
        sx={{ my: 1 }}
        control={
          <Switch
            checked={isEnabled}
            disabled={!isConnected || isPending}
            onChange={(e) => handleSwitch(e.target.checked)}
          />
        }
        label={t("form.enableSwitchLabel")}
      />
      <form onSubmit={handleSubmit(onSubmit)}>
        {isConfigured && (
          <Alert severity="success">
            {t(isConnected ? "form.connected" : "form.configured")}
          </Alert>
        )}
        {FIELDS.map((name) => (
          <Controller
            key={name}
            name={name}
            control={control}
            rules={{ required: t("validation.required") }}
            render={({ field }) => (
              <TextField
                {...field}
                fullWidth
                margin="normal"
                label={t(`form.${name}Label`)}
                type="password"
                autoComplete="off"
                error={!!errors[name]}
                helperText={errors[name]?.message}
              />
            )}
          />
        ))}
        <Box display="flex" justifyContent="space-between" mt={2}>
          <Button
            type="submit"
            variant="contained"
            disabled={isSubmitting || isPending}
          >
            {t("form.saveButton")}
          </Button>
        </Box>
      </form>
      {isConfigured && (
        <Box display="flex" justifyContent="space-between" mt={2}>
          <Button
            variant={isConnected ? "outlined" : "contained"}
            component="a"
            href={connectUrl}
          >
            {t(isConnected ? "form.reconnectButton" : "form.connectButton")}
          </Button>
          <Button
            variant="outlined"
            color="secondary"
            onClick={handleTestPost}
            disabled={!isConnected || isPending}
          >
            {t("form.testButton")}
          </Button>
        </Box>
      )}
      {snackBarMessage && <Snackbar message={snackBarMessage} />}
    </>
  );
};

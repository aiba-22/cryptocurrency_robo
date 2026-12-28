"use client";

import { Alert, Box, Button, TextField } from "@mui/material";
import { Controller, useForm } from "react-hook-form";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { saveLine, sendTestNotification } from "@/app/setting/actions";
import { callAction } from "../callAction";
import { Snackbar } from "../SnackBar";

type LineAccount = {
  channelAccessToken: string;
  lineUserId: string;
};

export const LineForm = ({ isConfigured }: { isConfigured: boolean }) => {
  const { t } = useTranslation("translation", {
    keyPrefix: "line",
  });

  const [snackBarMessage, setSnackBarMessage] = useState("");
  const [isSending, setIsSending] = useState(false);

  const {
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<LineAccount>({
    defaultValues: {
      channelAccessToken: "",
      lineUserId: "",
    },
  });

  const showResult = (key: string, status: string) =>
    setSnackBarMessage(
      t(`${key}.${status}`, { defaultValue: t("systemError") })
    );

  const onSubmit = async (form: LineAccount) => {
    const status = await callAction(() => saveLine(form));
    if (status === "success") reset();
    showResult("save", status);
  };

  const handleSendButtonClick = async () => {
    setIsSending(true);
    showResult("notification", await callAction(sendTestNotification));
    setIsSending(false);
  };

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)}>
        {isConfigured && (
          <Alert severity="success">{t("form.configured")}</Alert>
        )}
        <Controller
          name="channelAccessToken"
          control={control}
          rules={{ required: t("validation.required") }}
          render={({ field }) => (
            <TextField
              {...field}
              fullWidth
              margin="normal"
              label={t("form.tokenLabel")}
              type="password"
              error={!!errors.channelAccessToken}
              helperText={errors.channelAccessToken?.message}
            />
          )}
        />

        <Controller
          name="lineUserId"
          control={control}
          rules={{ required: t("validation.required") }}
          render={({ field }) => (
            <TextField
              {...field}
              fullWidth
              margin="normal"
              label={t("form.userIdLabel")}
              type="password"
              error={!!errors.lineUserId}
              helperText={errors.lineUserId?.message}
            />
          )}
        />

        <Box display="flex" justifyContent="space-between" mt={2}>
          <Button
            variant="contained"
            color="primary"
            type="submit"
            disabled={isSubmitting}
          >
            {t("form.saveButton")}
          </Button>
          <Button
            variant="outlined"
            color="secondary"
            onClick={handleSendButtonClick}
            disabled={isSending}
          >
            {t("form.testButton")}
          </Button>
        </Box>
      </form>

      {snackBarMessage && <Snackbar message={snackBarMessage} />}
    </>
  );
};

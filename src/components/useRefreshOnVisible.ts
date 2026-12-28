import { useEffect } from "react";
import { useRouter } from "next/navigation";

// バッチが注文後に設定を書き換えるため、タブに戻ったときに最新の設定とレートを取り直す
export const useRefreshOnVisible = () => {
  const router = useRouter();

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [router]);
};

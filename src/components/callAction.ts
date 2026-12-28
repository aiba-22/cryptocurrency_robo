// 通信エラーなどでServer Actionを呼べなかった場合も、結果として扱えるようにする
export const callAction = async (
  action: () => Promise<{ status: string }>
): Promise<string> => {
  try {
    return (await action()).status;
  } catch {
    return "systemError";
  }
};

self.onmessage = async (
  event: MessageEvent<{ id: string; imageBlob: Blob }>
) => {
  const { id, imageBlob } = event.data;
  try {
    const { removeBackground } = await import("@imgly/background-removal");
    const resultBlob = await removeBackground(imageBlob, {
      model: "isnet_quint8",
      output: { format: "image/png", quality: 0.9 },
    });
    self.postMessage({ id, ok: true, blob: resultBlob });
  } catch (err) {
    self.postMessage({
      id,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    });
  }
};

"use client";

import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";
import { RxUploader } from "./rx-uploader";

export function OrderRxUpload(props: Omit<ComponentProps<typeof RxUploader>, "onDone">) {
  const router = useRouter();
  return <RxUploader {...props} onDone={() => router.refresh()} />;
}

"use client";

import { Toaster } from "react-hot-toast";

/** Above sticky header (z-99999); sit below navbar height (~72px). */
const TOAST_Z_INDEX = 999999;
const TOAST_TOP_OFFSET_PX = 76;

export default function ToastLayer() {
  return (
    <Toaster
      position="top-right"
      containerStyle={{
        zIndex: TOAST_Z_INDEX,
        top: TOAST_TOP_OFFSET_PX,
      }}
      toastOptions={{
        duration: 4500,
        style: {
          background: "rgba(17, 24, 39, 0.92)",
          color: "#F9FAFB",
          border: "1px solid rgba(255,255,255,0.10)",
          boxShadow: "0 12px 44px rgba(0,0,0,0.55)",
        },
      }}
    />
  );
}


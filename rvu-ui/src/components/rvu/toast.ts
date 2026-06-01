"use client";

import toast from "react-hot-toast";

export function toastError(message: string) {
  toast.error(message || "Something went wrong");
}

export function toastSuccess(message: string) {
  toast.success(message || "Done");
}


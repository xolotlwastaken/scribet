"use client";
import { ToastProvider } from '@/components/ui/toast-provider';

export default function ClientRoot({ children }: { children: React.ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>;
}

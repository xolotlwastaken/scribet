"use client";
import { ToastProvider } from '@/components/ui/use-toast';

export default function ClientRoot({ children }: { children: React.ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>;
}

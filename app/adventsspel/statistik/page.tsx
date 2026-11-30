import type { Metadata } from "next";
import Statistik from "@/components/adventsspel/Statistik";

export const metadata: Metadata = {
  title: "Statistik – adventsspelet – Centrumkyrkan Malmö",
  robots: { index: false, follow: false },
};

export default function StatistikPage() {
  return <Statistik />;
}

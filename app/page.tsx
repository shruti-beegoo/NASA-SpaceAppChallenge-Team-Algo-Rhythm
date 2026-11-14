import { DM_Serif_Display, Source_Sans_3 } from "next/font/google";
import HomePage from "@/components/home/HomePage";

const body = Source_Sans_3({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-body",
  display: "swap",
});

const display = DM_Serif_Display({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

export default function Page() {
  return <HomePage fontClassName={`${body.variable} ${display.variable}`} />;
}

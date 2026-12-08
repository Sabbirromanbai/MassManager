import type { Viewport } from "next"
import { Poppins, Plus_Jakarta_Sans, Hind_Siliguri } from "next/font/google"
import { cookies } from "next/headers"

import "@workspace/ui/globals.css"
import { ThemeProviderWrapper } from "@/components/theme-provider"
import { ServiceWorkerRegister } from "@/components/service-worker-register"
import { SplashScreen } from "@/components/splash-screen"
import { cn } from "@workspace/ui/lib/utils";

export const viewport: Viewport = {
  themeColor: "#2e2066",
}

const fontDisplay = Poppins({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-display",
})

const fontBody = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-body",
})

const fontBn = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-bn",
})

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const cookieStore = await cookies()
  const lang = cookieStore.get("lang")?.value === "en" ? "en" : "bn"

  return (
    <html
      lang={lang}
      suppressHydrationWarning
      className={cn("antialiased", fontDisplay.variable, fontBody.variable, fontBn.variable, "font-sans")}
    >
      <body className="min-h-dvh overflow-x-hidden">
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('mm-style-theme');if(t==='theme2'){document.documentElement.dataset.styleTheme='theme2'}}catch(e){}",
          }}
        />
        <ServiceWorkerRegister />
        <SplashScreen />
        <ThemeProviderWrapper>{children}</ThemeProviderWrapper>
      </body>
    </html>
  )
}

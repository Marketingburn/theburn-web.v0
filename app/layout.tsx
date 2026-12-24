import type React from "react"
import type { Metadata, Viewport } from "next"
import { Suspense } from "react"
import Script from "next/script"
import "./globals.css"
import { PageTransition } from "@/components/page-transition"
import { NavigationTransition } from "@/components/navigation-transition"
import { WhatsAppFloat } from "@/components/whatsapp-float"
import { AttributionCapture } from "@/components/attribution-capture"
import { ContactProvider } from "@/app/contact-context"
import { SpeedInsights } from "@vercel/speed-insights/next"
import { Barlow_Condensed, Barlow, JetBrains_Mono } from "next/font/google"

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  variable: "--font-barlow-condensed",
  weight: ["700", "800", "900"],
  display: "swap",
})

const barlow = Barlow({
  subsets: ["latin"],
  variable: "--font-barlow",
  weight: ["400", "500", "600", "700"],
  display: "swap",
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  weight: ["400", "500"],
  display: "swap",
})

export const metadata: Metadata = {
  title: "The Burn | Consultora de IA, Marketing y Comercial B2B en Chile",
  description:
    "Consultora de implementación de IA a medida, marketing y consultoría comercial B2B en Chile. Conectamos IA, marketing, ventas y datos con implementación.",
  robots: "index, follow",
  metadataBase: new URL("https://theburn.cl"),
  alternates: {
    types: {
      "application/rss+xml": "/feed.xml",
    },
  },
  // Google Search Console verification: no hay token verificado en este proyecto.
  // Para activarlo, agrega aquí `verification: { google: "TU_TOKEN" }` con el
  // token real obtenido en https://search.google.com/search-console, o usa el
  // método de verificación por DNS/registro del dominio. Sitemap a enviar:
  // https://theburn.cl/sitemap.xml
  icons: {
    // El .ico declara 32x32 para que Chrome prefiera el SVG, que se ve nítido en cualquier tamaño.
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: { url: "/apple-touch-icon.png", sizes: "180x180" },
  },
  openGraph: {
    type: "website",
    locale: "es_CL",
    url: "https://theburn.cl",
    siteName: "The Burn",
    title: "The Burn | Consultora de IA, Marketing y Comercial B2B en Chile",
    description: "Implementamos IA a medida y conectamos marketing, ventas y datos para empresas B2B en Chile.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "The Burn - Consultora de IA, Marketing y Comercial B2B",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@theburn",
    creator: "@theburn",
    images: ["/og-image.png"],
  },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0A0A0A",
}

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  name: "The Burn",
  legalName: "THE BURN SpA",
  url: "https://theburn.cl",
  logo: "https://theburn.cl/logo-theburn.png",
  image: "https://theburn.cl/og-image.png",
  description:
    "Consultora B2B en Chile que implementa IA a medida y conecta marketing, ventas y datos con implementación.",
  knowsAbout: [
    "Implementación de inteligencia artificial en empresas",
    "Automatización de procesos con IA",
    "Marketing B2B",
    "Consultoría comercial",
    "Business Intelligence y Power BI",
  ],
  address: {
    "@type": "PostalAddress",
    addressLocality: "Santiago",
    addressCountry: "CL",
  },
  areaServed: [
    { "@type": "Country", name: "Chile" },
    { "@type": "Country", name: "Argentina" },
    { "@type": "Country", name: "México" },
    { "@type": "Country", name: "Perú" },
    { "@type": "Country", name: "Colombia" },
    { "@type": "Country", name: "España" },
  ],
  email: "marketing@theburn.cl",
  telephone: "+56936504772",
  numberOfEmployees: { "@type": "QuantitativeValue", minValue: 20 },
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "sales",
    telephone: "+56936504772",
    email: "marketing@theburn.cl",
    areaServed: ["CL", "AR", "MX", "PE", "CO", "ES"],
    availableLanguage: "es",
  },
  sameAs: [
    "https://www.linkedin.com/company/the-burn-consultoria-comercial-y-marketing/",
    "https://www.instagram.com/the.burn.cl/",
  ],
  priceRange: "$$",
}

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "The Burn",
  url: "https://theburn.cl",
  inLanguage: "es-CL",
  publisher: { "@type": "Organization", name: "The Burn", url: "https://theburn.cl" },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es" className="bg-background">
      <head>
        {/* Organization / LocalBusiness structured data */}
        <script
          id="organization-jsonld"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <script
          id="website-jsonld"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        {/* Google Tag Manager */}
        <Script
          id="gtm-script"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-NQDHB35D');`,
          }}
        />
        {/* Clarity */}
        <Script
          id="clarity-script"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function(c,l,a,r,i,t,y){
                c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
              })(window, document, "clarity", "script", "vts56wttrq");
            `,
          }}
        />
      </head>
      <body className={`font-sans antialiased ${barlowCondensed.variable} ${barlow.variable} ${jetbrainsMono.variable}`}>
        {/* Google Tag Manager (noscript) */}
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-NQDHB35D"
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        <ContactProvider>
          <Suspense fallback={null}>
            <NavigationTransition />
            <PageTransition>{children}</PageTransition>
          </Suspense>
          <WhatsAppFloat />
          <AttributionCapture />
        </ContactProvider>
        <SpeedInsights />
      </body>
    </html>
  )
}

import { createFileRoute, Link } from "@tanstack/react-router";
import {
  UserCircle,
  Settings,
  CreditCard,
  Shield,
  Puzzle,
  Scale,
  Mail,
  ArrowLeft,
  Wallet,
} from "lucide-react";
import bizpocketIcon from "@/assets/bizpocket-icon.png.asset.json";

export const Route = createFileRoute("/privacy-policy")({
  component: PrivacyPolicy,
  head: () => ({
    meta: [
      { title: "Privacy Policy — BizPocket" },
      {
        name: "description",
        content:
          "BizPocket's Privacy Policy explains how we collect, use, and protect your personal information.",
      },
      { property: "og:title", content: "Privacy Policy — BizPocket" },
      {
        property: "og:description",
        content:
          "BizPocket's Privacy Policy explains how we collect, use, and protect your personal information.",
      },
      { property: "og:url", content: "https://bizpocket.my/privacy-policy" },
    ],
    links: [{ rel: "canonical", href: "https://bizpocket.my/privacy-policy" }],
  }),
});

const sections = [
  {
    icon: UserCircle,
    title: "1. Information We Collect",
    items: [
      "Your name",
      "Email address",
      "Business information",
      "Client information that you enter into BizPocket",
      "Payment information (processed securely through Stripe)",
      "Usage data that helps improve our services",
    ],
  },
  {
    icon: Settings,
    title: "2. How We Use Your Information",
    items: [
      "Provide and improve BizPocket",
      "Generate quotations and invoices",
      "Process subscriptions",
      "Send important account notifications",
      "Respond to customer support requests",
    ],
  },
  {
    icon: CreditCard,
    title: "3. Payment Information",
    items: [
      "Payments are securely processed by Stripe.",
      "BizPocket does not store your credit card information.",
    ],
  },
  {
    icon: Shield,
    title: "4. Data Security",
    items: [
      "We take reasonable measures to protect your information from unauthorized access, disclosure, or misuse.",
    ],
  },
  {
    icon: Puzzle,
    title: "5. Third-Party Services",
    items: [
      "Stripe (Payments)",
      "Supabase (Database & Authentication)",
      "Resend (Email Delivery)",
      "These providers have their own privacy policies.",
    ],
  },
  {
    icon: Scale,
    title: "6. Your Rights",
    items: [
      "Update your account information",
      "Request deletion of your account",
      "Contact us regarding your personal data",
    ],
  },
  {
    icon: Mail,
    title: "7. Contact",
    items: [
      "If you have any questions regarding this Privacy Policy, please contact us at:",
      "support@bizpocket.my",
    ],
  },
];

function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-background text-foreground antialiased">
      <header className="sticky top-0 z-50 border-b border-border/60 bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <Link to="/" className="flex items-center gap-2">
            <img src={bizpocketIcon.url} alt="BizPocket" className="h-9 w-9 object-contain" />
            <span className="text-lg font-semibold tracking-tight">BizPocket</span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-16 sm:py-24">
        <div className="mb-12 text-center sm:mb-16">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            Privacy Policy
          </h1>
          <p className="mt-4 text-sm text-muted-foreground sm:text-base">
            Last Updated: {new Date().toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
          </p>
        </div>

        <p className="mb-12 text-center text-base text-muted-foreground sm:text-lg sm:mb-16">
          BizPocket respects your privacy and is committed to protecting your personal information.
          This Privacy Policy explains what information we collect, how we use it, and how we keep it secure.
        </p>

        <div className="space-y-6">
          {sections.map((section) => (
            <section
              key={section.title}
              className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] sm:p-8"
            >
              <div className="mb-4 flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-accent text-accent-foreground">
                  <section.icon className="h-5 w-5" />
                </div>
                <h2 className="text-lg font-semibold tracking-tight sm:text-xl">
                  {section.title}
                </h2>
              </div>
              <ul className="space-y-2.5 text-sm text-muted-foreground sm:text-base">
                {section.items.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </main>

      <footer className="border-t border-border bg-background py-12">
        <div className="mx-auto max-w-5xl px-6 text-center">
          <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <div className="grid h-6 w-6 place-items-center rounded-lg bg-primary">
              <Wallet className="h-3 w-3 text-primary-foreground" />
            </div>
            <span>© {new Date().getFullYear()} BizPocket. All rights reserved.</span>
          </div>
          <p className="mt-3 text-center text-xs text-muted-foreground/70">
            Powered by BizPocket Technology (003868385-X)
          </p>
        </div>
      </footer>
    </div>
  );
}

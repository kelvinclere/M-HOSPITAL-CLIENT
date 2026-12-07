import Image from "next/image";
import NextLink from "next/link";
import { ArrowRight, BrainCircuit, CircleCheck, Lock, MessagesSquare, ShieldCheck, Video } from "lucide-react";
import { BrandLogo } from "@/src/components/BrandLogo";
import { IconBadge } from "@/src/components/ui-kit";
import { Button } from "@/src/components/ui/button";
import { cn } from "@/src/lib/utils";

const section = "mx-auto w-full max-w-[1200px] px-4 sm:px-6 md:px-8";

const services = [
  {
    icon: <BrainCircuit />,
    title: "Therapy & counseling",
    description: "Professionals who support anxiety, depression, trauma, relationships, and everyday wellbeing.",
  },
  {
    icon: <Video />,
    title: "Virtual appointments",
    description: "Meet your provider from home, with flexible session options and a clear schedule.",
  },
  {
    icon: <MessagesSquare />,
    title: "Continuous support",
    description: "Keep care moving with secure messages, reminders, and clinician-shared summaries.",
  },
  {
    icon: <Lock />,
    title: "Private by design",
    description: "Role-based access keeps sensitive information visible only to the people in your care.",
  },
];

const steps = [
  { title: "Create your account", description: "Sign up privately and tell us the kind of support you are looking for." },
  { title: "Choose a professional", description: "Compare specialty, language, location, fee, and virtual availability." },
  { title: "Start your care", description: "Book a session, meet securely, and keep follow-up in one place." },
];

const trust = [
  { icon: <ShieldCheck />, title: "Verified care", text: "Every professional profile is reviewed before it appears." },
  { icon: <BrainCircuit />, title: "Four care types", text: "Therapy, counseling, psychology, and psychiatry." },
  { icon: <Video />, title: "Wherever you are", text: "Book and attend care from a comfortable place." },
];

function SectionIntro({ eyebrow, title, description }: { eyebrow: string; title: string; description?: string }) {
  return (
    <div className="max-w-[620px]">
      <p className="text-xs font-semibold tracking-wider text-primary uppercase">{eyebrow}</p>
      <h2 className="mt-1 text-[26px] font-semibold leading-tight md:text-[32px]">{title}</h2>
      {description ? <p className="mt-3 text-muted-foreground md:text-base">{description}</p> : null}
    </div>
  );
}

export function LandingPage() {
  return (
    <div className="bg-card">
      {/* Hero */}
      <section className="relative flex flex-col overflow-hidden border-b bg-[#F3F8FB]">
        {/* One optimized, priority-loaded image: a full-bleed backdrop on desktop, a card below the text on mobile. */}
        <div
          className={cn(
            "relative order-2 mx-4 mb-8 aspect-[16/10] overflow-hidden rounded-2xl",
            "md:absolute md:inset-0 md:m-0 md:aspect-auto md:rounded-none",
            "md:after:absolute md:after:inset-0 md:after:bg-[linear-gradient(90deg,#F3F8FB_0%,rgba(243,248,251,0.94)_34%,rgba(243,248,251,0)_62%)] md:after:content-['']",
          )}
        >
          <Image
            src="/assets/landing1.png"
            alt="A clinician talking with a patient"
            fill
            priority
            sizes="100vw"
            className="object-cover object-[75%_center]"
          />
        </div>
        <div className={cn(section, "relative flex items-center py-12 md:min-h-[560px] md:py-24")}>
          <div className="flex max-w-[540px] flex-col gap-6">
            <span className="inline-flex items-center gap-2 self-start rounded-full border bg-card px-2.5 py-1 text-xs font-medium text-muted-foreground">
              <span className="size-1.5 rounded-full bg-primary" />
              Verified mental health professionals
            </span>
            <h1 className="text-4xl leading-[1.1] font-semibold tracking-[-0.03em] text-navy sm:text-[44px] md:text-[52px]">
              Mental healthcare that meets you where you are.
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground md:text-[17px]">
              Find a qualified therapist, counselor, psychologist, or psychiatrist, and continue your care in one secure place.
            </p>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Button asChild size="lg">
                <NextLink href="/register">
                  Get started
                  <ArrowRight />
                </NextLink>
              </Button>
              <Button asChild size="lg" variant="outline">
                <NextLink href="/doctors">Browse professionals</NextLink>
              </Button>
            </div>
            <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:gap-5">
              {["Verified professionals", "Virtual sessions", "Secure follow-up"].map((item) => (
                <span key={item} className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <CircleCheck className="size-4 text-primary" />
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <div className="border-b">
        <div className={cn(section, "grid divide-y md:grid-cols-3 md:divide-x md:divide-y-0")}>
          {trust.map((item, index) => (
            <div key={item.title} className={cn("flex items-start gap-4 py-5 md:py-8", index > 0 && "md:pl-8")}>
              <IconBadge>{item.icon}</IconBadge>
              <div>
                <h3 className="text-[15px] font-semibold">{item.title}</h3>
                <p className="text-sm text-muted-foreground">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Services */}
      <section id="services" className={cn(section, "scroll-mt-16 py-16 md:py-24")}>
        <SectionIntro
          eyebrow="Care designed around you"
          title="Support for the moments that matter."
          description="From your first conversation to ongoing follow-up, every step stays simple, connected, and private."
        />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 md:mt-12 md:grid-cols-4">
          {services.map((service) => (
            <div key={service.title} className="h-full rounded-2xl border bg-card p-6">
              <IconBadge>{service.icon}</IconBadge>
              <h3 className="mt-5 text-[15px] font-semibold">{service.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{service.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="border-y bg-background">
        <div className={cn(section, "py-16 md:py-24")}>
          <SectionIntro
            eyebrow="How it works"
            title="The right care in three clear steps."
            description="You stay in control of who you see, how you meet, and what happens next."
          />
          <div className="mt-8 grid gap-6 md:mt-12 md:grid-cols-3 md:gap-8">
            {steps.map((step, index) => (
              <div key={step.title} className={cn("border-t-2 pt-5", index === 0 ? "border-primary" : "border-border")}>
                <p className="text-sm font-semibold text-primary tabular-nums">Step {index + 1}</p>
                <h3 className="mt-2 text-base font-semibold">{step.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Call to action */}
      <section className={cn(section, "py-16 md:py-24")}>
        <div className="flex flex-col justify-between gap-6 rounded-3xl bg-accent p-6 md:flex-row md:items-center md:p-10">
          <div className="max-w-[560px]">
            <h2 className="text-2xl font-semibold text-navy">Take the first step toward feeling better.</h2>
            <p className="mt-2 text-muted-foreground">
              Create your account, explore verified professionals, and choose care that fits your life.
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row">
            <Button asChild size="lg">
              <NextLink href="/register">Create an account</NextLink>
            </Button>
            <Button asChild size="lg" variant="outline">
              <NextLink href="/login">Sign in</NextLink>
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t">
        <div className={cn(section, "flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between")}>
          <div className="flex items-center gap-4">
            <BrandLogo width={110} />
            <p className="hidden text-sm text-muted-foreground md:block">Secure mental healthcare, wherever you are.</p>
          </div>
          <p className="text-sm text-muted-foreground">© {new Date().getFullYear()} Teladoc</p>
        </div>
      </footer>
    </div>
  );
}

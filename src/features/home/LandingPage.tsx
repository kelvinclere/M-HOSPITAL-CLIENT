"use client";

import Image from "next/image";
import NextLink from "next/link";
import {
  ArrowForward,
  CheckCircleOutline,
  ForumOutlined,
  LockOutlined,
  PsychologyOutlined,
  VerifiedUserOutlined,
  VideocamOutlined,
} from "@mui/icons-material";
import { Box, Button, Grid, Stack, Typography } from "@mui/material";
import { BrandLogo } from "@/src/components/BrandLogo";
import { IconBadge } from "@/src/components/ui-kit";
import { tokens } from "@/src/theme/appTheme";

const sectionSx = { maxWidth: 1200, mx: "auto", px: { xs: 2, sm: 3, md: 4 } } as const;

const services = [
  {
    icon: <PsychologyOutlined />,
    title: "Therapy & counseling",
    description: "Professionals who support anxiety, depression, trauma, relationships, and everyday wellbeing.",
  },
  {
    icon: <VideocamOutlined />,
    title: "Virtual appointments",
    description: "Meet your provider from home, with flexible session options and a clear schedule.",
  },
  {
    icon: <ForumOutlined />,
    title: "Continuous support",
    description: "Keep care moving with secure messages, reminders, and clinician-shared summaries.",
  },
  {
    icon: <LockOutlined />,
    title: "Private by design",
    description: "Role-based access keeps sensitive information visible only to the people in your care.",
  },
];

const steps = [
  { title: "Create your account", description: "Sign up privately and tell us the kind of support you are looking for." },
  { title: "Choose a professional", description: "Compare specialty, language, location, fee, and virtual availability." },
  { title: "Start your care", description: "Book a session, meet securely, and keep follow-up in one place." },
];

function SectionIntro({ eyebrow, title, description }: { eyebrow: string; title: string; description?: string }) {
  return (
    <Box sx={{ maxWidth: 620 }}>
      <Typography variant="overline" sx={{ color: tokens.brand }}>
        {eyebrow}
      </Typography>
      <Typography component="h2" variant="h2" sx={{ mt: 0.5, fontSize: { xs: "1.625rem", md: "2rem" } }}>
        {title}
      </Typography>
      {description ? (
        <Typography color="text.secondary" sx={{ mt: 1.5, fontSize: { md: 16 } }}>
          {description}
        </Typography>
      ) : null}
    </Box>
  );
}

export function LandingPage() {
  return (
    <Box sx={{ bgcolor: tokens.surface }}>
      {/* Hero */}
      <Box
        component="section"
        sx={{
          position: "relative",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          borderBottom: `1px solid ${tokens.border}`,
          bgcolor: "#F3F8FB",
        }}
      >
        {/* One optimized, priority-loaded image: a full-bleed backdrop on desktop, a card below the text on mobile. */}
        <Box
          sx={{
            position: { xs: "relative", md: "absolute" },
            inset: { md: 0 },
            order: { xs: 2 },
            mx: { xs: 2, md: 0 },
            mb: { xs: 4, md: 0 },
            aspectRatio: { xs: "16 / 10", md: "auto" },
            borderRadius: { xs: 3, md: 0 },
            overflow: "hidden",
            "&::after": {
              content: "''",
              position: "absolute",
              inset: 0,
              display: { xs: "none", md: "block" },
              background: "linear-gradient(90deg, #F3F8FB 0%, rgba(243,248,251,0.94) 34%, rgba(243,248,251,0) 62%)",
            },
          }}
        >
          <Image
            src="/assets/landing1.png"
            alt="A clinician talking with a patient"
            fill
            priority
            sizes="100vw"
            style={{ objectFit: "cover", objectPosition: "75% center" }}
          />
        </Box>
        <Box sx={{ ...sectionSx, width: "100%", position: "relative", py: { xs: 6, md: 12 }, minHeight: { md: 560 }, display: "flex", alignItems: "center" }}>
          <Stack spacing={3} sx={{ maxWidth: 540 }}>
            <Stack
              direction="row"
              spacing={1}
              sx={{
                alignSelf: "flex-start",
                alignItems: "center",
                px: 1.25,
                py: 0.5,
                borderRadius: 999,
                bgcolor: tokens.surface,
                border: `1px solid ${tokens.border}`,
              }}
            >
              <Box sx={{ width: 6, height: 6, borderRadius: "50%", bgcolor: tokens.brand }} />
              <Typography variant="caption" sx={{ fontWeight: 500, color: "text.secondary" }}>
                Verified mental health professionals
              </Typography>
            </Stack>
            <Typography
              component="h1"
              sx={{
                fontSize: { xs: "2.25rem", sm: "2.75rem", md: "3.25rem" },
                lineHeight: 1.1,
                fontWeight: 600,
                letterSpacing: "-0.03em",
                color: tokens.navy,
              }}
            >
              Mental healthcare that meets you where you are.
            </Typography>
            <Typography sx={{ color: "text.secondary", fontSize: { xs: 16, md: 17 }, lineHeight: 1.65 }}>
              Find a qualified therapist, counselor, psychologist, or psychiatrist, and continue your care in one secure place.
            </Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25}>
              <Button component={NextLink} href="/register" variant="contained" size="large" endIcon={<ArrowForward />}>
                Get started
              </Button>
              <Button component={NextLink} href="/doctors" variant="outlined" size="large">
                Browse professionals
              </Button>
            </Stack>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={{ xs: 1, sm: 2.5 }} sx={{ pt: 0.5 }}>
              {["Verified professionals", "Virtual sessions", "Secure follow-up"].map((item) => (
                <Stack key={item} direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                  <CheckCircleOutline sx={{ fontSize: 17, color: tokens.brand }} />
                  <Typography variant="body2" color="text.secondary">
                    {item}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </Stack>
        </Box>

      </Box>

      {/* Trust strip */}
      <Box sx={{ borderBottom: `1px solid ${tokens.border}` }}>
        <Grid container sx={sectionSx}>
          {[
            { icon: <VerifiedUserOutlined />, title: "Verified care", text: "Every professional profile is reviewed before it appears." },
            { icon: <PsychologyOutlined />, title: "Four care types", text: "Therapy, counseling, psychology, and psychiatry." },
            { icon: <VideocamOutlined />, title: "Wherever you are", text: "Book and attend care from a comfortable place." },
          ].map((item, index) => (
            <Grid
              key={item.title}
              size={{ xs: 12, md: 4 }}
              sx={{
                py: { xs: 2.5, md: 4 },
                pl: { md: index ? 4 : 0 },
                borderTop: { xs: index ? `1px solid ${tokens.border}` : 0, md: 0 },
                borderLeft: { md: index ? `1px solid ${tokens.border}` : 0 },
              }}
            >
              <Stack direction="row" spacing={2} sx={{ alignItems: "flex-start" }}>
                <IconBadge>{item.icon}</IconBadge>
                <Box>
                  <Typography variant="h6">{item.title}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {item.text}
                  </Typography>
                </Box>
              </Stack>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* Services */}
      <Box id="services" component="section" sx={{ ...sectionSx, py: { xs: 8, md: 12 }, scrollMarginTop: 64 }}>
        <SectionIntro
          eyebrow="Care designed around you"
          title="Support for the moments that matter."
          description="From your first conversation to ongoing follow-up, every step stays simple, connected, and private."
        />
        <Grid container spacing={2} sx={{ mt: { xs: 4, md: 6 } }}>
          {services.map((service) => (
            <Grid key={service.title} size={{ xs: 12, sm: 6, md: 3 }}>
              <Box sx={{ height: "100%", p: 3, borderRadius: 3, border: `1px solid ${tokens.border}`, bgcolor: tokens.surface }}>
                <IconBadge>{service.icon}</IconBadge>
                <Typography variant="h6" sx={{ mt: 2.5 }}>
                  {service.title}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
                  {service.description}
                </Typography>
              </Box>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* How it works */}
      <Box component="section" sx={{ bgcolor: tokens.bg, borderTop: `1px solid ${tokens.border}`, borderBottom: `1px solid ${tokens.border}` }}>
        <Box sx={{ ...sectionSx, py: { xs: 8, md: 12 } }}>
          <SectionIntro eyebrow="How it works" title="The right care in three clear steps." description="You stay in control of who you see, how you meet, and what happens next." />
          <Grid container spacing={{ xs: 3, md: 4 }} sx={{ mt: { xs: 4, md: 6 } }}>
            {steps.map((step, index) => (
              <Grid key={step.title} size={{ xs: 12, md: 4 }}>
                <Box sx={{ pt: 2.5, borderTop: `2px solid ${index === 0 ? tokens.brand : tokens.border}` }}>
                  <Typography variant="body2" sx={{ color: tokens.brand, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                    Step {index + 1}
                  </Typography>
                  <Typography variant="h5" sx={{ mt: 1 }}>
                    {step.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
                    {step.description}
                  </Typography>
                </Box>
              </Grid>
            ))}
          </Grid>
        </Box>
      </Box>

      {/* Call to action */}
      <Box component="section" sx={{ ...sectionSx, py: { xs: 8, md: 12 } }}>
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={3}
          sx={{
            p: { xs: 3, md: 5 },
            borderRadius: 4,
            bgcolor: tokens.brandSoft,
            alignItems: { md: "center" },
            justifyContent: "space-between",
          }}
        >
          <Box sx={{ maxWidth: 560 }}>
            <Typography component="h2" variant="h3" sx={{ color: tokens.navy }}>
              Take the first step toward feeling better.
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              Create your account, explore verified professionals, and choose care that fits your life.
            </Typography>
          </Box>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25} sx={{ flexShrink: 0 }}>
            <Button component={NextLink} href="/register" variant="contained" size="large">
              Create an account
            </Button>
            <Button component={NextLink} href="/login" variant="outlined" size="large">
              Sign in
            </Button>
          </Stack>
        </Stack>
      </Box>

      {/* Footer */}
      <Box component="footer" sx={{ borderTop: `1px solid ${tokens.border}` }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          sx={{ ...sectionSx, py: 4, alignItems: { sm: "center" }, justifyContent: "space-between" }}
        >
          <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
            <BrandLogo width={110} />
            <Typography variant="body2" color="text.secondary" sx={{ display: { xs: "none", md: "block" } }}>
              Secure mental healthcare, wherever you are.
            </Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary">
            © {new Date().getFullYear()} Teladoc
          </Typography>
        </Stack>
      </Box>
    </Box>
  );
}

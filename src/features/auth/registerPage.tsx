"use client";

import { useState, type FormEvent } from "react";
import { ChevronDown } from "lucide-react";
import { FormField, Notice } from "@/src/components/ui-kit";
import { Button } from "@/src/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/src/components/ui/dropdown-menu";
import { Input } from "@/src/components/ui/input";
import { PasswordInput } from "@/src/components/ui/password-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select";
import { Spinner } from "@/src/components/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/src/components/ui/toggle-group";
import { useAuth } from "@/src/features/auth/AuthContext";
import { cn } from "@/src/lib/utils";
import type { ProfessionalProfileRegistration, RegisterPayload } from "@/src/types/auth";

const professionalTypes = [
  { value: "therapist", label: "Therapist" },
  { value: "counselor", label: "Counselor" },
  { value: "psychologist", label: "Psychologist" },
  { value: "psychiatrist", label: "Psychiatrist" },
] as const;

const languageOptions = ["English", "Swahili", "Kikuyu", "Luo", "French", "Chinese"] as const;

type RegisterPageProps = {
  onLoginClick?: () => void;
};


export function RegisterPage({ onLoginClick }: RegisterPageProps) {
  const { error, register } = useAuth();
  const [registerRole, setRegisterRole] = useState<"client" | "professional">("client");
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  function toggleLanguage(language: string, checked: boolean) {
    setSelectedLanguages((current) =>
      checked ? languageOptions.filter((option) => option === language || current.includes(option)) : current.filter((item) => item !== language),
    );
  }

  async function handleRegister(formData: FormData) {
    const password = String(formData.get("password") ?? "");
    const passwordConfirmation = String(formData.get("password_confirmation") ?? "");

    if (password !== passwordConfirmation) {
      setFormError("Password confirmation must match.");
      return;
    }

    const payload: RegisterPayload = {
      user: {
        email: String(formData.get("email") ?? ""),
        password,
        password_confirmation: passwordConfirmation,
        first_name: String(formData.get("first_name") ?? ""),
        last_name: String(formData.get("last_name") ?? ""),
        phone_number: String(formData.get("phone_number") ?? ""),
        date_of_birth: String(formData.get("date_of_birth") ?? ""),
        // "unspecified" stands in for an empty choice, which Radix Select can't hold.
        gender: String(formData.get("gender") ?? "").replace("unspecified", ""),
        locale: "en",
        time_zone: "Africa/Nairobi",
        role: registerRole,
      },
    };

    if (registerRole === "professional") {
      payload.professional_profile = {
        professional_type: String(formData.get("professional_type") ?? "therapist") as ProfessionalProfileRegistration["professional_type"],
        license_number: String(formData.get("license_number") ?? ""),
        headline: String(formData.get("headline") ?? ""),
        location: String(formData.get("location") ?? ""),
        languages: selectedLanguages,
        years_experience: Number(formData.get("years_experience") ?? 0),
        virtual_fee_cents: Number(formData.get("virtual_fee_cents") ?? 0),
        physical_fee_cents: Number(formData.get("physical_fee_cents") ?? 0),
        currency: "KES",
        session_duration_minutes: Number(formData.get("session_duration_minutes") ?? 50),
      };
    }

    setLoading(true);
    setFormError(null);

    try {
      await register(payload);
    } catch {
      // AuthContext owns API error formatting.
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void handleRegister(new FormData(event.currentTarget));
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error || formError ? <Notice severity="error">{formError ?? error}</Notice> : null}

      <ToggleGroup
        type="single"
        value={registerRole}
        onValueChange={(value) => value && setRegisterRole(value as "client" | "professional")}
        aria-label="Account type"
        className="w-full gap-1 rounded-lg bg-muted p-1"
      >
        {(
          [
            ["client", "I\u2019m seeking care"],
            ["professional", "I\u2019m a professional"],
          ] as const
        ).map(([value, label]) => (
          <ToggleGroupItem
            key={value}
            value={value}
            className="h-8 flex-1 rounded-md! text-muted-foreground data-[state=on]:bg-card data-[state=on]:font-semibold data-[state=on]:text-foreground data-[state=on]:shadow-sm"
          >
            {label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <div className="grid gap-3 sm:grid-cols-2">
        <FormField id="reg-first-name" label="First name">
          <Input id="reg-first-name" required name="first_name" autoComplete="given-name" />
        </FormField>
        <FormField id="reg-last-name" label="Last name">
          <Input id="reg-last-name" required name="last_name" autoComplete="family-name" />
        </FormField>
        <FormField id="reg-email" label="Email address" className="sm:col-span-2">
          <Input id="reg-email" required name="email" type="email" autoComplete="email" />
        </FormField>
        <FormField id="reg-password" label="Password" hint="Minimum 10 characters">
          <PasswordInput id="reg-password" required name="password" autoComplete="new-password" />
        </FormField>
        <FormField id="reg-password-confirmation" label="Confirm password">
          <PasswordInput id="reg-password-confirmation" required name="password_confirmation" autoComplete="new-password" />
        </FormField>
        <FormField id="reg-phone" label="Phone number">
          <Input id="reg-phone" name="phone_number" type="tel" autoComplete="tel" />
        </FormField>
        <FormField id="reg-dob" label="Date of birth">
          <Input id="reg-dob" name="date_of_birth" type="date" autoComplete="bday" />
        </FormField>
        <FormField id="reg-gender" label="Gender" className="sm:col-span-2">
          <Select name="gender" defaultValue="unspecified">
            <SelectTrigger id="reg-gender" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="unspecified">Prefer not to say</SelectItem>
              <SelectItem value="female">Female</SelectItem>
              <SelectItem value="male">Male</SelectItem>
              <SelectItem value="non_binary">Non-binary</SelectItem>
            </SelectContent>
          </Select>
        </FormField>
      </div>

      {registerRole === "professional" ? (
        <div className="border-t pt-4">
          <h3 className="mb-3 text-sm font-semibold">Professional details</h3>
          <div className="grid gap-3 sm:grid-cols-6">
            <FormField id="reg-pro-type" label="Professional type" className="sm:col-span-3">
              <Select name="professional_type" defaultValue="therapist" required>
                <SelectTrigger id="reg-pro-type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {professionalTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField id="reg-license" label="License number" className="sm:col-span-3">
              <Input id="reg-license" required name="license_number" />
            </FormField>
            <FormField id="reg-headline" label="Professional headline" className="sm:col-span-6">
              <Input id="reg-headline" name="headline" placeholder="e.g. Licensed therapist for anxiety and stress" />
            </FormField>
            <FormField id="reg-location" label="Location" className="sm:col-span-3">
              <Input id="reg-location" name="location" />
            </FormField>
            <FormField id="reg-languages" label="Languages" className="sm:col-span-3">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button id="reg-languages" type="button" variant="outline" className="w-full justify-between px-3 font-normal shadow-xs">
                    <span className={cn("truncate", !selectedLanguages.length && "text-muted-foreground")}>
                      {selectedLanguages.length ? selectedLanguages.join(", ") : "Select languages"}
                    </span>
                    <ChevronDown className="opacity-50" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-(--radix-dropdown-menu-trigger-width)">
                  {languageOptions.map((language) => (
                    <DropdownMenuCheckboxItem
                      key={language}
                      checked={selectedLanguages.includes(language)}
                      onCheckedChange={(checked) => toggleLanguage(language, checked)}
                      onSelect={(event) => event.preventDefault()}
                    >
                      {language}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </FormField>
            <FormField id="reg-years" label="Years experience" className="sm:col-span-2">
              <Input id="reg-years" name="years_experience" type="number" min={0} defaultValue={0} />
            </FormField>
            <FormField id="reg-fee" label="Virtual fee cents" className="sm:col-span-2">
              <Input id="reg-fee" name="virtual_fee_cents" type="number" min={0} defaultValue={0} />
            </FormField>
            <FormField id="reg-minutes" label="Session minutes" className="sm:col-span-2">
              <Input id="reg-minutes" name="session_duration_minutes" type="number" min={10} defaultValue={50} />
            </FormField>
          </div>
        </div>
      ) : null}

      <Button type="submit" size="lg" className="w-full" disabled={loading}>
        {loading ? <Spinner /> : null}
        {loading ? "Creating account…" : "Create account"}
      </Button>
      {onLoginClick ? (
        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <button type="button" onClick={onLoginClick} className="font-semibold text-primary hover:underline">
            Sign in
          </button>
        </p>
      ) : null}
    </form>
  );
}

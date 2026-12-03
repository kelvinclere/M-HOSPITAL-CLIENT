"use client";

import { useState, type FormEvent } from "react";
import { Visibility, VisibilityOff } from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControl,
  Grid,
  IconButton,
  InputAdornment,
  InputLabel,
  ListItemText,
  MenuItem,
  Select,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import type { SelectChangeEvent } from "@mui/material/Select";
import { useAuth } from "@/src/features/auth/AuthContext";
import { tokens } from "@/src/theme/appTheme";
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
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  function handleLanguageChange(event: SelectChangeEvent<string[]>) {
    const value = event.target.value;
    setSelectedLanguages(typeof value === "string" ? value.split(",") : value);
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
        gender: String(formData.get("gender") ?? ""),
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
    <Box component="form" onSubmit={handleSubmit}>
      <Stack spacing={2.25}>
        {error || formError ? <Alert severity="error">{formError ?? error}</Alert> : null}

        <ToggleButtonGroup
          exclusive
          fullWidth
          size="small"
          value={registerRole}
          onChange={(_, value: "client" | "professional" | null) => value && setRegisterRole(value)}
          aria-label="Account type"
          sx={{
            p: 0.5,
            gap: 0.5,
            borderRadius: 2,
            bgcolor: "#F2F4F7",
            "& .MuiToggleButton-root": {
              border: 0,
              borderRadius: "6px !important",
              textTransform: "none",
              fontWeight: 500,
              color: "text.secondary",
              py: 0.75,
            },
            "& .Mui-selected": {
              bgcolor: `${tokens.surface} !important`,
              color: "text.primary !important",
              fontWeight: 600,
              boxShadow: "0 1px 2px rgba(16,24,40,0.08)",
            },
          }}
        >
          <ToggleButton value="client">I&apos;m seeking care</ToggleButton>
          <ToggleButton value="professional">I&apos;m a professional</ToggleButton>
        </ToggleButtonGroup>

        <Grid container spacing={1.5}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField fullWidth required name="first_name" label="First name" size="small" />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField fullWidth required name="last_name" label="Last name" size="small" />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <TextField fullWidth required name="email" label="Email address" type="email" size="small" />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              required
              name="password"
              label="Password"
              type={showPassword ? "text" : "password"}
              size="small"
              helperText="Minimum 10 characters"
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton aria-label={showPassword ? "Hide password" : "Show password"} edge="end" onClick={() => setShowPassword((current) => !current)}>
                        {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              required
              name="password_confirmation"
              label="Confirm password"
              type={showConfirmation ? "text" : "password"}
              size="small"
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label={showConfirmation ? "Hide password confirmation" : "Show password confirmation"}
                        edge="end"
                        onClick={() => setShowConfirmation((current) => !current)}
                      >
                        {showConfirmation ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField fullWidth name="phone_number" label="Phone number" size="small" />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField fullWidth name="date_of_birth" label="Date of birth" type="date" size="small" slotProps={{ inputLabel: { shrink: true } }} />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <TextField select fullWidth name="gender" label="Gender" size="small" defaultValue="">
              <MenuItem value="">Prefer not to say</MenuItem>
              <MenuItem value="female">Female</MenuItem>
              <MenuItem value="male">Male</MenuItem>
              <MenuItem value="non_binary">Non-binary</MenuItem>
            </TextField>
          </Grid>
        </Grid>

        {registerRole === "professional" ? (
          <Box sx={{ pt: 2, borderTop: `1px solid ${tokens.border}` }}>
          <Typography variant="subtitle2" sx={{ mb: 1.5 }}>Professional details</Typography>
          <Grid container spacing={1.5}>
            <Grid size={{ xs: 12 }}>
              <TextField select fullWidth required name="professional_type" label="Professional type" size="small" defaultValue="therapist">
                {professionalTypes.map((type) => (
                  <MenuItem key={type.value} value={type.value}>
                    {type.label}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField fullWidth required name="license_number" label="License number" size="small" />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField fullWidth name="headline" label="Professional headline" size="small" />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField fullWidth name="location" label="Location" size="small" />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth size="small">
                <InputLabel id="doctor-languages-label">Languages</InputLabel>
                <Select
                  labelId="doctor-languages-label"
                  multiple
                  name="languages"
                  value={selectedLanguages}
                  label="Languages"
                  onChange={handleLanguageChange}
                  renderValue={(selected) => selected.join(", ")}
                >
                  {languageOptions.map((language) => (
                    <MenuItem key={language} value={language}>
                      <Checkbox checked={selectedLanguages.includes(language)} />
                      <ListItemText primary={language} />
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField fullWidth name="years_experience" label="Years experience" type="number" size="small" defaultValue={0} />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField fullWidth name="virtual_fee_cents" label="Virtual fee cents" type="number" size="small" defaultValue={0} />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField fullWidth name="session_duration_minutes" label="Session minutes" type="number" size="small" defaultValue={50} />
            </Grid>
          </Grid>
          </Box>
        ) : null}

        <Button type="submit" variant="contained" size="large" fullWidth disabled={loading}>
          {loading ? "Creating account…" : "Create account"}
        </Button>
        {onLoginClick ? (
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center" }}>
            Already have an account?{" "}
            <Button variant="text" onClick={onLoginClick} sx={{ minHeight: 0, minWidth: 0, p: 0, verticalAlign: "baseline", fontSize: "inherit" }}>
              Sign in
            </Button>
          </Typography>
        ) : null}
      </Stack>
    </Box>
  );
}

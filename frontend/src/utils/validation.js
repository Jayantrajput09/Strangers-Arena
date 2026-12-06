export function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
}

export function validatePassword(password) {
  if (!password || password.length < 8) {
    return "Password must be at least 8 characters.";
  }
  if (!/[a-zA-Z]/.test(password)) {
    return "Password must contain at least one letter.";
  }
  if (!/[0-9]/.test(password)) {
    return "Password must contain at least one number.";
  }
  return null;
}

export function validateUsername(username) {
  const u = String(username || "").trim();
  if (!u) return "Username is required.";
  if (u.length < 3) return "Username must be at least 3 characters.";
  if (u.length > 20) return "Username must be under 20 characters.";
  if (!/^[a-z0-9_.]+$/i.test(u)) {
    return "Use letters, numbers, dots, or underscores only.";
  }
  return null;
}

export function passwordStrength(password) {
  const p = password || "";
  let score = 0;
  if (p.length >= 8) score++;
  if (p.length >= 12) score++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) score++;
  if (/[0-9]/.test(p)) score++;
  if (/[^a-zA-Z0-9]/.test(p)) score++;

  if (p.length === 0) return { level: "empty", label: "", percent: 0 };
  if (score <= 1) return { level: "weak", label: "Weak", percent: 25 };
  if (score === 2) return { level: "fair", label: "Fair", percent: 50 };
  if (score === 3) return { level: "good", label: "Good", percent: 72 };
  if (score === 4) return { level: "strong", label: "Strong", percent: 88 };
  return { level: "excellent", label: "Excellent", percent: 100 };
}
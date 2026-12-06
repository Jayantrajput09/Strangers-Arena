function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
}

function validatePassword(password) {
  if (!password || password.length < 8)
    return "Password must be at least 8 characters.";
  if (!/[a-zA-Z]/.test(password))
    return "Password must contain at least one letter.";
  if (!/[0-9]/.test(password))
    return "Password must contain at least one number.";
  return null;
}

function validateUsername(username) {
  const u = String(username || "").trim();
  if (!u) return "Username is required.";
  if (u.length < 3) return "Username must be at least 3 characters.";
  if (u.length > 20) return "Username must be under 20 characters.";
  if (!/^[a-z0-9_.]+$/i.test(u))
    return "Use letters, numbers, dots, or underscores only.";
  return null;
}

module.exports = { validateEmail, validatePassword, validateUsername };
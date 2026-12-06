export function getInitials(name = "") {
  return (
    name
      .trim()
      .split(/\s+/)
      .map((p) => p[0])
      .filter(Boolean)
      .join("")
      .slice(0, 2)
      .toUpperCase() || "??"
  );
}

export function getId(obj) {
  if (!obj) return null;
  return String(obj._id || obj.id || obj);
}

export function getUserInfo(u) {
  if (!u) return { id: null, name: "", username: "", avatar: null, initials: "??" };
  const id = getId(u);
  const name = u.name || "";
  return {
    id,
    name,
    username: u.username || "",
    avatar: u.avatar || null,
    initials: u.initials || getInitials(name),
  };
}
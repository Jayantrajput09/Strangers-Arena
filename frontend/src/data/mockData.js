/* ------------------------------------------------------------------
   Static pools only. No mock users/challenges.
------------------------------------------------------------------ */

export const SKILL_POOL = [
  "React", "JavaScript", "TypeScript", "Python", "Java", "Go",
  "DSA", "Mathematics", "Physics", "Chemistry", "UI/UX", "Logic",
  "Creative Writing", "Public Speaking",
];

export const CATEGORY_POOL = [
  "Technology", "Mathematics", "Science", "Academics", "Creative", "Logic",
];

export const DIFFICULTY_POOL = ["Easy", "Medium", "Hard", "Expert"];

export const TASK_TEMPLATES = [
  {
    id: "t1", skill: "React", title: "Build a toggle component",
    difficulty: "Easy", xp: 80, timeLimit: "12 hours",
    description: "Create a reusable toggle button with keyboard support and a11y.",
    tags: ["component", "accessibility", "state"],
  },
  {
    id: "t2", skill: "Python", title: "Reverse a linked list",
    difficulty: "Medium", xp: 120, timeLimit: "24 hours",
    description: "Iterative and recursive. Include unit tests.",
    tags: ["linked-list", "recursion", "testing"],
  },
  {
    id: "t3", skill: "DSA", title: "Sliding window maximum",
    difficulty: "Hard", xp: 250, timeLimit: "24 hours",
    description: "Solve in O(n). Explain your approach.",
    tags: ["sliding-window", "array", "deque"],
  },
  {
    id: "t4", skill: "Mathematics", title: "Prove √2 is irrational",
    difficulty: "Medium", xp: 140, timeLimit: "24 hours",
    description: "Full proof by contradiction, no hand-waving.",
    tags: ["proof", "irrational", "contradiction"],
  },
  {
    id: "t5", skill: "Logic", title: "3-door probability puzzle",
    difficulty: "Easy", xp: 60, timeLimit: "12 hours",
    description: "Monty Hall — prove which door is the better pick and why.",
    tags: ["probability", "monty-hall"],
  },
  {
    id: "t6", skill: "UI/UX", title: "Redesign a login form",
    difficulty: "Medium", xp: 150, timeLimit: "48 hours",
    description: "Improve clarity, error states, and accessibility.",
    tags: ["design", "form", "accessibility"],
  },
];

/* Common words for manual writing */
export const QUESTION_STARTERS = [
  "Build", "Design", "Explain", "Prove", "Refactor", "Optimize",
  "Debug", "Implement", "Create", "Analyze",
];

export const COMMON_TAGS = [
  "algorithm", "component", "state", "hooks", "api", "database",
  "testing", "performance", "accessibility", "security",
  "recursion", "sorting", "searching", "design",
];

export function getTemplateById(id) {
  return TASK_TEMPLATES.find((t) => t.id === id);
}

export function matchScore(userA, userB) {
  if (!userA || !userB) return 0;
  const levelDelta = Math.abs((userA.level ?? 1) - (userB.level ?? 1));
  const levelScore = Math.max(0, 40 - levelDelta * 10);
  const aSkills = new Set((userA.skills || []).map((s) => s.name));
  const shared = (userB.skills || []).filter((s) => aSkills.has(s.name)).length;
  const skillScore = Math.min(40, shared * 15);
  const repScore = (userB.reputation ?? 0) > 60 ? 20 : 10;
  return Math.round(levelScore + skillScore + repScore);
}
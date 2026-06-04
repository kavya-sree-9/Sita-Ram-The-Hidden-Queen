export type RoleName =
  | "Rama" | "Hanuman" | "Lakshmana" | "Scout" | "Warrior"
  | "Ravana" | "Sita" | "Maricha" | "Indrajit" | "ShapeShifter" | "DemonGuard";

export type TeamName = "RAMA" | "LANKA";

const ROLE_CONFIGS: Record<number, RoleName[]> = {
  6: [
    "Rama", "Hanuman", "Scout",
    "Ravana", "Sita", "Maricha",
  ],
  10: [
    "Rama", "Hanuman", "Lakshmana", "Scout", "Warrior",
    "Ravana", "Sita", "Maricha", "Indrajit", "ShapeShifter",
  ],
  20: [
    "Rama", "Hanuman", "Lakshmana", "Scout", "Scout", "Scout", "Warrior", "Warrior", "Warrior", "Warrior",
    "Ravana", "Sita", "Maricha", "Indrajit", "ShapeShifter", "ShapeShifter", "ShapeShifter", "ShapeShifter", "ShapeShifter", "ShapeShifter",
  ],
  40: [
    "Rama", "Hanuman", "Lakshmana", "Scout", "Scout", "Scout", "Scout", "Scout", "Warrior", "Warrior",
    "Warrior", "Warrior", "Warrior", "Warrior", "Scout", "Warrior", "Scout", "Warrior", "Scout", "Warrior",
    "Ravana", "Sita", "Maricha", "Indrajit", "ShapeShifter", "ShapeShifter", "ShapeShifter", "ShapeShifter",
    "ShapeShifter", "ShapeShifter", "ShapeShifter", "ShapeShifter", "DemonGuard", "DemonGuard", "DemonGuard",
    "DemonGuard", "DemonGuard", "ShapeShifter", "ShapeShifter", "ShapeShifter",
  ],
  50: [
    "Rama", "Hanuman", "Lakshmana", "Scout", "Scout", "Scout", "Scout", "Scout", "Scout", "Warrior",
    "Warrior", "Warrior", "Warrior", "Warrior", "Warrior", "Scout", "Warrior", "Scout", "Warrior", "Scout",
    "Warrior", "Scout", "Warrior", "Scout", "Warrior",
    "Ravana", "Sita", "Maricha", "Indrajit", "ShapeShifter", "ShapeShifter", "ShapeShifter", "ShapeShifter",
    "ShapeShifter", "ShapeShifter", "ShapeShifter", "ShapeShifter", "DemonGuard", "DemonGuard", "DemonGuard",
    "DemonGuard", "DemonGuard", "DemonGuard", "ShapeShifter", "ShapeShifter", "ShapeShifter", "ShapeShifter",
    "ShapeShifter", "ShapeShifter", "ShapeShifter",
  ],
};

const RAMA_ROLES: RoleName[] = ["Rama", "Hanuman", "Lakshmana", "Scout", "Warrior"];

export function getTeam(role: RoleName): TeamName {
  return RAMA_ROLES.includes(role) ? "RAMA" : "LANKA";
}

export function getRolesForSize(size: number): RoleName[] {
  const configs = Object.keys(ROLE_CONFIGS).map(Number).sort((a, b) => a - b);
  for (const config of configs) {
    if (size <= config) return [...ROLE_CONFIGS[config]!];
  }
  return [...ROLE_CONFIGS[50]!];
}

export function shuffleArray<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

export function getRoleAbility(role: RoleName): string {
  const abilities: Record<RoleName, string> = {
    Rama: "Divine Vision — Reveal one real clue",
    Hanuman: "Investigation — Investigate 2 players",
    Lakshmana: "Truth Shield — Protect one investigation",
    Scout: "Analyst — Analyze clues and discuss",
    Warrior: "Protector — Support Team Rama",
    Ravana: "Shadow Mask — Hide one real clue",
    Sita: "Prayer — Generate one real clue",
    Maricha: "Fake Clue — Create one false clue",
    Indrajit: "False Investigation — Alter one investigation result",
    ShapeShifter: "Decoy — Pretend to be Sita",
    DemonGuard: "Investigation Block — Block one investigation",
  };
  return abilities[role];
}

export function getDefaultUses(role: RoleName): number {
  const uses: Record<RoleName, number> = {
    Rama: 1,
    Hanuman: 2,
    Lakshmana: 1,
    Scout: 0,
    Warrior: 0,
    Ravana: 1,
    Sita: 1,
    Maricha: 1,
    Indrajit: 1,
    ShapeShifter: 0,
    DemonGuard: 1,
  };
  return uses[role];
}

export function generateSitaClue(playerNumber: number): string {
  const clues = [
    `Sita's player number is ${playerNumber % 2 === 0 ? "even" : "odd"}.`,
    `Sita's player number is ${playerNumber > 10 ? "above 10" : "10 or below"}.`,
    `Sita joined after player ${Math.max(1, playerNumber - 3)}.`,
    `Sita's player number is greater than ${Math.max(1, playerNumber - 2)}.`,
  ];
  return clues[Math.floor(Math.random() * clues.length)]!;
}

export function generateFakeClue(sitaPlayerNumber: number): string {
  const wrongNumber = sitaPlayerNumber % 2 === 0 ? sitaPlayerNumber + 1 : sitaPlayerNumber - 1;
  const fakes = [
    `Sita's player number is below ${Math.max(1, sitaPlayerNumber - 5)}.`,
    `Sita's player number is ${wrongNumber > 0 ? "odd" : "even"}.`,
    `Sita joined before player ${Math.min(100, sitaPlayerNumber + 5)}.`,
  ];
  return fakes[Math.floor(Math.random() * fakes.length)]!;
}

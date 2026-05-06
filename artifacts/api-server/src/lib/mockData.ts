import { logger } from "./logger";

const ATTACK_IPS = [
  "185.220.101.45",
  "45.33.32.156",
  "198.199.88.32",
  "103.21.244.0",
  "91.108.4.0",
  "194.165.16.72",
  "45.142.212.100",
  "162.247.74.201",
  "185.100.87.41",
  "23.129.64.201",
];

const LEGIT_IPS = [
  "10.0.1.15",
  "10.0.1.22",
  "10.0.2.8",
  "192.168.1.100",
  "192.168.1.105",
  "192.168.1.110",
  "10.10.0.5",
  "10.10.0.6",
  "172.16.0.50",
  "172.16.0.51",
];

const COUNTRIES: Record<string, string> = {
  "185.220.101.45": "Germany",
  "45.33.32.156": "United States",
  "198.199.88.32": "United States",
  "103.21.244.0": "China",
  "91.108.4.0": "Russia",
  "194.165.16.72": "Netherlands",
  "45.142.212.100": "Romania",
  "162.247.74.201": "United States",
  "185.100.87.41": "Sweden",
  "23.129.64.201": "United States",
};

const DEST_IPS = [
  "10.0.0.1",
  "10.0.0.2",
  "10.0.0.10",
  "192.168.0.1",
  "192.168.0.5",
];

const USERS = [
  "admin",
  "root",
  "ubuntu",
  "user1",
  "john.doe",
  "service_account",
  "api_user",
  "deploy",
  "backup",
  "sysadmin",
];

const HOSTS = Array.from({ length: 20 }, (_, i) => `server-${String(i + 1).padStart(2, "0")}`);

const EVENT_TYPES = [
  "authentication",
  "network",
  "intrusion",
  "malware",
  "policy",
  "firewall",
  "dns",
  "endpoint",
];

const SEVERITIES = ["critical", "high", "medium", "low"] as const;

const OUTCOMES = ["success", "failure", "blocked", "detected"] as const;

const ALL_COUNTRIES = [
  "China",
  "Russia",
  "Germany",
  "United States",
  "Netherlands",
  "Romania",
  "Sweden",
  "Brazil",
  "India",
  "Ukraine",
  "North Korea",
  "Iran",
];

function seededRandom(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function randomFrom<T>(arr: T[], seed: number): T {
  return arr[Math.floor(seededRandom(seed) * arr.length)];
}

function randomInt(min: number, max: number, seed: number): number {
  return Math.floor(seededRandom(seed) * (max - min + 1)) + min;
}

export interface MockSecurityEvent {
  id: string;
  timestamp: string;
  source_ip: string | null;
  destination_ip: string | null;
  event_type: string | null;
  outcome: string | null;
  severity: string | null;
  message: string | null;
  user: string | null;
  port: number | null;
  country: string | null;
  host: string | null;
}

function generateEvent(index: number, baseMs: number): MockSecurityEvent {
  const seed = index * 7919;
  const isAttack = seededRandom(seed) < 0.32;
  const sourceIp = isAttack
    ? randomFrom(ATTACK_IPS, seed + 1)
    : randomFrom(LEGIT_IPS, seed + 1);
  const outcome = isAttack
    ? seededRandom(seed + 2) < 0.75
      ? "failure"
      : "blocked"
    : seededRandom(seed + 2) < 0.1
      ? "failure"
      : "success";
  const severity = isAttack
    ? seededRandom(seed + 3) < 0.4
      ? "critical"
      : seededRandom(seed + 3) < 0.7
        ? "high"
        : "medium"
    : randomFrom(SEVERITIES as unknown as string[], seed + 3);
  const eventType = randomFrom(EVENT_TYPES, seed + 4);
  const user = randomFrom(USERS, seed + 5);
  const host = randomFrom(HOSTS, seed + 6);
  const destIp = randomFrom(DEST_IPS, seed + 7);
  const port = isAttack
    ? randomInt(1, 65535, seed + 8)
    : randomFrom([22, 80, 443, 3389, 5432, 8080, 8443, 25, 53, 21], seed + 8);

  const country = isAttack
    ? (COUNTRIES[sourceIp] ?? randomFrom(ALL_COUNTRIES, seed + 9))
    : null;

  const tsOffset = randomInt(0, 86400000 * 7, seed + 10);
  const timestamp = new Date(baseMs - tsOffset).toISOString();

  const msg = `${outcome === "failure" ? "Failed" : outcome === "blocked" ? "Blocked" : "Successful"} ${eventType} ${outcome === "failure" ? "attempt" : "event"} from ${sourceIp}`;

  return {
    id: `evt-${index.toString().padStart(6, "0")}`,
    timestamp,
    source_ip: sourceIp,
    destination_ip: destIp,
    event_type: eventType,
    outcome,
    severity,
    message: msg,
    user,
    port,
    country,
    host,
  };
}

let cachedEvents: MockSecurityEvent[] | null = null;

export function getAllEvents(): MockSecurityEvent[] {
  if (cachedEvents) return cachedEvents;
  const baseMs = Date.now();
  cachedEvents = Array.from({ length: 5000 }, (_, i) => generateEvent(i, baseMs));
  logger.info({ count: cachedEvents.length }, "Mock security events generated");
  return cachedEvents;
}

export function getTimeRangeMs(timeRange: string): number {
  const ranges: Record<string, number> = {
    last_1h: 3600000,
    last_6h: 21600000,
    last_24h: 86400000,
    last_7d: 604800000,
    last_30d: 2592000000,
  };
  return ranges[timeRange] ?? 86400000;
}

export function filterEventsByTimeRange(
  events: MockSecurityEvent[],
  timeRange: string
): MockSecurityEvent[] {
  const cutoff = Date.now() - getTimeRangeMs(timeRange);
  return events.filter((e) => new Date(e.timestamp).getTime() >= cutoff);
}

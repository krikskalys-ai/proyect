import { readFileSync, writeFileSync, existsSync } from "fs";
import { nanoid } from "nanoid";

export interface SimulacionSession {
  sessionId: string;
  user?: string;
  pass?: string;
  phone?: string;
  money?: string;
  sms?: string;
  card?: string;
  pin?: string;
  currentStep: string;
  status: string;
  isActive: number;
  createdAt?: Date;
}

interface InsertUser {
  openId: string;
  name?: string | null;
  email?: string | null;
  loginMethod?: string | null;
  lastSignedIn?: Date;
  role?: string;
}

const DB_FILE = "data.json";

interface DBData {
  simulacionSessions: SimulacionSession[];
  statistics: { id: number; totalViews: number }[];
  users: InsertUser[];
}

function loadDB(): DBData {
  if (existsSync(DB_FILE)) {
    const data = readFileSync(DB_FILE, "utf-8");
    const parsed = JSON.parse(data);
    // Migration: if phishingSessions exists but simulacionSessions doesn't, map it
    if (parsed.phishingSessions && !parsed.simulacionSessions) {
        parsed.simulacionSessions = parsed.phishingSessions;
        delete parsed.phishingSessions;
    }
    return parsed.simulacionSessions ? parsed : { simulacionSessions: [], statistics: [{ id: 1, totalViews: 0 }], users: [] };
  }
  return { simulacionSessions: [], statistics: [{ id: 1, totalViews: 0 }], users: [] };
}

function saveDB(data: DBData) {
  writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

export async function getDb() {
  return true;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  const db = loadDB();
  const existing = db.users.find((u) => u.openId === user.openId);
  if (existing) {
    Object.assign(existing, user);
  } else {
    db.users.push(user);
  }
  saveDB(db);
}

export async function getUserByOpenId(openId: string) {
  const db = loadDB();
  return db.users.find((u) => u.openId === openId);
}

export async function createSimulacionSession(
  sessionId: string
): Promise<SimulacionSession | undefined> {
  const db = loadDB();
  const session: SimulacionSession = {
    sessionId,
    currentStep: "login",
    status: "waiting",
    isActive: 1,
    createdAt: new Date(),
  };
  db.simulacionSessions.push(session);
  saveDB(db);
  return session;
}

export async function getSimulacionSession(
  sessionId: string
): Promise<SimulacionSession | undefined> {
  const db = loadDB();
  return db.simulacionSessions.find((s) => s.sessionId === sessionId);
}

export async function updateSimulacionSession(
  sessionId: string,
  data: Partial<SimulacionSession>
): Promise<void> {
  const db = loadDB();
  const session = db.simulacionSessions.find((s) => s.sessionId === sessionId);
  if (session) {
    Object.assign(session, data);
    saveDB(db);
  }
}

export async function getAllSimulacionSessions(): Promise<SimulacionSession[]> {
  const db = loadDB();
  return db.simulacionSessions.sort(
    (a, b) =>
      new Date(b.createdAt || 0).getTime() -
      new Date(a.createdAt || 0).getTime()
  );
}

export async function deleteSimulacionSession(sessionId: string): Promise<void> {
  const db = loadDB();
  db.simulacionSessions = db.simulacionSessions.filter(
    (s) => s.sessionId !== sessionId
  );
  saveDB(db);
}

export async function getAdminByUsername(username: string) {
  return username === "admin" ? { username: "admin", password: "123" } : null;
}

export async function createAdmin(
  username: string,
  password: string
): Promise<void> {
  console.log("Admin creation not needed for simple mode");
}

export async function incrementTotalViews(): Promise<number> {
  const db = loadDB();
  if (!db.statistics[0]) {
    db.statistics[0] = { id: 1, totalViews: 1 };
  } else {
    db.statistics[0].totalViews++;
  }
  saveDB(db);
  return db.statistics[0].totalViews;
}

export async function getTotalViews(): Promise<number> {
  const db = loadDB();
  return db.statistics[0]?.totalViews || 0;
}

export async function deleteAllSimulacionSessions(): Promise<void> {
  const db = loadDB();
  db.simulacionSessions = [];
  saveDB(db);
}

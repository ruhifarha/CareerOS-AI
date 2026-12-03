import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createDemoWorkspace, SAMPLE_OPPORTUNITIES } from '../src/data/demoData.ts';
import type {
  AuthSession,
  Opportunity,
  StudentProfile,
  StudentWorkspace,
} from '../src/types/career.ts';

interface AccountRecord {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

interface DatabaseSchema {
  accounts: Record<string, AccountRecord>;
  workspaces: Record<string, StudentWorkspace>;
  opportunities: Opportunity[];
}

const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DATA_DIR = IS_SERVERLESS
  ? path.join(os.tmpdir(), 'careeros-data')
  : path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'careeros-db.json');

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto
        .createHash('sha256')
        .update(
          process.env.GEMINI_API_KEY ||
            process.env.VERCEL_PROJECT_ID ||
            'careeros-demo-session-fallback-key-v1'
        )
        .digest('hex');

let memoryDbCache: DatabaseSchema | null = null;

function ensureDbDir(): boolean {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    return true;
  } catch {
    return false;
  }
}

function createInitialDb(): DatabaseSchema {
  return {
    accounts: {},
    workspaces: {
      'demo-student': createDemoWorkspace(),
    },
    opportunities: SAMPLE_OPPORTUNITIES,
  };
}

function normalizeDb(parsed: Partial<DatabaseSchema>): DatabaseSchema {
  const workspaces = parsed.workspaces ?? {};
  if (!workspaces['demo-student']) {
    workspaces['demo-student'] = createDemoWorkspace();
  } else if (!Array.isArray(workspaces['demo-student'].applications)) {
    workspaces['demo-student'].applications = createDemoWorkspace().applications;
  }
  return {
    accounts: parsed.accounts ?? {},
    workspaces,
    opportunities:
      Array.isArray(parsed.opportunities) && parsed.opportunities.length > 0
        ? parsed.opportunities
        : SAMPLE_OPPORTUNITIES,
  };
}

function loadDb(): DatabaseSchema {
  if (memoryDbCache) {
    return normalizeDb(memoryDbCache);
  }
  const canUseDisk = ensureDbDir();
  if (!canUseDisk || !fs.existsSync(DB_FILE)) {
    const initial = createInitialDb();
    memoryDbCache = initial;
    if (canUseDisk) {
      saveDb(initial);
    }
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    const normalized = normalizeDb(parsed);
    memoryDbCache = normalized;
    return normalized;
  } catch {
    const fallback = createInitialDb();
    memoryDbCache = fallback;
    saveDb(fallback);
    return fallback;
  }
}

function saveDb(db: DatabaseSchema): void {
  memoryDbCache = db;
  if (!ensureDbDir()) return;
  try {
    const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
    fs.renameSync(tmpFile, DB_FILE);
  } catch {
    // Keep memoryDbCache intact even on read-only filesystems
  }
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const actualHash = crypto.scryptSync(password, salt, 64);
  const expectedBuffer = Buffer.from(expectedHash, 'hex');
  if (actualHash.length !== expectedBuffer.length) {
    return false;
  }
  return crypto.timingSafeEqual(actualHash, expectedBuffer);
}

export function createSessionToken(payload: {
  userId: string;
  email: string;
  name: string;
  isDemo: boolean;
}): string {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 7;
  const data = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifySessionToken(token: string): AuthSession | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [data, sig] = parts;
    const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as {
      userId: string;
      email: string;
      name: string;
      isDemo: boolean;
      exp: number;
    };
    if (!parsed.exp || Date.now() > parsed.exp || !parsed.userId) {
      return null;
    }
    return {
      token,
      userId: parsed.userId,
      email: parsed.email,
      name: parsed.name,
      isDemo: Boolean(parsed.isDemo),
    };
  } catch {
    return null;
  }
}

export function createDemoSession(): { session: AuthSession; workspace: StudentWorkspace } {
  const db = loadDb();
  const demoWorkspace = db.workspaces['demo-student'] ?? createDemoWorkspace();
  if (!db.workspaces['demo-student']) {
    db.workspaces['demo-student'] = demoWorkspace;
    saveDb(db);
  }
  const token = createSessionToken({
    userId: 'demo-student',
    email: demoWorkspace.profile.email,
    name: demoWorkspace.profile.name,
    isDemo: true,
  });
  return {
    session: {
      token,
      userId: 'demo-student',
      email: demoWorkspace.profile.email,
      name: demoWorkspace.profile.name,
      isDemo: true,
    },
    workspace: demoWorkspace,
  };
}

export function registerStudent(input: {
  name: string;
  email: string;
  password: string;
  college?: string;
  degree?: string;
  branch?: string;
  year?: string;
}): { session: AuthSession; workspace: StudentWorkspace } {
  const db = loadDb();
  const normalizedEmail = input.email.trim().toLowerCase();
  if (db.accounts[normalizedEmail]) {
    throw new Error('ACCOUNT_EXISTS');
  }
  const userId = `stu-${crypto.randomUUID()}`;
  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(input.password, salt);
  const cleanName = input.name.trim();

  db.accounts[normalizedEmail] = {
    id: userId,
    email: normalizedEmail,
    name: cleanName,
    passwordHash,
    salt,
    createdAt: new Date().toISOString(),
  };

  const initialProfile: StudentProfile = {
    id: userId,
    name: cleanName,
    email: normalizedEmail,
    college: input.college?.trim() || '',
    degree: input.degree?.trim() || 'B.Tech',
    branch: input.branch?.trim() || 'Computer Science',
    year: input.year?.trim() || 'Final Year',
    technicalSkills: [],
    softSkills: [],
    interests: [],
    careerGoals: '',
    weeklyHoursAvailable: 12,
    isDemo: false,
    updatedAt: new Date().toISOString(),
  };

  const workspace: StudentWorkspace = {
    profile: initialProfile,
    assessmentAnswers: {},
    recommendations: [],
    selectedCareer: '',
    roadmap: null,
    skillGap: null,
    learningPlan: null,
    projects: [],
    applications: [],
    agentMessages: [
      {
        id: `msg-${crypto.randomUUID()}`,
        role: 'assistant',
        content: `Welcome to CareerOS, ${cleanName}. Complete your student profile and the 10-question Career Discovery assessment, or ask me directly about career paths, missing skills, or internship prep.`,
        timestamp: new Date().toISOString(),
      },
    ],
  };

  db.workspaces[userId] = workspace;
  saveDb(db);

  const token = createSessionToken({
    userId,
    email: normalizedEmail,
    name: cleanName,
    isDemo: false,
  });

  return {
    session: {
      token,
      userId,
      email: normalizedEmail,
      name: cleanName,
      isDemo: false,
    },
    workspace,
  };
}

export function loginStudent(input: {
  email: string;
  password: string;
}): { session: AuthSession; workspace: StudentWorkspace } {
  const db = loadDb();
  const normalizedEmail = input.email.trim().toLowerCase();
  const account = db.accounts[normalizedEmail];
  if (!account || !verifyPassword(input.password, account.salt, account.passwordHash)) {
    throw new Error('INVALID_CREDENTIALS');
  }
  const workspace = db.workspaces[account.id];
  if (!workspace) {
    throw new Error('WORKSPACE_NOT_FOUND');
  }
  const token = createSessionToken({
    userId: account.id,
    email: account.email,
    name: workspace.profile.name,
    isDemo: false,
  });
  return {
    session: {
      token,
      userId: account.id,
      email: account.email,
      name: workspace.profile.name,
      isDemo: false,
    },
    workspace,
  };
}

export function getWorkspace(userId: string): StudentWorkspace {
  const db = loadDb();
  const existing = db.workspaces[userId];
  if (!existing) {
    throw new Error('WORKSPACE_NOT_FOUND');
  }
  return existing;
}

export function saveWorkspace(userId: string, updater: (current: StudentWorkspace) => StudentWorkspace): StudentWorkspace {
  const db = loadDb();
  const current = db.workspaces[userId];
  if (!current) {
    throw new Error('WORKSPACE_NOT_FOUND');
  }
  const updated = updater(current);
  db.workspaces[userId] = updated;
  saveDb(db);
  return updated;
}

export function resetDemoWorkspace(): StudentWorkspace {
  const db = loadDb();
  const fresh = createDemoWorkspace();
  db.workspaces['demo-student'] = fresh;
  saveDb(db);
  return fresh;
}

export function getOpportunities(): Opportunity[] {
  const db = loadDb();
  return db.opportunities;
}

export function addVerifiedOpportunity(input: {
  title: string;
  category: Opportunity['category'];
  organizer: string;
  eligibility: string;
  deadline: string;
  applicationUrl: string;
  addedBy: string;
}): Opportunity[] {
  const db = loadDb();
  const newOpp: Opportunity = {
    id: `opp-${crypto.randomUUID()}`,
    title: input.title,
    category: input.category,
    organizer: input.organizer,
    eligibility: input.eligibility,
    deadline: input.deadline,
    applicationUrl: input.applicationUrl,
    isSample: false,
    saved: true,
    addedBy: input.addedBy,
  };
  db.opportunities = [newOpp, ...db.opportunities];
  saveDb(db);
  return db.opportunities;
}

export function toggleOpportunitySaved(opportunityId: string): Opportunity[] {
  const db = loadDb();
  db.opportunities = db.opportunities.map((opp) =>
    opp.id === opportunityId ? { ...opp, saved: !opp.saved } : opp
  );
  saveDb(db);
  return db.opportunities;
}

export function deleteOpportunity(opportunityId: string): Opportunity[] {
  const db = loadDb();
  db.opportunities = db.opportunities.filter((opp) => opp.id !== opportunityId);
  saveDb(db);
  return db.opportunities;
}

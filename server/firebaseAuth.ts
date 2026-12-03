import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

interface FirebaseConfigFile {
  projectId?: string;
}

const require = createRequire(import.meta.url);

function getFirebaseProjectId(): string | null {
  if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_PROJECT_ID.trim().length > 0) {
    return process.env.FIREBASE_PROJECT_ID.trim();
  }
  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  try {
    let parsed: FirebaseConfigFile | null = null;
    if (fs.existsSync(configPath)) {
      parsed = JSON.parse(fs.readFileSync(configPath, 'utf8')) as FirebaseConfigFile;
    } else {
      parsed = require('../firebase-applet-config.json') as FirebaseConfigFile;
    }
    if (
      parsed?.projectId &&
      parsed.projectId !== 'remixed-project-id' &&
      parsed.projectId.trim().length > 0
    ) {
      return parsed.projectId.trim();
    }
    return null;
  } catch {
    return null;
  }
}

function getFirebaseAdminAuth() {
  const projectId = getFirebaseProjectId();
  if (!projectId) {
    return null;
  }
  const app = getApps().length ? getApp() : initializeApp({ projectId });
  return getAuth(app);
}

export async function verifyFirebaseBearerToken(token: string): Promise<{
  uid: string;
  email: string;
  name: string;
} | null> {
  const adminAuth = getFirebaseAdminAuth();
  if (!adminAuth) {
    return null;
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    return {
      uid: decoded.uid,
      email: decoded.email || '',
      name: typeof decoded.name === 'string' ? decoded.name : decoded.email || 'Student',
    };
  } catch {
    return null;
  }
}

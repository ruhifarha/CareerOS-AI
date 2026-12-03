import 'dotenv/config';
import crypto from 'node:crypto';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { verifyFirebaseBearerToken } from './firebaseAuth.ts';
import {
  generateCareerRecommendations,
  generateCareerRoadmap,
  generateLearningPlan,
  generateProjectRecommendations,
  generateSkillGapAnalysis,
  runCareerAgentChat,
} from './gemini.ts';
import {
  addVerifiedOpportunity,
  createDemoSession,
  deleteOpportunity,
  getOpportunities,
  getWorkspace,
  resetDemoWorkspace,
  saveWorkspace,
  toggleOpportunitySaved,
  verifySessionToken,
} from './store.ts';
import type {
  ApplicationRecord,
  ApplicationStatus,
  AuthSession,
  CareerRoadmap,
  LearningPlan,
  Opportunity,
  ProjectRecommendation,
  SkillGapAnalysis,
  StudentProfile,
  StudentWorkspace,
} from '../src/types/career.ts';

interface AuthenticatedRequest extends Request {
  session?: AuthSession;
}

async function resolveSession(req: Request): Promise<AuthSession | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;

  // 1. Check Firebase ID token first (works for all Firebase-authenticated students)
  const firebaseUser = await verifyFirebaseBearerToken(token);
  if (firebaseUser) {
    return {
      token,
      userId: firebaseUser.uid,
      email: firebaseUser.email,
      name: firebaseUser.name,
      isDemo: false,
    };
  }

  // 2. Fallback to signed Demo Preview Workspace token
  const demoSession = verifySessionToken(token);
  if (demoSession && demoSession.isDemo) {
    return demoSession;
  }

  return null;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  resolveSession(req)
    .then((session) => {
      if (!session) {
        res
          .status(401)
          .json({ error: 'Authentication required. Please sign in or start the demo workspace.' });
        return;
      }
      req.session = session;
      next();
    })
    .catch(() => {
      res.status(401).json({ error: 'Invalid authentication token.' });
    });
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function sanitizeStringArray(arr: unknown, maxItems = 25, maxLen = 60): string[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().slice(0, maxLen))
    .filter((item) => item.length > 0)
    .slice(0, maxItems);
}

function sanitizeProfileFromBody(
  raw: Partial<StudentProfile> | undefined,
  session: AuthSession
): StudentProfile {
  return {
    id: session.userId,
    name:
      typeof raw?.name === 'string' && raw.name.trim().length > 0
        ? raw.name.trim().slice(0, 80)
        : session.name,
    email:
      typeof raw?.email === 'string' && raw.email.trim().length > 0
        ? raw.email.trim().slice(0, 120)
        : session.email,
    college: typeof raw?.college === 'string' ? raw.college.trim().slice(0, 120) : '',
    degree: typeof raw?.degree === 'string' ? raw.degree.trim().slice(0, 60) : 'B.Tech',
    branch: typeof raw?.branch === 'string' ? raw.branch.trim().slice(0, 80) : 'Computer Science',
    year: typeof raw?.year === 'string' ? raw.year.trim().slice(0, 40) : 'Final Year',
    technicalSkills: sanitizeStringArray(raw?.technicalSkills, 30, 80),
    softSkills: sanitizeStringArray(raw?.softSkills, 30, 80),
    interests: sanitizeStringArray(raw?.interests, 30, 80),
    careerGoals: typeof raw?.careerGoals === 'string' ? raw.careerGoals.trim().slice(0, 1000) : '',
    weeklyHoursAvailable:
      typeof raw?.weeklyHoursAvailable === 'number' && Number.isFinite(raw.weeklyHoursAvailable)
        ? Math.max(1, Math.min(80, Math.round(raw.weeklyHoursAvailable)))
        : 12,
    isDemo: session.isDemo,
    updatedAt: new Date().toISOString(),
  };
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('GEMINI_API_KEY is not configured')) {
    return { status: 503, message: raw };
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API key permission error. Please verify your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Gemini API quota limit reached. Please retry shortly or check your API quota.',
    };
  }
  if (raw.includes('NOT_FOUND') || raw.includes('404')) {
    return {
      status: 404,
      message: 'Configured Gemini model was not found or is unavailable.',
    };
  }
  if (raw.includes('UNAVAILABLE') || raw.includes('503')) {
    return {
      status: 503,
      message: 'Gemini AI is currently experiencing high demand. Please retry in a few moments.',
    };
  }
  return { status: 500, message: raw || 'Failed to process AI request.' };
}

export function createApiApp(): express.Express {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'CareerOS' });
  });

  // Instant Demo Preview session endpoint for judges/visitors without an account
  app.post('/api/auth/demo', (_req, res) => {
    const result = createDemoSession();
    const opportunities = getOpportunities();
    res.json({ ...result, opportunities });
  });

  // Demo workspace endpoints
  app.get('/api/workspace', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.session!.isDemo) {
      res.status(400).json({ error: 'Authenticated students load workspace from Cloud Firestore.' });
      return;
    }
    try {
      const workspace = getWorkspace(req.session!.userId);
      const opportunities = getOpportunities();
      res.json({ workspace, opportunities });
    } catch {
      res.status(404).json({ error: 'Workspace not found.' });
    }
  });

  app.post('/api/workspace/reset-demo', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.session!.isDemo) {
      res.status(403).json({ error: 'Reset is only available for the demo workspace.' });
      return;
    }
    const workspace = resetDemoWorkspace();
    res.json({ workspace });
  });

  app.put('/api/workspace/profile', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.session!.isDemo) {
      res.status(400).json({ error: 'Authenticated students persist profiles in Cloud Firestore.' });
      return;
    }
    const body = req.body as Partial<StudentProfile>;
    if (typeof body.name !== 'string' || body.name.trim().length < 2) {
      res.status(400).json({ error: 'Student name must be at least 2 characters.' });
      return;
    }
    if (typeof body.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }

    const updated = saveWorkspace(req.session!.userId, (current) => ({
      ...current,
      profile: {
        ...current.profile,
        name: body.name!.trim().slice(0, 80),
        email: body.email!.trim().slice(0, 120),
        college: typeof body.college === 'string' ? body.college.trim().slice(0, 120) : current.profile.college,
        degree: typeof body.degree === 'string' ? body.degree.trim().slice(0, 60) : current.profile.degree,
        branch: typeof body.branch === 'string' ? body.branch.trim().slice(0, 80) : current.profile.branch,
        year: typeof body.year === 'string' ? body.year.trim().slice(0, 40) : current.profile.year,
        technicalSkills: sanitizeStringArray(body.technicalSkills),
        softSkills: sanitizeStringArray(body.softSkills),
        interests: sanitizeStringArray(body.interests),
        careerGoals:
          typeof body.careerGoals === 'string'
            ? body.careerGoals.trim().slice(0, 800)
            : current.profile.careerGoals,
        weeklyHoursAvailable:
          typeof body.weeklyHoursAvailable === 'number' &&
          Number.isFinite(body.weeklyHoursAvailable)
            ? Math.max(2, Math.min(60, Math.round(body.weeklyHoursAvailable)))
            : current.profile.weeklyHoursAvailable,
        updatedAt: new Date().toISOString(),
      },
    }));

    res.json({ workspace: updated });
  });

  app.post('/api/workspace/select-career', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.session!.isDemo) {
      res.status(400).json({ error: 'Authenticated students persist career selection in Cloud Firestore.' });
      return;
    }
    const { careerTitle } = req.body ?? {};
    if (typeof careerTitle !== 'string' || careerTitle.trim().length < 2) {
      res.status(400).json({ error: 'Career title is required.' });
      return;
    }
    const updated = saveWorkspace(req.session!.userId, (current) => ({
      ...current,
      selectedCareer: careerTitle.trim().slice(0, 100),
    }));
    res.json({ workspace: updated });
  });

  app.put('/api/workspace/roadmap', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.session!.isDemo) {
      res.status(400).json({ error: 'Authenticated students persist roadmaps in Cloud Firestore.' });
      return;
    }
    const { roadmap } = req.body as { roadmap?: CareerRoadmap };
    if (!roadmap || !Array.isArray(roadmap.stages)) {
      res.status(400).json({ error: 'Valid roadmap payload is required.' });
      return;
    }
    const updated = saveWorkspace(req.session!.userId, (current) => ({
      ...current,
      roadmap,
    }));
    res.json({ workspace: updated });
  });

  app.put('/api/workspace/learning', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.session!.isDemo) {
      res.status(400).json({ error: 'Authenticated students persist learning plans in Cloud Firestore.' });
      return;
    }
    const { learningPlan } = req.body as { learningPlan?: LearningPlan };
    if (!learningPlan || !Array.isArray(learningPlan.resources)) {
      res.status(400).json({ error: 'Valid learning plan payload is required.' });
      return;
    }
    const updated = saveWorkspace(req.session!.userId, (current) => ({
      ...current,
      learningPlan,
    }));
    res.json({ workspace: updated });
  });

  app.put('/api/workspace/projects', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.session!.isDemo) {
      res.status(400).json({ error: 'Authenticated students persist projects in Cloud Firestore.' });
      return;
    }
    const { projects } = req.body as { projects?: ProjectRecommendation[] };
    if (!Array.isArray(projects)) {
      res.status(400).json({ error: 'Valid projects array is required.' });
      return;
    }
    const updated = saveWorkspace(req.session!.userId, (current) => ({
      ...current,
      projects,
    }));
    res.json({ workspace: updated });
  });

  app.put('/api/workspace/applications', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.session!.isDemo) {
      res.status(400).json({ error: 'Authenticated students persist applications in Cloud Firestore.' });
      return;
    }
    const raw = req.body?.application as Partial<ApplicationRecord> | undefined;
    const validStatuses: ApplicationStatus[] = ['Planned', 'Applied', 'Interviewing', 'Offer', 'Rejected'];
    if (
      !raw ||
      typeof raw.opportunityId !== 'string' ||
      !raw.opportunityId.trim() ||
      typeof raw.opportunityTitle !== 'string' ||
      !raw.opportunityTitle.trim() ||
      !raw.status ||
      !validStatuses.includes(raw.status)
    ) {
      res.status(400).json({ error: 'Valid application record and status are required.' });
      return;
    }

    const cleanApp: ApplicationRecord = {
      id: raw.id || `app-${raw.opportunityId.trim().slice(0, 60)}`,
      opportunityId: raw.opportunityId.trim().slice(0, 128),
      opportunityTitle: raw.opportunityTitle.trim().slice(0, 140),
      organizer: typeof raw.organizer === 'string' ? raw.organizer.trim().slice(0, 120) : 'Organizer',
      category:
        raw.category === 'Hackathon' ||
        raw.category === 'Internship' ||
        raw.category === 'Workshop' ||
        raw.category === 'Competition'
          ? raw.category
          : 'Internship',
      status: raw.status,
      notes: typeof raw.notes === 'string' ? raw.notes.trim().slice(0, 1000) : '',
      appliedDate: typeof raw.appliedDate === 'string' ? raw.appliedDate.trim().slice(0, 40) : '',
      applicationUrl:
        typeof raw.applicationUrl === 'string' && isValidHttpUrl(raw.applicationUrl.trim())
          ? raw.applicationUrl.trim().slice(0, 350)
          : 'https://example.org',
      updatedAt: new Date().toISOString(),
    };

    const updated = saveWorkspace(req.session!.userId, (current) => {
      const existingList = Array.isArray(current.applications) ? current.applications : [];
      const filtered = existingList.filter((a) => a.opportunityId !== cleanApp.opportunityId);
      return {
        ...current,
        applications: [cleanApp, ...filtered],
      };
    });
    res.json({ workspace: updated });
  });

  app.delete(
    '/api/workspace/applications/:opportunityId',
    requireAuth,
    (req: AuthenticatedRequest, res) => {
      if (!req.session!.isDemo) {
        res.status(400).json({ error: 'Authenticated students persist applications in Cloud Firestore.' });
        return;
      }
      const oppId = req.params.opportunityId;
      const updated = saveWorkspace(req.session!.userId, (current) => ({
        ...current,
        applications: (current.applications ?? []).filter((a) => a.opportunityId !== oppId),
      }));
      res.json({ workspace: updated });
    }
  );

  // Demo Opportunities endpoints
  app.get('/api/opportunities', (_req, res) => {
    res.json({ opportunities: getOpportunities() });
  });

  app.post('/api/opportunities', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.session!.isDemo) {
      res.status(400).json({ error: 'Authenticated students persist opportunities in Cloud Firestore.' });
      return;
    }
    const { title, category, organizer, eligibility, deadline, applicationUrl } = req.body ?? {};
    if (typeof title !== 'string' || title.trim().length < 3) {
      res.status(400).json({ error: 'Opportunity title must be at least 3 characters.' });
      return;
    }
    const validCategories: Opportunity['category'][] = [
      'Hackathon',
      'Internship',
      'Workshop',
      'Competition',
    ];
    if (!validCategories.includes(category)) {
      res.status(400).json({ error: 'Invalid opportunity category.' });
      return;
    }
    if (typeof organizer !== 'string' || organizer.trim().length < 2) {
      res.status(400).json({ error: 'Organizer name is required.' });
      return;
    }
    if (typeof eligibility !== 'string' || eligibility.trim().length < 3) {
      res.status(400).json({ error: 'Eligibility details are required.' });
      return;
    }
    if (typeof deadline !== 'string' || deadline.trim().length < 4) {
      res.status(400).json({ error: 'Deadline is required.' });
      return;
    }
    if (typeof applicationUrl !== 'string' || !isValidHttpUrl(applicationUrl.trim())) {
      res.status(400).json({ error: 'Please provide a valid https:// or http:// application link.' });
      return;
    }

    const opportunities = addVerifiedOpportunity({
      title: title.trim().slice(0, 120),
      category,
      organizer: organizer.trim().slice(0, 100),
      eligibility: eligibility.trim().slice(0, 180),
      deadline: deadline.trim().slice(0, 40),
      applicationUrl: applicationUrl.trim().slice(0, 300),
      addedBy: req.session!.name,
    });
    res.status(201).json({ opportunities });
  });

  app.patch('/api/opportunities/:id/save', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.session!.isDemo) {
      res.status(400).json({ error: 'Authenticated students persist opportunities in Cloud Firestore.' });
      return;
    }
    const opportunities = toggleOpportunitySaved(req.params.id);
    res.json({ opportunities });
  });

  app.delete('/api/opportunities/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.session!.isDemo) {
      res.status(400).json({ error: 'Authenticated students persist opportunities in Cloud Firestore.' });
      return;
    }
    const opportunities = deleteOpportunity(req.params.id);
    res.json({ opportunities });
  });

  // Server-side Gemini AI endpoints (accessible to both Firebase-authenticated students and Demo Preview)
  app.post('/api/ai/discover-careers', requireAuth, async (req: AuthenticatedRequest, res) => {
    const { answers, profile: bodyProfile } = req.body as {
      answers?: Record<string, string>;
      profile?: Partial<StudentProfile>;
    };
    const answeredEntries =
      answers && typeof answers === 'object'
        ? Object.entries(answers).filter(([, val]) => typeof val === 'string' && val.trim().length > 0)
        : [];
    if (answeredEntries.length === 0) {
      res.status(400).json({ error: 'Please answer the career discovery assessment questions first.' });
      return;
    }
    const sanitizedAnswers: Record<string, string> = Object.fromEntries(
      answeredEntries.map(([key, val]) => [key, val.trim()])
    );
    try {
      if (req.session!.isDemo) {
        const current = getWorkspace(req.session!.userId);
        const effectiveProfile = bodyProfile
          ? sanitizeProfileFromBody(bodyProfile, req.session!)
          : current.profile;
        const recommendations = await generateCareerRecommendations(effectiveProfile, sanitizedAnswers);
        const updated = saveWorkspace(req.session!.userId, (ws) => ({
          ...ws,
          profile: effectiveProfile,
          assessmentAnswers: sanitizedAnswers,
          recommendations,
          selectedCareer: ws.selectedCareer || recommendations[0]?.title || '',
        }));
        res.json({ workspace: updated, recommendations });
        return;
      }

      const profile = sanitizeProfileFromBody(bodyProfile, req.session!);
      const recommendations = await generateCareerRecommendations(profile, sanitizedAnswers);
      res.json({ recommendations });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/ai/generate-roadmap', requireAuth, async (req: AuthenticatedRequest, res) => {
    const { careerTitle, profile: bodyProfile } = req.body as {
      careerTitle?: string;
      profile?: Partial<StudentProfile>;
    };
    if (careerTitle !== undefined && (typeof careerTitle !== 'string' || !careerTitle.trim())) {
      res.status(400).json({ error: 'Please select or enter a target career first.' });
      return;
    }
    try {
      if (req.session!.isDemo) {
        const current = getWorkspace(req.session!.userId);
        const effectiveProfile = bodyProfile
          ? sanitizeProfileFromBody(bodyProfile, req.session!)
          : current.profile;
        const targetCareer = (careerTitle ?? current.selectedCareer ?? '').trim();
        if (!targetCareer) {
          res.status(400).json({ error: 'Please select a target career first.' });
          return;
        }
        const roadmap = await generateCareerRoadmap(effectiveProfile, targetCareer);
        const updated = saveWorkspace(req.session!.userId, (ws) => ({
          ...ws,
          profile: effectiveProfile,
          selectedCareer: targetCareer,
          roadmap,
        }));
        res.json({ workspace: updated, roadmap });
        return;
      }

      const targetCareer = (careerTitle || '').trim();
      if (!targetCareer) {
        res.status(400).json({ error: 'Please select a target career first.' });
        return;
      }
      const profile = sanitizeProfileFromBody(bodyProfile, req.session!);
      const roadmap = await generateCareerRoadmap(profile, targetCareer);
      res.json({ roadmap });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/ai/skill-gap', requireAuth, async (req: AuthenticatedRequest, res) => {
    const { careerTitle, profile: bodyProfile } = req.body as {
      careerTitle?: string;
      profile?: Partial<StudentProfile>;
    };
    if (careerTitle !== undefined && (typeof careerTitle !== 'string' || !careerTitle.trim())) {
      res.status(400).json({ error: 'Please select or enter a target career first.' });
      return;
    }
    try {
      if (req.session!.isDemo) {
        const current = getWorkspace(req.session!.userId);
        const effectiveProfile = bodyProfile
          ? sanitizeProfileFromBody(bodyProfile, req.session!)
          : current.profile;
        const targetCareer = (careerTitle ?? current.selectedCareer ?? '').trim();
        if (!targetCareer) {
          res.status(400).json({ error: 'Please select a target career first.' });
          return;
        }
        const skillGap = await generateSkillGapAnalysis(effectiveProfile, targetCareer);
        const updated = saveWorkspace(req.session!.userId, (ws) => ({
          ...ws,
          profile: effectiveProfile,
          selectedCareer: targetCareer,
          skillGap,
        }));
        res.json({ workspace: updated, skillGap });
        return;
      }

      const targetCareer = (careerTitle || '').trim();
      if (!targetCareer) {
        res.status(400).json({ error: 'Please select a target career first.' });
        return;
      }
      const profile = sanitizeProfileFromBody(bodyProfile, req.session!);
      const skillGap = await generateSkillGapAnalysis(profile, targetCareer);
      res.json({ skillGap });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/ai/learning-plan', requireAuth, async (req: AuthenticatedRequest, res) => {
    const {
      careerTitle,
      profile: bodyProfile,
      skillGap: bodySkillGap,
    } = req.body as {
      careerTitle?: string;
      profile?: Partial<StudentProfile>;
      skillGap?: SkillGapAnalysis | null;
    };
    if (careerTitle !== undefined && (typeof careerTitle !== 'string' || !careerTitle.trim())) {
      res.status(400).json({ error: 'Please select or enter a target career first.' });
      return;
    }
    try {
      if (req.session!.isDemo) {
        const current = getWorkspace(req.session!.userId);
        const effectiveProfile = bodyProfile
          ? sanitizeProfileFromBody(bodyProfile, req.session!)
          : current.profile;
        const effectiveSkillGap = bodySkillGap !== undefined ? bodySkillGap : current.skillGap;
        const targetCareer = (careerTitle ?? current.selectedCareer ?? '').trim();
        if (!targetCareer) {
          res.status(400).json({ error: 'Please select a target career first.' });
          return;
        }
        const learningPlan = await generateLearningPlan(
          effectiveProfile,
          targetCareer,
          effectiveSkillGap
        );
        const updated = saveWorkspace(req.session!.userId, (ws) => ({
          ...ws,
          profile: effectiveProfile,
          selectedCareer: targetCareer,
          learningPlan,
        }));
        res.json({ workspace: updated, learningPlan });
        return;
      }

      const targetCareer = (careerTitle || '').trim();
      if (!targetCareer) {
        res.status(400).json({ error: 'Please select a target career first.' });
        return;
      }
      const profile = sanitizeProfileFromBody(bodyProfile, req.session!);
      const learningPlan = await generateLearningPlan(profile, targetCareer, bodySkillGap ?? null);
      res.json({ learningPlan });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/ai/projects', requireAuth, async (req: AuthenticatedRequest, res) => {
    const {
      careerTitle,
      profile: bodyProfile,
      skillGap: bodySkillGap,
    } = req.body as {
      careerTitle?: string;
      profile?: Partial<StudentProfile>;
      skillGap?: SkillGapAnalysis | null;
    };
    if (careerTitle !== undefined && (typeof careerTitle !== 'string' || !careerTitle.trim())) {
      res.status(400).json({ error: 'Please select or enter a target career first.' });
      return;
    }
    try {
      if (req.session!.isDemo) {
        const current = getWorkspace(req.session!.userId);
        const effectiveProfile = bodyProfile
          ? sanitizeProfileFromBody(bodyProfile, req.session!)
          : current.profile;
        const effectiveSkillGap = bodySkillGap !== undefined ? bodySkillGap : current.skillGap;
        const targetCareer = (careerTitle ?? current.selectedCareer ?? '').trim();
        if (!targetCareer) {
          res.status(400).json({ error: 'Please select a target career first.' });
          return;
        }
        const projects = await generateProjectRecommendations(
          effectiveProfile,
          targetCareer,
          effectiveSkillGap
        );
        const updated = saveWorkspace(req.session!.userId, (ws) => ({
          ...ws,
          profile: effectiveProfile,
          selectedCareer: targetCareer,
          projects,
        }));
        res.json({ workspace: updated, projects });
        return;
      }

      const targetCareer = (careerTitle || '').trim();
      if (!targetCareer) {
        res.status(400).json({ error: 'Please select a target career first.' });
        return;
      }
      const profile = sanitizeProfileFromBody(bodyProfile, req.session!);
      const projects = await generateProjectRecommendations(
        profile,
        targetCareer,
        bodySkillGap ?? null
      );
      res.json({ projects });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/ai/agent', requireAuth, async (req: AuthenticatedRequest, res) => {
    const { message, workspace: clientWorkspace } = req.body as {
      message?: string;
      workspace?: StudentWorkspace;
    };
    if (typeof message !== 'string' || message.trim().length < 2) {
      res.status(400).json({ error: 'Please enter a message for the AI Career Agent.' });
      return;
    }
    const cleanMsg = message.trim().slice(0, 1500);
    try {
      if (req.session!.isDemo) {
        const current = getWorkspace(req.session!.userId);
        const effectiveWorkspace: StudentWorkspace = clientWorkspace
          ? {
              ...current,
              ...clientWorkspace,
              profile: sanitizeProfileFromBody(clientWorkspace.profile, req.session!),
              agentMessages: Array.isArray(clientWorkspace.agentMessages)
                ? clientWorkspace.agentMessages.slice(-12)
                : current.agentMessages,
            }
          : current;

        const assistantText = await runCareerAgentChat(effectiveWorkspace, cleanMsg);

        const userEntry = {
          id: `msg-${crypto.randomUUID()}`,
          role: 'user' as const,
          content: cleanMsg,
          timestamp: new Date().toISOString(),
        };
        const assistantEntry = {
          id: `msg-${crypto.randomUUID()}`,
          role: 'assistant' as const,
          content: assistantText,
          timestamp: new Date().toISOString(),
        };

        const updated = saveWorkspace(req.session!.userId, (ws) => ({
          ...effectiveWorkspace,
          agentMessages: [...(effectiveWorkspace.agentMessages || ws.agentMessages), userEntry, assistantEntry],
        }));
        res.json({ workspace: updated, userEntry, assistantEntry });
        return;
      }

      const safeWorkspace: StudentWorkspace = {
        profile: sanitizeProfileFromBody(clientWorkspace?.profile, req.session!),
        assessmentAnswers: clientWorkspace?.assessmentAnswers ?? {},
        recommendations: clientWorkspace?.recommendations ?? [],
        selectedCareer:
          typeof clientWorkspace?.selectedCareer === 'string'
            ? clientWorkspace.selectedCareer.slice(0, 120)
            : '',
        roadmap: clientWorkspace?.roadmap ?? null,
        skillGap: clientWorkspace?.skillGap ?? null,
        learningPlan: clientWorkspace?.learningPlan ?? null,
        projects: clientWorkspace?.projects ?? [],
        applications: clientWorkspace?.applications ?? [],
        agentMessages: Array.isArray(clientWorkspace?.agentMessages)
          ? clientWorkspace.agentMessages.slice(-10)
          : [],
      };

      const assistantText = await runCareerAgentChat(safeWorkspace, cleanMsg);
      const userEntry = {
        id: `msg-${crypto.randomUUID()}`,
        role: 'user' as const,
        content: cleanMsg,
        timestamp: new Date().toISOString(),
      };
      const assistantEntry = {
        id: `msg-${crypto.randomUUID()}`,
        role: 'assistant' as const,
        content: assistantText,
        timestamp: new Date().toISOString(),
      };
      res.json({ userEntry, assistantEntry });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  return app;
}

import type {
  AgentMessage,
  ApplicationRecord,
  AuthSession,
  CareerRecommendation,
  CareerRoadmap,
  LearningPlan,
  Opportunity,
  ProjectRecommendation,
  SkillGapAnalysis,
  StudentProfile,
  StudentWorkspace,
} from '../types/career.ts';

interface DemoAuthResponse {
  session: AuthSession;
  workspace: StudentWorkspace;
  opportunities: Opportunity[];
}

async function apiRequest<T>(
  url: string,
  options: RequestInit = {},
  token?: string
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : `Request failed (${res.status})`);
  }
  return data as T;
}

export function startDemoSession(): Promise<DemoAuthResponse> {
  return apiRequest<DemoAuthResponse>('/api/auth/demo', { method: 'POST' });
}

export function resetDemoWorkspace(token: string): Promise<{ workspace: StudentWorkspace }> {
  return apiRequest<{ workspace: StudentWorkspace }>(
    '/api/workspace/reset-demo',
    { method: 'POST' },
    token
  );
}

export function saveDemoProfile(
  token: string,
  profile: StudentProfile
): Promise<{ workspace: StudentWorkspace }> {
  return apiRequest<{ workspace: StudentWorkspace }>(
    '/api/workspace/profile',
    {
      method: 'PUT',
      body: JSON.stringify(profile),
    },
    token
  );
}

export function selectDemoTargetCareer(
  token: string,
  careerTitle: string
): Promise<{ workspace: StudentWorkspace }> {
  return apiRequest<{ workspace: StudentWorkspace }>(
    '/api/workspace/select-career',
    {
      method: 'POST',
      body: JSON.stringify({ careerTitle }),
    },
    token
  );
}

export function saveDemoRoadmapProgress(
  token: string,
  roadmap: CareerRoadmap
): Promise<{ workspace: StudentWorkspace }> {
  return apiRequest<{ workspace: StudentWorkspace }>(
    '/api/workspace/roadmap',
    {
      method: 'PUT',
      body: JSON.stringify({ roadmap }),
    },
    token
  );
}

export function saveDemoLearningProgress(
  token: string,
  learningPlan: LearningPlan
): Promise<{ workspace: StudentWorkspace }> {
  return apiRequest<{ workspace: StudentWorkspace }>(
    '/api/workspace/learning',
    {
      method: 'PUT',
      body: JSON.stringify({ learningPlan }),
    },
    token
  );
}

export function saveDemoProjectsProgress(
  token: string,
  projects: ProjectRecommendation[]
): Promise<{ workspace: StudentWorkspace }> {
  return apiRequest<{ workspace: StudentWorkspace }>(
    '/api/workspace/projects',
    {
      method: 'PUT',
      body: JSON.stringify({ projects }),
    },
    token
  );
}

export function createDemoVerifiedOpportunity(
  token: string,
  payload: {
    title: string;
    category: Opportunity['category'];
    organizer: string;
    eligibility: string;
    deadline: string;
    applicationUrl: string;
  }
): Promise<{ opportunities: Opportunity[] }> {
  return apiRequest<{ opportunities: Opportunity[] }>(
    '/api/opportunities',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token
  );
}

export function toggleDemoSavedOpportunity(
  token: string,
  id: string
): Promise<{ opportunities: Opportunity[] }> {
  return apiRequest<{ opportunities: Opportunity[] }>(
    `/api/opportunities/${encodeURIComponent(id)}/save`,
    { method: 'PATCH' },
    token
  );
}

export function removeDemoOpportunity(
  token: string,
  id: string
): Promise<{ opportunities: Opportunity[] }> {
  return apiRequest<{ opportunities: Opportunity[] }>(
    `/api/opportunities/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    token
  );
}

export function saveDemoApplication(
  token: string,
  application: ApplicationRecord
): Promise<{ workspace: StudentWorkspace }> {
  return apiRequest<{ workspace: StudentWorkspace }>(
    '/api/workspace/applications',
    {
      method: 'PUT',
      body: JSON.stringify({ application }),
    },
    token
  );
}

export function removeDemoApplication(
  token: string,
  opportunityId: string
): Promise<{ workspace: StudentWorkspace }> {
  return apiRequest<{ workspace: StudentWorkspace }>(
    `/api/workspace/applications/${encodeURIComponent(opportunityId)}`,
    { method: 'DELETE' },
    token
  );
}

// Gemini AI endpoints (shared for Firebase ID token & Demo session token)
export function runCareerDiscoveryAI(
  token: string,
  answers: Record<string, string>,
  profile: StudentProfile
): Promise<{ workspace?: StudentWorkspace; recommendations: CareerRecommendation[] }> {
  return apiRequest<{ workspace?: StudentWorkspace; recommendations: CareerRecommendation[] }>(
    '/api/ai/discover-careers',
    {
      method: 'POST',
      body: JSON.stringify({ answers, profile }),
    },
    token
  );
}

export function generateRoadmapAI(
  token: string,
  careerTitle: string,
  profile: StudentProfile
): Promise<{ workspace?: StudentWorkspace; roadmap: CareerRoadmap }> {
  return apiRequest<{ workspace?: StudentWorkspace; roadmap: CareerRoadmap }>(
    '/api/ai/generate-roadmap',
    {
      method: 'POST',
      body: JSON.stringify({ careerTitle, profile }),
    },
    token
  );
}

export function analyzeSkillGapAI(
  token: string,
  careerTitle: string,
  profile: StudentProfile
): Promise<{ workspace?: StudentWorkspace; skillGap: SkillGapAnalysis }> {
  return apiRequest<{ workspace?: StudentWorkspace; skillGap: SkillGapAnalysis }>(
    '/api/ai/skill-gap',
    {
      method: 'POST',
      body: JSON.stringify({ careerTitle, profile }),
    },
    token
  );
}

export function generateLearningPlanAI(
  token: string,
  careerTitle: string,
  profile: StudentProfile,
  skillGap: SkillGapAnalysis | null
): Promise<{ workspace?: StudentWorkspace; learningPlan: LearningPlan }> {
  return apiRequest<{ workspace?: StudentWorkspace; learningPlan: LearningPlan }>(
    '/api/ai/learning-plan',
    {
      method: 'POST',
      body: JSON.stringify({ careerTitle, profile, skillGap }),
    },
    token
  );
}

export function generateProjectsAI(
  token: string,
  careerTitle: string,
  profile: StudentProfile,
  skillGap: SkillGapAnalysis | null
): Promise<{ workspace?: StudentWorkspace; projects: ProjectRecommendation[] }> {
  return apiRequest<{ workspace?: StudentWorkspace; projects: ProjectRecommendation[] }>(
    '/api/ai/projects',
    {
      method: 'POST',
      body: JSON.stringify({ careerTitle, profile, skillGap }),
    },
    token
  );
}

export function sendAgentMessageAI(
  token: string,
  message: string,
  workspace: StudentWorkspace
): Promise<{
  workspace?: StudentWorkspace;
  userEntry: AgentMessage;
  assistantEntry: AgentMessage;
}> {
  return apiRequest<{
    workspace?: StudentWorkspace;
    userEntry: AgentMessage;
    assistantEntry: AgentMessage;
  }>(
    '/api/ai/agent',
    {
      method: 'POST',
      body: JSON.stringify({ message, workspace }),
    },
    token
  );
}

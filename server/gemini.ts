import crypto from 'node:crypto';
import { GoogleGenAI, Type } from '@google/genai';
import { ASSESSMENT_QUESTIONS } from '../src/data/demoData.ts';
import type {
  AgentMessage,
  CareerRecommendation,
  CareerRoadmap,
  LearningPlan,
  ProjectRecommendation,
  SkillGapAnalysis,
  StudentProfile,
  StudentWorkspace,
} from '../src/types/career.ts';

const GEMINI_MODEL = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add your Gemini API key in Settings > Secrets to run AI career generation.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function summarizeProfile(profile: StudentProfile): string {
  return [
    `Name: ${profile.name}`,
    `Education: ${profile.degree} in ${profile.branch} (${profile.year}) at ${profile.college || 'University'}`,
    `Technical Skills: ${profile.technicalSkills.length ? profile.technicalSkills.join(', ') : 'None listed yet'}`,
    `Soft Skills: ${profile.softSkills.length ? profile.softSkills.join(', ') : 'None listed yet'}`,
    `Interests: ${profile.interests.length ? profile.interests.join(', ') : 'Exploring options'}`,
    `Career Goals: ${profile.careerGoals || 'Seeking clear direction and internship/graduate readiness'}`,
    `Weekly Study Time: ${profile.weeklyHoursAvailable || 10} hours/week`,
  ].join('\n');
}

function parseJsonOrThrow<T>(rawText: string | undefined, context: string): T {
  if (!rawText || !rawText.trim()) {
    throw new Error(`Gemini returned an empty response while generating ${context}.`);
  }
  try {
    return JSON.parse(rawText.trim()) as T;
  } catch {
    throw new Error(`Gemini returned malformed JSON while generating ${context}. Please try again.`);
  }
}

function isTransientGeminiError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  if (
    msg.includes('API_KEY_INVALID') ||
    msg.includes('PERMISSION_DENIED') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('NOT_FOUND') ||
    msg.includes('400') ||
    msg.includes('403') ||
    msg.includes('404') ||
    msg.includes('429')
  ) {
    return false;
  }
  return msg.includes('500') || msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('fetch');
}

async function withGeminiRetry<T>(fn: () => Promise<T>): Promise<T> {
  let attempt = 0;
  let lastError: unknown;
  while (attempt < 2) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (!isTransientGeminiError(err) || attempt === 1) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600));
      attempt += 1;
    }
  }
  throw lastError;
}

export async function generateCareerRecommendations(
  profile: StudentProfile,
  answers: Record<string, string>
): Promise<CareerRecommendation[]> {
  const ai = getGeminiClient();

  const qaSummary = ASSESSMENT_QUESTIONS.map((q) => {
    const answer = answers[q.id] || 'Not answered';
    return `- ${q.category}: ${q.prompt}\n  Student Answer: ${answer}`;
  }).join('\n');

  const response = await withGeminiRetry(() =>
    ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Analyze this college student's profile and 10-question career assessment answers, then recommend exactly 3 suitable career paths.\n\nSTUDENT PROFILE:\n${summarizeProfile(profile)}\n\n10-QUESTION ASSESSMENT:\n${qaSummary}`,
      config: {
        systemInstruction:
          'You are a senior university career advisor and engineering hiring mentor. Recommend 3 distinct, realistic, high-clarity career paths tailored strictly to the student profile and assessment answers. Explain concretely why each path fits.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: 'Clear role title, e.g. Full-Stack AI Engineer' },
              matchPercentage: { type: Type.INTEGER, description: 'Match fit score from 60 to 98' },
              summary: { type: Type.STRING, description: 'Concise 1-2 sentence overview of what this career entails' },
              whyRecommended: {
                type: Type.STRING,
                description: 'Specific explanation linking the student profile and answers to this role',
              },
              requiredSkills: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '6-8 core technical and product skills required for entry-level readiness',
              },
              growthOutlook: { type: Type.STRING, description: 'Realistic hiring & growth context for graduates' },
              entryRoles: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '2-3 specific entry-level or internship job titles',
              },
            },
            required: [
              'title',
              'matchPercentage',
              'summary',
              'whyRecommended',
              'requiredSkills',
              'growthOutlook',
              'entryRoles',
            ],
          },
        },
      },
    })
  );

  const parsed = parseJsonOrThrow<Omit<CareerRecommendation, 'id'>[]>(
    response.text,
    'career recommendations'
  );

  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('Gemini did not return career recommendations. Please try again.');
  }

  return parsed.slice(0, 3).map((rec, index) => ({
    title: String(rec.title || `Career Path ${index + 1}`),
    summary: String(rec.summary || ''),
    whyRecommended: String(rec.whyRecommended || ''),
    requiredSkills: Array.isArray(rec.requiredSkills) ? rec.requiredSkills : [],
    growthOutlook: String(rec.growthOutlook || ''),
    entryRoles: Array.isArray(rec.entryRoles) ? rec.entryRoles : [],
    id: `rec-${index + 1}-${crypto.randomUUID().slice(0, 6)}`,
    matchPercentage: Math.max(55, Math.min(99, Math.round(rec.matchPercentage || 80))),
  }));
}

export async function generateCareerRoadmap(
  profile: StudentProfile,
  selectedCareer: string
): Promise<CareerRoadmap> {
  const ai = getGeminiClient();

  const response = await withGeminiRetry(() =>
    ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Create a personalized 3-stage learning roadmap (Beginner, Intermediate, Advanced) for this student pursuing the career: "${selectedCareer}".\n\nSTUDENT PROFILE:\n${summarizeProfile(profile)}`,
      config: {
        systemInstruction:
          'You are a structured technical curriculum architect. Design a practical, step-by-step career roadmap with exactly 3 stages: Beginner, Intermediate, and Advanced. Each stage should contain 2-4 concrete milestones with courses, skills, and realistic estimated hours based on the student current skills.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            careerTitle: { type: Type.STRING },
            totalDuration: { type: Type.STRING, description: 'e.g. 12 Weeks' },
            stages: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  stage: { type: Type.STRING, description: 'Must be Beginner, Intermediate, or Advanced' },
                  duration: { type: Type.STRING, description: 'e.g. 4 Weeks' },
                  focus: { type: Type.STRING, description: 'Core theme of this stage' },
                  tasks: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        title: { type: Type.STRING },
                        description: { type: Type.STRING },
                        skills: { type: Type.ARRAY, items: { type: Type.STRING } },
                        course: { type: Type.STRING, description: 'Recommended real course or documentation' },
                        estimatedHours: { type: Type.INTEGER },
                      },
                      required: ['title', 'description', 'skills', 'course', 'estimatedHours'],
                    },
                  },
                },
                required: ['stage', 'duration', 'focus', 'tasks'],
              },
            },
          },
          required: ['careerTitle', 'totalDuration', 'stages'],
        },
      },
    })
  );

  const raw = parseJsonOrThrow<{
    careerTitle: string;
    totalDuration: string;
    stages: Array<{
      stage: string;
      duration: string;
      focus: string;
      tasks: Array<{
        title: string;
        description: string;
        skills: string[];
        course: string;
        estimatedHours: number;
      }>;
    }>;
  }>(response.text, 'career roadmap');

  const stageNames: Array<'Beginner' | 'Intermediate' | 'Advanced'> = [
    'Beginner',
    'Intermediate',
    'Advanced',
  ];

  return {
    careerTitle: raw.careerTitle || selectedCareer,
    totalDuration: raw.totalDuration || '12 Weeks',
    stages: stageNames.map((stageName, sIdx) => {
      const matched =
        raw.stages.find((s) => s.stage.toLowerCase() === stageName.toLowerCase()) ||
        raw.stages[sIdx] || {
          stage: stageName,
          duration: '4 Weeks',
          focus: `${stageName} foundations`,
          tasks: [],
        };
      return {
        stage: stageName,
        duration: matched.duration,
        focus: matched.focus,
        tasks: (matched.tasks || []).map((t, tIdx) => ({
          ...t,
          id: `task-${sIdx}-${tIdx}-${crypto.randomUUID().slice(0, 5)}`,
          estimatedHours: Math.max(2, Math.min(40, Math.round(t.estimatedHours || 8))),
          completed: false,
        })),
      };
    }),
  };
}

export async function generateSkillGapAnalysis(
  profile: StudentProfile,
  selectedCareer: string
): Promise<SkillGapAnalysis> {
  const ai = getGeminiClient();

  const response = await withGeminiRetry(() =>
    ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Compare the student's existing skills against the requirements for "${selectedCareer}" and produce a structured skill gap analysis.\n\nSTUDENT PROFILE:\n${summarizeProfile(profile)}`,
      config: {
        systemInstruction:
          'You are an engineering competency assessor. Accurately compare what the student already knows against entry-level industry expectations for the selected career. Return numeric readiness and skill levels (0-100) honestly without inflating scores.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            careerTitle: { type: Type.STRING },
            readinessScore: { type: Type.INTEGER, description: 'Overall readiness 0 to 100' },
            learnedSkills: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  skill: { type: Type.STRING },
                  category: { type: Type.STRING },
                  currentLevel: { type: Type.INTEGER },
                  requiredLevel: { type: Type.INTEGER },
                },
                required: ['skill', 'category', 'currentLevel', 'requiredLevel'],
              },
            },
            missingSkills: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  skill: { type: Type.STRING },
                  priority: { type: Type.STRING, description: 'High, Medium, or Foundational' },
                  currentLevel: { type: Type.INTEGER },
                  targetLevel: { type: Type.INTEGER },
                  reason: { type: Type.STRING },
                },
                required: ['skill', 'priority', 'currentLevel', 'targetLevel', 'reason'],
              },
            },
            nextToLearn: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Ordered top 3-4 immediate skills or topics to learn next',
            },
          },
          required: ['careerTitle', 'readinessScore', 'learnedSkills', 'missingSkills', 'nextToLearn'],
        },
      },
    })
  );

  const parsed = parseJsonOrThrow<SkillGapAnalysis>(response.text, 'skill gap analysis');
  return {
    careerTitle: parsed.careerTitle || selectedCareer,
    readinessScore: Math.max(10, Math.min(98, Math.round(parsed.readinessScore || 50))),
    learnedSkills: parsed.learnedSkills || [],
    missingSkills: (parsed.missingSkills || []).map((m) => ({
      ...m,
      priority:
        m.priority === 'High' || m.priority === 'Medium' || m.priority === 'Foundational'
          ? m.priority
          : 'Medium',
    })),
    nextToLearn: parsed.nextToLearn || [],
  };
}

export async function generateLearningPlan(
  profile: StudentProfile,
  selectedCareer: string,
  skillGap: SkillGapAnalysis | null
): Promise<LearningPlan> {
  const ai = getGeminiClient();

  const missingContext = skillGap?.missingSkills?.length
    ? `Priority Missing Skills: ${skillGap.missingSkills.map((m) => `${m.skill} (${m.priority})`).join(', ')}`
    : 'Focus on core entry-level competencies for this role.';

  const response = await withGeminiRetry(() =>
    ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Create a practical Learning & Upskilling Plan for "${selectedCareer}" tailored to ${profile.weeklyHoursAvailable || 12} hours/week.\n\nSTUDENT PROFILE:\n${summarizeProfile(profile)}\n\n${missingContext}`,
      config: {
        systemInstruction:
          'You are a technical mentor. Recommend real, reputable learning resources (official docs, university courses like Full Stack Open, MIT OCW, CS50, official frameworks), a realistic Monday-Saturday daily schedule, 3 measurable weekly goals, and 2 hands-on coding challenges.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            careerTitle: { type: Type.STRING },
            resources: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  provider: { type: Type.STRING },
                  type: { type: Type.STRING, description: 'Course, Documentation, Book, or Interactive' },
                  duration: { type: Type.STRING },
                  targetSkill: { type: Type.STRING },
                  url: { type: Type.STRING },
                },
                required: ['title', 'provider', 'type', 'duration', 'targetSkill', 'url'],
              },
            },
            dailySchedule: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  day: { type: Type.STRING },
                  focus: { type: Type.STRING },
                  durationMinutes: { type: Type.INTEGER },
                  task: { type: Type.STRING },
                },
                required: ['day', 'focus', 'durationMinutes', 'task'],
              },
            },
            weeklyGoals: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  targetHours: { type: Type.INTEGER },
                },
                required: ['title', 'targetHours'],
              },
            },
            challenges: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  difficulty: { type: Type.STRING, description: 'Starter, Intermediate, or Advanced' },
                  skill: { type: Type.STRING },
                  prompt: { type: Type.STRING },
                  deliverable: { type: Type.STRING },
                },
                required: ['title', 'difficulty', 'skill', 'prompt', 'deliverable'],
              },
            },
          },
          required: ['careerTitle', 'resources', 'dailySchedule', 'weeklyGoals', 'challenges'],
        },
      },
    })
  );

  const raw = parseJsonOrThrow<{
    careerTitle: string;
    resources: Array<{
      title: string;
      provider: string;
      type: string;
      duration: string;
      targetSkill: string;
      url: string;
    }>;
    dailySchedule: Array<{
      day: string;
      focus: string;
      durationMinutes: number;
      task: string;
    }>;
    weeklyGoals: Array<{ title: string; targetHours: number }>;
    challenges: Array<{
      title: string;
      difficulty: string;
      skill: string;
      prompt: string;
      deliverable: string;
    }>;
  }>(response.text, 'learning plan');

  return {
    careerTitle: raw.careerTitle || selectedCareer,
    resources: (raw.resources || []).map((r, i) => ({
      ...r,
      id: `res-${i}-${crypto.randomUUID().slice(0, 5)}`,
      type:
        r.type === 'Course' ||
        r.type === 'Documentation' ||
        r.type === 'Book' ||
        r.type === 'Interactive'
          ? r.type
          : 'Course',
      url: r.url.startsWith('http://') || r.url.startsWith('https://') ? r.url : 'https://developer.mozilla.org/',
      completed: false,
    })),
    dailySchedule: raw.dailySchedule || [],
    weeklyGoals: (raw.weeklyGoals || []).map((g, i) => ({
      ...g,
      id: `wg-${i}-${crypto.randomUUID().slice(0, 5)}`,
      completed: false,
    })),
    challenges: (raw.challenges || []).map((c, i) => ({
      ...c,
      id: `ch-${i}-${crypto.randomUUID().slice(0, 5)}`,
      difficulty:
        c.difficulty === 'Starter' || c.difficulty === 'Intermediate' || c.difficulty === 'Advanced'
          ? c.difficulty
          : 'Intermediate',
      completed: false,
    })),
  };
}

export async function generateProjectRecommendations(
  profile: StudentProfile,
  selectedCareer: string,
  skillGap: SkillGapAnalysis | null
): Promise<ProjectRecommendation[]> {
  const ai = getGeminiClient();

  const missingContext = skillGap?.missingSkills?.length
    ? `Target gap skills to practice: ${skillGap.missingSkills.map((m) => m.skill).join(', ')}`
    : '';

  const response = await withGeminiRetry(() =>
    ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Recommend 3 portfolio-worthy projects for a college student targeting "${selectedCareer}".\n\nSTUDENT PROFILE:\n${summarizeProfile(profile)}\n${missingContext}`,
      config: {
        systemInstruction:
          'You are a technical hiring manager reviewing student portfolios. Recommend 3 original, resume-differentiating projects (one Beginner, one Intermediate, one Advanced) with concrete tech stacks, expected outcomes, and 4 step-by-step build instructions.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              difficulty: { type: Type.STRING, description: 'Beginner, Intermediate, or Advanced' },
              summary: { type: Type.STRING },
              technologies: { type: Type.ARRAY, items: { type: Type.STRING } },
              expectedOutcomes: { type: Type.ARRAY, items: { type: Type.STRING } },
              steps: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    detail: { type: Type.STRING },
                  },
                  required: ['title', 'detail'],
                },
              },
            },
            required: ['title', 'difficulty', 'summary', 'technologies', 'expectedOutcomes', 'steps'],
          },
        },
      },
    })
  );

  const raw = parseJsonOrThrow<
    Array<{
      title: string;
      difficulty: string;
      summary: string;
      technologies: string[];
      expectedOutcomes: string[];
      steps: Array<{ title: string; detail: string }>;
    }>
  >(response.text, 'project recommendations');

  return raw.slice(0, 3).map((proj, idx) => ({
    id: `proj-${idx + 1}-${crypto.randomUUID().slice(0, 5)}`,
    title: proj.title,
    difficulty:
      proj.difficulty === 'Beginner' ||
      proj.difficulty === 'Intermediate' ||
      proj.difficulty === 'Advanced'
        ? proj.difficulty
        : 'Intermediate',
    summary: proj.summary,
    technologies: proj.technologies || [],
    expectedOutcomes: proj.expectedOutcomes || [],
    steps: (proj.steps || []).map((s, sIdx) => ({
      id: `step-${idx}-${sIdx}-${crypto.randomUUID().slice(0, 4)}`,
      title: s.title,
      detail: s.detail,
      completed: false,
    })),
  }));
}

export async function runCareerAgentChat(
  workspace: StudentWorkspace,
  userMessage: string
): Promise<string> {
  const ai = getGeminiClient();

  const roadmapTasks = workspace.roadmap?.stages.flatMap((s) => s.tasks) ?? [];
  const completedCount = roadmapTasks.filter((t) => t.completed).length;
  const totalCount = roadmapTasks.length;

  const pendingTasks = roadmapTasks
    .filter((t) => !t.completed)
    .slice(0, 4)
    .map((t) => `${t.title} (${t.estimatedHours}h)`);

  const missingSkills =
    workspace.skillGap?.missingSkills.map((m) => `${m.skill} [${m.priority}]`).join(', ') ||
    'Not analyzed yet';

  const weeklyGoals =
    workspace.learningPlan?.weeklyGoals
      .map((g) => `- [${g.completed ? 'Done' : 'Pending'}] ${g.title} (${g.targetHours}h)`)
      .join('\n') || 'No weekly goals generated yet.';

  const recentHistory = workspace.agentMessages
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'Student' : 'CareerOS Agent'}: ${m.content}`)
    .join('\n\n');

  const systemContext = `You are the CareerOS AI Career Agent — an insightful, practical personal career mentor for college and final-year students.
Use the student's live workspace context below so every answer is personalized, grounded in their real goals and progress, and actionable.

STUDENT CONTEXT:
${summarizeProfile(workspace.profile)}
Selected Target Career: ${workspace.selectedCareer || 'Not selected yet'}
Roadmap Progress: ${completedCount}/${totalCount} milestones completed
Next Pending Roadmap Milestones: ${pendingTasks.length ? pendingTasks.join('; ') : 'None yet'}
Skill Gap Readiness Score: ${workspace.skillGap?.readinessScore ?? 'Not measured'}%
Missing Priority Skills: ${missingSkills}
Saved Weekly Goals:
${weeklyGoals}
Active Portfolio Projects: ${workspace.projects.map((p) => p.title).join(', ') || 'None generated yet'}

GUIDELINES:
- Reference the student's real skills, selected career, and progress directly.
- Keep advice concrete, concise, and structured with clear bullet points or numbered steps when outlining action plans.
- Never invent fake job postings or real-world deadlines. Focus on preparation, learning order, project execution, and interview readiness.`;

  const response = await withGeminiRetry(() =>
    ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: `CONVERSATION HISTORY:\n${recentHistory}\n\nNEW STUDENT MESSAGE:\n${userMessage}`,
      config: {
        systemInstruction: systemContext,
      },
    })
  );

  if (!response.text || !response.text.trim()) {
    throw new Error('The AI Career Agent returned an empty response. Please try again.');
  }

  return response.text.trim();
}

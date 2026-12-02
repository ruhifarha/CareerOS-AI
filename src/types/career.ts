export type AppPage =
  | 'landing'
  | 'dashboard'
  | 'profile'
  | 'discovery'
  | 'roadmap'
  | 'skill-gap'
  | 'learning'
  | 'projects'
  | 'opportunities'
  | 'agent';

export interface StudentProfile {
  id: string;
  name: string;
  email: string;
  college: string;
  degree: string;
  branch: string;
  year: string;
  technicalSkills: string[];
  softSkills: string[];
  interests: string[];
  careerGoals: string;
  weeklyHoursAvailable: number;
  isDemo: boolean;
  updatedAt: string;
}

export interface AssessmentQuestion {
  id: string;
  category: string;
  prompt: string;
  options: string[];
}

export interface CareerRecommendation {
  id: string;
  title: string;
  matchPercentage: number;
  summary: string;
  whyRecommended: string;
  requiredSkills: string[];
  growthOutlook: string;
  entryRoles: string[];
}

export interface RoadmapTask {
  id: string;
  title: string;
  description: string;
  skills: string[];
  course: string;
  estimatedHours: number;
  completed: boolean;
}

export interface RoadmapStage {
  stage: 'Beginner' | 'Intermediate' | 'Advanced';
  duration: string;
  focus: string;
  tasks: RoadmapTask[];
}

export interface CareerRoadmap {
  careerTitle: string;
  totalDuration: string;
  stages: RoadmapStage[];
}

export interface SkillComparison {
  skill: string;
  category: string;
  currentLevel: number;
  requiredLevel: number;
}

export interface MissingSkillItem {
  skill: string;
  priority: 'High' | 'Medium' | 'Foundational';
  currentLevel: number;
  targetLevel: number;
  reason: string;
}

export interface SkillGapAnalysis {
  careerTitle: string;
  readinessScore: number;
  learnedSkills: SkillComparison[];
  missingSkills: MissingSkillItem[];
  nextToLearn: string[];
}

export interface LearningResource {
  id: string;
  title: string;
  provider: string;
  type: 'Course' | 'Documentation' | 'Book' | 'Interactive';
  duration: string;
  targetSkill: string;
  url: string;
  completed: boolean;
}

export interface DailySlot {
  day: string;
  focus: string;
  durationMinutes: number;
  task: string;
}

export interface WeeklyGoal {
  id: string;
  title: string;
  targetHours: number;
  completed: boolean;
}

export interface CodingChallenge {
  id: string;
  title: string;
  difficulty: 'Starter' | 'Intermediate' | 'Advanced';
  skill: string;
  prompt: string;
  deliverable: string;
  completed: boolean;
}

export interface LearningPlan {
  careerTitle: string;
  resources: LearningResource[];
  dailySchedule: DailySlot[];
  weeklyGoals: WeeklyGoal[];
  challenges: CodingChallenge[];
}

export interface ProjectStep {
  id: string;
  title: string;
  detail: string;
  completed: boolean;
}

export interface ProjectRecommendation {
  id: string;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  summary: string;
  technologies: string[];
  expectedOutcomes: string[];
  steps: ProjectStep[];
}

export interface Opportunity {
  id: string;
  title: string;
  category: 'Hackathon' | 'Internship' | 'Workshop' | 'Competition';
  organizer: string;
  eligibility: string;
  deadline: string;
  applicationUrl: string;
  isSample: boolean;
  saved: boolean;
  addedBy: string;
}

export type ApplicationStatus = 'Planned' | 'Applied' | 'Interviewing' | 'Offer' | 'Rejected';

export interface ApplicationRecord {
  id: string;
  opportunityId: string;
  opportunityTitle: string;
  organizer: string;
  category: Opportunity['category'];
  status: ApplicationStatus;
  notes: string;
  appliedDate: string;
  applicationUrl: string;
  updatedAt: string;
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface StudentWorkspace {
  profile: StudentProfile;
  assessmentAnswers: Record<string, string>;
  recommendations: CareerRecommendation[];
  selectedCareer: string;
  roadmap: CareerRoadmap | null;
  skillGap: SkillGapAnalysis | null;
  learningPlan: LearningPlan | null;
  projects: ProjectRecommendation[];
  applications: ApplicationRecord[];
  agentMessages: AgentMessage[];
}

export interface AuthSession {
  token: string;
  userId: string;
  email: string;
  name: string;
  isDemo: boolean;
}

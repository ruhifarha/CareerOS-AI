import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { SAMPLE_OPPORTUNITIES } from '../data/demoData.ts';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import type {
  AgentMessage,
  ApplicationRecord,
  ApplicationStatus,
  CareerRecommendation,
  CareerRoadmap,
  LearningPlan,
  Opportunity,
  ProjectRecommendation,
  SkillGapAnalysis,
  StudentProfile,
  StudentWorkspace,
} from '../types/career.ts';

function sanitizeStringList(list: string[] | undefined, maxCount = 30, maxLen = 80): string[] {
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => String(item).trim().slice(0, maxLen))
    .filter((item) => item.length > 0)
    .slice(0, maxCount);
}

function sanitizeDocKey(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 64);
}

function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

export interface RegistrationMeta {
  name?: string;
  college?: string;
  degree?: string;
  branch?: string;
  year?: string;
}

export async function loadOrCreateStudentWorkspace(
  user: User,
  meta?: RegistrationMeta
): Promise<{ workspace: StudentWorkspace; opportunities: Opportunity[] }> {
  const uid = user.uid;
  const studentPath = `Students/${uid}`;
  const studentRef = doc(db, 'Students', uid);
  const profilePath = `StudentProfiles/${uid}`;
  const profileRef = doc(db, 'StudentProfiles', uid);
  const skillsPath = `Skills/${uid}`;
  const skillsRef = doc(db, 'Skills', uid);

  let studentSnap;
  try {
    studentSnap = await getDoc(studentRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, studentPath);
  }

  const cleanName = (meta?.name || user.displayName || user.email?.split('@')[0] || 'Student')
    .trim()
    .slice(0, 80);
  const cleanEmail = (user.email || `${uid}@student.local`).trim().slice(0, 120);

  if (!studentSnap.exists()) {
    try {
      await setDoc(studentRef, {
        uid,
        name: cleanName,
        email: cleanEmail,
        selectedCareer: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, studentPath);
    }

    try {
      await setDoc(profileRef, {
        uid,
        college: (meta?.college || '').trim().slice(0, 120),
        degree: (meta?.degree || 'B.Tech').trim().slice(0, 60),
        branch: (meta?.branch || 'Computer Science & Engineering').trim().slice(0, 80),
        year: (meta?.year || 'Final Year').trim().slice(0, 40),
        technicalSkills: [] as string[],
        softSkills: [] as string[],
        interests: [] as string[],
        careerGoals: '',
        weeklyHoursAvailable: 12,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, profilePath);
    }

    try {
      await setDoc(skillsRef, {
        uid,
        careerTitle: '',
        readinessScore: 0,
        technicalSkills: [] as string[],
        softSkills: [] as string[],
        learnedSkills: [],
        missingSkills: [],
        nextToLearn: [],
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, skillsPath);
    }

    const welcomeId = `${uid}_welcome`;
    const welcomePath = `ChatHistory/${welcomeId}`;
    try {
      await setDoc(doc(db, 'ChatHistory', welcomeId), {
        uid,
        role: 'assistant',
        content: `Welcome to CareerOS, ${cleanName}. Your data is synced across Firebase Firestore. Complete your Student Profile and the 10-question Career Discovery assessment, or ask me directly what to learn next.`,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, welcomePath);
    }

    try {
      studentSnap = await getDoc(studentRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, studentPath);
    }
  }

  let profileSnap;
  try {
    profileSnap = await getDoc(profileRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  if (!profileSnap.exists()) {
    try {
      await setDoc(profileRef, {
        uid,
        college: (meta?.college || '').trim().slice(0, 120),
        degree: (meta?.degree || 'B.Tech').trim().slice(0, 60),
        branch: (meta?.branch || 'Computer Science & Engineering').trim().slice(0, 80),
        year: (meta?.year || 'Final Year').trim().slice(0, 40),
        technicalSkills: [] as string[],
        softSkills: [] as string[],
        interests: [] as string[],
        careerGoals: '',
        weeklyHoursAvailable: 12,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      profileSnap = await getDoc(profileRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, profilePath);
    }
  }

  const studentData = studentSnap.data() ?? {};
  const profileData = profileSnap.data() ?? {};

  const profile: StudentProfile = {
    id: uid,
    name: String(studentData.name || user.displayName || 'Student'),
    email: String(studentData.email || user.email || ''),
    college: String(profileData.college || ''),
    degree: String(profileData.degree || 'B.Tech'),
    branch: String(profileData.branch || 'Computer Science'),
    year: String(profileData.year || 'Final Year'),
    technicalSkills: Array.isArray(profileData.technicalSkills) ? profileData.technicalSkills : [],
    softSkills: Array.isArray(profileData.softSkills) ? profileData.softSkills : [],
    interests: Array.isArray(profileData.interests) ? profileData.interests : [],
    careerGoals: String(profileData.careerGoals || ''),
    weeklyHoursAvailable:
      typeof profileData.weeklyHoursAvailable === 'number' ? profileData.weeklyHoursAvailable : 12,
    isDemo: false,
    updatedAt: toIsoString(profileData.updatedAt || studentData.updatedAt),
  };

  const selectedCareer = String(studentData.selectedCareer || '');

  // 3. CareerAssessments
  const assessmentPath = `CareerAssessments/${uid}`;
  let assessmentAnswers: Record<string, string> = {};
  try {
    const assessSnap = await getDoc(doc(db, 'CareerAssessments', uid));
    if (assessSnap.exists()) {
      assessmentAnswers = (assessSnap.data().answers as Record<string, string>) || {};
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, assessmentPath);
  }

  // 4. CareerRecommendations
  const recsPath = 'CareerRecommendations';
  let recommendations: CareerRecommendation[] = [];
  try {
    const recsQuery = query(collection(db, 'CareerRecommendations'), where('uid', '==', uid));
    const recsSnap = await getDocs(recsQuery);
    recommendations = recsSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          rank: Number(data.rank || 99),
          rec: {
            id: d.id,
            title: String(data.title || ''),
            matchPercentage: Number(data.matchPercentage || 80),
            summary: String(data.summary || ''),
            whyRecommended: String(data.whyRecommended || ''),
            requiredSkills: Array.isArray(data.requiredSkills) ? data.requiredSkills : [],
            growthOutlook: String(data.growthOutlook || ''),
            entryRoles: Array.isArray(data.entryRoles) ? data.entryRoles : [],
          } satisfies CareerRecommendation,
        };
      })
      .sort((a, b) => a.rank - b.rank)
      .map((entry) => entry.rec);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, recsPath);
  }

  // 5. CareerRoadmaps
  const roadmapPath = `CareerRoadmaps/${uid}`;
  let roadmap: CareerRoadmap | null = null;
  try {
    const roadmapSnap = await getDoc(doc(db, 'CareerRoadmaps', uid));
    if (roadmapSnap.exists()) {
      const data = roadmapSnap.data();
      roadmap = {
        careerTitle: String(data.careerTitle || selectedCareer),
        totalDuration: String(data.totalDuration || '12 Weeks'),
        stages: Array.isArray(data.stages) ? data.stages : [],
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, roadmapPath);
  }

  // 6. Skills
  let skillGap: SkillGapAnalysis | null = null;
  try {
    const sgSnap = await getDoc(skillsRef);
    if (sgSnap.exists()) {
      const data = sgSnap.data();
      const learned = Array.isArray(data.learnedSkills) ? data.learnedSkills : [];
      const missing = Array.isArray(data.missingSkills) ? data.missingSkills : [];
      const nextToLearn = Array.isArray(data.nextToLearn) ? data.nextToLearn : [];
      if (data.careerTitle && (learned.length > 0 || missing.length > 0)) {
        skillGap = {
          careerTitle: String(data.careerTitle || selectedCareer),
          readinessScore: Number(data.readinessScore || 0),
          learnedSkills: learned,
          missingSkills: missing,
          nextToLearn,
        };
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, skillsPath);
  }

  // 7. LearningPlans
  const learningPath = `LearningPlans/${uid}`;
  let learningPlan: LearningPlan | null = null;
  try {
    const lpSnap = await getDoc(doc(db, 'LearningPlans', uid));
    if (lpSnap.exists()) {
      const data = lpSnap.data();
      learningPlan = {
        careerTitle: String(data.careerTitle || selectedCareer),
        resources: Array.isArray(data.resources) ? data.resources : [],
        dailySchedule: Array.isArray(data.dailySchedule) ? data.dailySchedule : [],
        weeklyGoals: Array.isArray(data.weeklyGoals) ? data.weeklyGoals : [],
        challenges: Array.isArray(data.challenges) ? data.challenges : [],
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, learningPath);
  }

  // 8. Projects
  const projectsPath = 'Projects';
  let projects: ProjectRecommendation[] = [];
  try {
    const projQuery = query(collection(db, 'Projects'), where('uid', '==', uid));
    const projSnap = await getDocs(projQuery);
    projects = projSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          rank: Number(data.rank || 99),
          proj: {
            id: d.id,
            title: String(data.title || ''),
            difficulty: (data.difficulty as ProjectRecommendation['difficulty']) || 'Intermediate',
            summary: String(data.summary || ''),
            technologies: Array.isArray(data.technologies) ? data.technologies : [],
            expectedOutcomes: Array.isArray(data.expectedOutcomes) ? data.expectedOutcomes : [],
            steps: Array.isArray(data.steps) ? data.steps : [],
          } satisfies ProjectRecommendation,
        };
      })
      .sort((a, b) => a.rank - b.rank)
      .map((entry) => entry.proj);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, projectsPath);
  }

  // 9. Opportunities
  const oppsPath = 'Opportunities';
  let storedOpps: Opportunity[] = [];
  try {
    const oppQuery = query(collection(db, 'Opportunities'), where('uid', '==', uid));
    const oppSnap = await getDocs(oppQuery);
    storedOpps = oppSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.opportunityKey || d.id),
        title: String(data.title || ''),
        category: data.category as Opportunity['category'],
        organizer: String(data.organizer || ''),
        eligibility: String(data.eligibility || ''),
        deadline: String(data.deadline || ''),
        applicationUrl: String(data.applicationUrl || ''),
        isSample: Boolean(data.isSample),
        saved: Boolean(data.saved),
        addedBy: String(data.addedBy || profile.name),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, oppsPath);
  }

  const storedById = new Map(storedOpps.map((o) => [o.id, o]));
  const mergedSamples = SAMPLE_OPPORTUNITIES.map((sample) => storedById.get(sample.id) ?? sample);
  const customVerified = storedOpps.filter((o) => !o.isSample);
  const opportunities = [...customVerified, ...mergedSamples];

  // 10. Applications
  const appsPath = 'Applications';
  let applications: ApplicationRecord[] = [];
  try {
    const appQuery = query(collection(db, 'Applications'), where('uid', '==', uid));
    const appSnap = await getDocs(appQuery);
    applications = appSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          opportunityId: String(data.opportunityId || ''),
          opportunityTitle: String(data.opportunityTitle || ''),
          organizer: String(data.organizer || ''),
          category: (data.category as Opportunity['category']) || 'Internship',
          status: (data.status as ApplicationStatus) || 'Planned',
          notes: String(data.notes || ''),
          appliedDate: String(data.appliedDate || ''),
          applicationUrl: String(data.applicationUrl || ''),
          updatedAt: toIsoString(data.updatedAt || data.createdAt),
        } satisfies ApplicationRecord;
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, appsPath);
  }

  // 11. ChatHistory
  const chatPath = 'ChatHistory';
  let agentMessages: AgentMessage[] = [];
  try {
    const chatQuery = query(collection(db, 'ChatHistory'), where('uid', '==', uid));
    const chatSnap = await getDocs(chatQuery);
    agentMessages = chatSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          role: (data.role === 'user' ? 'user' : 'assistant') as AgentMessage['role'],
          content: String(data.content || ''),
          timestamp: toIsoString(data.createdAt),
        };
      })
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, chatPath);
  }

  return {
    workspace: {
      profile,
      assessmentAnswers,
      recommendations,
      selectedCareer,
      roadmap,
      skillGap,
      learningPlan,
      projects,
      applications,
      agentMessages,
    },
    opportunities,
  };
}

export async function saveProfileToFirestore(uid: string, profile: StudentProfile): Promise<void> {
  const techSkills = sanitizeStringList(profile.technicalSkills, 30, 80);
  const softSkills = sanitizeStringList(profile.softSkills, 30, 80);
  const interests = sanitizeStringList(profile.interests, 30, 80);

  const studentPath = `Students/${uid}`;
  try {
    await updateDoc(doc(db, 'Students', uid), {
      name: profile.name.trim().slice(0, 80),
      email: profile.email.trim().slice(0, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, studentPath);
  }

  const profilePath = `StudentProfiles/${uid}`;
  try {
    await updateDoc(doc(db, 'StudentProfiles', uid), {
      college: profile.college.trim().slice(0, 120),
      degree: profile.degree.trim().slice(0, 60),
      branch: profile.branch.trim().slice(0, 80),
      year: profile.year.trim().slice(0, 40),
      technicalSkills: techSkills,
      softSkills,
      interests,
      careerGoals: profile.careerGoals.trim().slice(0, 1000),
      weeklyHoursAvailable: Math.max(1, Math.min(80, Math.round(profile.weeklyHoursAvailable || 12))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, profilePath);
  }

  const skillsPath = `Skills/${uid}`;
  try {
    const skillsRef = doc(db, 'Skills', uid);
    const snap = await getDoc(skillsRef);
    if (snap.exists()) {
      await updateDoc(skillsRef, {
        technicalSkills: techSkills,
        softSkills,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(skillsRef, {
        uid,
        careerTitle: '',
        readinessScore: 0,
        technicalSkills: techSkills,
        softSkills,
        learnedSkills: [],
        missingSkills: [],
        nextToLearn: [],
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, skillsPath);
  }
}

export async function saveSelectedCareerToFirestore(
  uid: string,
  careerTitle: string
): Promise<void> {
  const path = `Students/${uid}`;
  try {
    await updateDoc(doc(db, 'Students', uid), {
      selectedCareer: careerTitle.trim().slice(0, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveAssessmentToFirestore(
  uid: string,
  answers: Record<string, string>,
  recommendations: CareerRecommendation[]
): Promise<void> {
  const assessmentPath = `CareerAssessments/${uid}`;
  try {
    await setDoc(doc(db, 'CareerAssessments', uid), {
      uid,
      answers,
      completedCount: Object.values(answers).filter((v) => typeof v === 'string' && v.trim().length > 0).length,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, assessmentPath);
  }

  const recsPath = 'CareerRecommendations';
  try {
    const batch = writeBatch(db);
    const capped = recommendations.slice(0, 3);
    capped.forEach((rec, index) => {
      const docId = `${uid}_rec_${index + 1}`;
      batch.set(doc(db, 'CareerRecommendations', docId), {
        uid,
        rank: index + 1,
        title: String(rec.title || `Career Path ${index + 1}`).slice(0, 120),
        matchPercentage: Math.max(0, Math.min(100, Math.round(rec.matchPercentage || 80))),
        summary: String(rec.summary || '').slice(0, 800),
        whyRecommended: String(rec.whyRecommended || '').slice(0, 1200),
        requiredSkills: sanitizeStringList(rec.requiredSkills, 20, 80),
        growthOutlook: String(rec.growthOutlook || '').slice(0, 500),
        entryRoles: sanitizeStringList(rec.entryRoles, 10, 80),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, recsPath);
  }
}

export async function saveRoadmapToFirestore(uid: string, roadmap: CareerRoadmap): Promise<void> {
  const path = `CareerRoadmaps/${uid}`;
  const allTasks = roadmap.stages.flatMap((s) => s.tasks);
  const completedMilestones = allTasks.filter((t) => t.completed).length;
  try {
    await setDoc(doc(db, 'CareerRoadmaps', uid), {
      uid,
      careerTitle: roadmap.careerTitle.slice(0, 120),
      totalDuration: roadmap.totalDuration.slice(0, 40),
      stages: roadmap.stages.slice(0, 5),
      completedMilestones,
      totalMilestones: allTasks.length,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveSkillGapToFirestore(
  uid: string,
  skillGap: SkillGapAnalysis,
  profile?: StudentProfile
): Promise<void> {
  const path = `Skills/${uid}`;
  try {
    const ref = doc(db, 'Skills', uid);
    const snap = await getDoc(ref);
    const existingData = snap.exists() ? snap.data() : {};
    const technicalSkills = profile
      ? sanitizeStringList(profile.technicalSkills, 30, 80)
      : sanitizeStringList(existingData.technicalSkills as string[] | undefined, 30, 80);
    const softSkills = profile
      ? sanitizeStringList(profile.softSkills, 30, 80)
      : sanitizeStringList(existingData.softSkills as string[] | undefined, 30, 80);

    await setDoc(ref, {
      uid,
      careerTitle: skillGap.careerTitle.slice(0, 120),
      readinessScore: Math.max(0, Math.min(100, Math.round(skillGap.readinessScore))),
      technicalSkills,
      softSkills,
      learnedSkills: skillGap.learnedSkills.slice(0, 30),
      missingSkills: skillGap.missingSkills.slice(0, 30),
      nextToLearn: sanitizeStringList(skillGap.nextToLearn, 10, 80),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveLearningPlanToFirestore(
  uid: string,
  plan: LearningPlan
): Promise<void> {
  const path = `LearningPlans/${uid}`;
  try {
    await setDoc(doc(db, 'LearningPlans', uid), {
      uid,
      careerTitle: plan.careerTitle.slice(0, 120),
      resources: plan.resources.slice(0, 20),
      dailySchedule: plan.dailySchedule.slice(0, 14),
      weeklyGoals: plan.weeklyGoals.slice(0, 20),
      challenges: plan.challenges.slice(0, 20),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveProjectPlanToFirestore(
  uid: string,
  projects: ProjectRecommendation[],
  careerTitle = ''
): Promise<void> {
  const path = 'Projects';
  try {
    const batch = writeBatch(db);
    const capped = projects.slice(0, 5);
    capped.forEach((proj, idx) => {
      const docId = `${uid}_proj_${idx + 1}`;
      batch.set(doc(db, 'Projects', docId), {
        uid,
        rank: idx + 1,
        careerTitle: careerTitle.slice(0, 120),
        title: String(proj.title || '').slice(0, 140),
        difficulty:
          proj.difficulty === 'Beginner' ||
          proj.difficulty === 'Intermediate' ||
          proj.difficulty === 'Advanced'
            ? proj.difficulty
            : 'Intermediate',
        summary: String(proj.summary || '').slice(0, 1000),
        technologies: sanitizeStringList(proj.technologies, 20, 60),
        expectedOutcomes: sanitizeStringList(proj.expectedOutcomes, 10, 240),
        steps: Array.isArray(proj.steps) ? proj.steps.slice(0, 15) : [],
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveChatTurnToFirestore(
  uid: string,
  userMessage: AgentMessage,
  assistantMessage: AgentMessage
): Promise<void> {
  const userDocId = `${uid}_${sanitizeDocKey(userMessage.id)}`;
  const userPath = `ChatHistory/${userDocId}`;
  try {
    await setDoc(doc(db, 'ChatHistory', userDocId), {
      uid,
      role: 'user',
      content: userMessage.content.slice(0, 8000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, userPath);
  }

  const assistantDocId = `${uid}_${sanitizeDocKey(assistantMessage.id)}`;
  const assistantPath = `ChatHistory/${assistantDocId}`;
  try {
    await setDoc(doc(db, 'ChatHistory', assistantDocId), {
      uid,
      role: 'assistant',
      content: assistantMessage.content.slice(0, 8000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, assistantPath);
  }
}

export async function addOpportunityToFirestore(
  uid: string,
  opp: Opportunity
): Promise<void> {
  const oppDocId = `${uid}_${sanitizeDocKey(opp.id)}`;
  const path = `Opportunities/${oppDocId}`;
  try {
    await setDoc(doc(db, 'Opportunities', oppDocId), {
      uid,
      opportunityKey: opp.id.slice(0, 128),
      title: opp.title.slice(0, 140),
      category: opp.category,
      organizer: opp.organizer.slice(0, 120),
      eligibility: opp.eligibility.slice(0, 200),
      deadline: opp.deadline.slice(0, 40),
      applicationUrl: opp.applicationUrl.slice(0, 350),
      isSample: opp.isSample,
      saved: opp.saved,
      addedBy: opp.addedBy.slice(0, 100),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleOpportunityBookmarkInFirestore(
  uid: string,
  opp: Opportunity
): Promise<void> {
  const oppDocId = `${uid}_${sanitizeDocKey(opp.id)}`;
  const path = `Opportunities/${oppDocId}`;
  const ref = doc(db, 'Opportunities', oppDocId);
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        saved: !opp.saved,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid,
        opportunityKey: opp.id.slice(0, 128),
        title: opp.title.slice(0, 140),
        category: opp.category,
        organizer: opp.organizer.slice(0, 120),
        eligibility: opp.eligibility.slice(0, 200),
        deadline: opp.deadline.slice(0, 40),
        applicationUrl: opp.applicationUrl.slice(0, 350),
        isSample: opp.isSample,
        saved: !opp.saved,
        addedBy: opp.addedBy.slice(0, 100),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteOpportunityFromFirestore(uid: string, id: string): Promise<void> {
  const oppDocId = `${uid}_${sanitizeDocKey(id)}`;
  const path = `Opportunities/${oppDocId}`;
  try {
    await deleteDoc(doc(db, 'Opportunities', oppDocId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertApplicationInFirestore(
  uid: string,
  app: ApplicationRecord
): Promise<void> {
  const appDocId = `${uid}_app_${sanitizeDocKey(app.opportunityId)}`;
  const path = `Applications/${appDocId}`;
  const ref = doc(db, 'Applications', appDocId);
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        status: app.status,
        notes: app.notes.trim().slice(0, 1000),
        appliedDate: app.appliedDate.trim().slice(0, 40),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid,
        opportunityId: app.opportunityId.slice(0, 128),
        opportunityTitle: app.opportunityTitle.slice(0, 140),
        organizer: app.organizer.slice(0, 120),
        category: app.category,
        status: app.status,
        notes: app.notes.trim().slice(0, 1000),
        appliedDate: app.appliedDate.trim().slice(0, 40),
        applicationUrl: app.applicationUrl.slice(0, 350),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteApplicationFromFirestore(
  uid: string,
  opportunityId: string
): Promise<void> {
  const appDocId = `${uid}_app_${sanitizeDocKey(opportunityId)}`;
  const path = `Applications/${appDocId}`;
  try {
    await deleteDoc(doc(db, 'Applications', appDocId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

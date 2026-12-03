import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { auth, googleProvider } from './lib/firebase.ts';
import { parsePageFromPath, syncUrlToPage } from './lib/routes.ts';
import { createDemoWorkspace, SAMPLE_OPPORTUNITIES } from './data/demoData.ts';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { WorkspaceShell } from './components/WorkspaceShell.tsx';
import { StudentDashboard } from './components/StudentDashboard.tsx';
import { ProfileView } from './components/ProfileView.tsx';
import { CareerDiscoveryView } from './components/CareerDiscoveryView.tsx';
import { RoadmapView } from './components/RoadmapView.tsx';
import { SkillGapView } from './components/SkillGapView.tsx';
import { LearningView } from './components/LearningView.tsx';
import { ProjectsView } from './components/ProjectsView.tsx';
import { OpportunitiesView } from './components/OpportunitiesView.tsx';
import { AiAgentView } from './components/AiAgentView.tsx';
import {
  analyzeSkillGapAI,
  createDemoVerifiedOpportunity,
  generateLearningPlanAI,
  generateProjectsAI,
  generateRoadmapAI,
  removeDemoApplication,
  removeDemoOpportunity,
  resetDemoWorkspace,
  runCareerDiscoveryAI,
  saveDemoApplication,
  saveDemoLearningProgress,
  saveDemoProfile,
  saveDemoProjectsProgress,
  saveDemoRoadmapProgress,
  selectDemoTargetCareer,
  sendAgentMessageAI,
  startDemoSession,
  toggleDemoSavedOpportunity,
} from './services/api.ts';
import {
  addOpportunityToFirestore,
  deleteApplicationFromFirestore,
  deleteOpportunityFromFirestore,
  loadOrCreateStudentWorkspace,
  saveAssessmentToFirestore,
  saveChatTurnToFirestore,
  saveLearningPlanToFirestore,
  saveProfileToFirestore,
  saveProjectPlanToFirestore,
  saveRoadmapToFirestore,
  saveSelectedCareerToFirestore,
  saveSkillGapToFirestore,
  toggleOpportunityBookmarkInFirestore,
  upsertApplicationInFirestore,
  type RegistrationMeta,
} from './services/firestoreWorkspace.ts';
import type {
  ApplicationRecord,
  AppPage,
  AuthSession,
  LearningPlan,
  Opportunity,
  ProjectRecommendation,
  StudentProfile,
  StudentWorkspace,
} from './types/career.ts';

function formatFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please switch to Sign In.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled in the Firebase Console yet. Use Continue with Google, or enable Email/Password under Authentication > Sign-in method.';
    case 'auth/unauthorized-domain':
      return 'This deployment domain is not yet authorized in Firebase Authentication > Settings > Authorized domains. You can continue using Email/Password or the Demo Workspace.';
    case 'auth/popup-closed-by-user':
      return 'Google Sign-In popup was closed before completing.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed.';
  }
}

const DEMO_STORAGE_KEY = 'careeros_demo_workspace_v1';
const DEMO_OPPS_KEY = 'careeros_demo_opps_v1';

function readStoredDemoWorkspace(): StudentWorkspace | null {
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StudentWorkspace;
    if (parsed && parsed.profile && parsed.profile.isDemo) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function readStoredDemoOpportunities(): Opportunity[] | null {
  try {
    const raw = window.localStorage.getItem(DEMO_OPPS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Opportunity[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

function writeStoredDemoWorkspace(ws: StudentWorkspace | null): void {
  try {
    if (!ws) {
      window.localStorage.removeItem(DEMO_STORAGE_KEY);
    } else if (ws.profile.isDemo) {
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(ws));
    }
  } catch {
    // Ignore storage quota errors
  }
}

function writeStoredDemoOpportunities(opps: Opportunity[] | null): void {
  try {
    if (!opps) {
      window.localStorage.removeItem(DEMO_OPPS_KEY);
    } else {
      window.localStorage.setItem(DEMO_OPPS_KEY, JSON.stringify(opps));
    }
  } catch {
    // Ignore storage quota errors
  }
}

function CareerOSApp() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [workspace, setWorkspace] = useState<StudentWorkspace | null>(null);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [activePage, setActivePage] = useState<AppPage>(() =>
    typeof window !== 'undefined' ? parsePageFromPath(window.location.pathname) : 'landing'
  );
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'register' | 'login'>('register');
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const pendingRegMetaRef = useRef<RegistrationMeta | undefined>(undefined);
  const authActionPendingRef = useRef(false);
  const activePageRef = useRef<AppPage>(activePage);
  const sessionRef = useRef<AuthSession | null>(session);
  const workspaceRef = useRef<StudentWorkspace | null>(workspace);

  activePageRef.current = activePage;
  sessionRef.current = session;
  workspaceRef.current = workspace;

  function navigateTo(page: AppPage, replace = false) {
    activePageRef.current = page;
    setActivePage(page);
    syncUrlToPage(page, replace);
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  }

  useEffect(() => {
    if (session?.isDemo && workspace) {
      writeStoredDemoWorkspace(workspace);
    }
  }, [session?.isDemo, workspace]);

  useEffect(() => {
    if (session?.isDemo && opportunities.length > 0) {
      writeStoredDemoOpportunities(opportunities);
    }
  }, [session?.isDemo, opportunities]);

  async function bootstrapDemoWorkspace(
    initialTab: AppPage = 'dashboard',
    replaceUrl = false
  ): Promise<void> {
    setGlobalError(null);
    let demoSession: AuthSession;
    let demoWorkspace: StudentWorkspace;
    let demoOpportunities: Opportunity[];

    try {
      const res = await startDemoSession();
      demoSession = res.session;
      demoWorkspace = readStoredDemoWorkspace() ?? res.workspace;
      demoOpportunities = readStoredDemoOpportunities() ?? res.opportunities;
    } catch {
      // Fallback for offline/static preview environments if backend is unreachable
      demoWorkspace = readStoredDemoWorkspace() ?? createDemoWorkspace();
      demoOpportunities = readStoredDemoOpportunities() ?? SAMPLE_OPPORTUNITIES;
      demoSession = {
        token: '',
        userId: demoWorkspace.profile.id,
        email: demoWorkspace.profile.email,
        name: demoWorkspace.profile.name,
        isDemo: true,
      };
    }

    setSession(demoSession);
    setWorkspace(demoWorkspace);
    setOpportunities(demoOpportunities);
    navigateTo(initialTab === 'landing' ? 'dashboard' : initialTab, replaceUrl);
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        setLoadingWorkspace(true);
        setGlobalError(null);
        try {
          const idToken = await user.getIdToken();
          const meta = pendingRegMetaRef.current;
          const triggeredAuthModal = authActionPendingRef.current;
          pendingRegMetaRef.current = undefined;
          authActionPendingRef.current = false;
          const loaded = await loadOrCreateStudentWorkspace(user, meta);
          setSession({
            token: idToken,
            userId: user.uid,
            email: user.email || loaded.workspace.profile.email,
            name: loaded.workspace.profile.name,
            isDemo: false,
          });
          setWorkspace(loaded.workspace);
          setOpportunities(loaded.opportunities);
          if (meta) {
            navigateTo('profile', true);
          } else if (triggeredAuthModal && activePageRef.current === 'landing') {
            navigateTo('dashboard', true);
          }
        } catch (err) {
          setGlobalError(
            err instanceof Error ? err.message : 'Failed to load student workspace from Firestore.'
          );
        } finally {
          setLoadingWorkspace(false);
          setAuthReady(true);
        }
      } else {
        const requestedPage = activePageRef.current;
        if (requestedPage !== 'landing' && (!sessionRef.current || !workspaceRef.current)) {
          setLoadingWorkspace(true);
          try {
            await bootstrapDemoWorkspace(requestedPage, true);
          } finally {
            setLoadingWorkspace(false);
          }
        }
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    function handlePopState() {
      const nextPage = parsePageFromPath(window.location.pathname);
      if (nextPage === 'landing') {
        activePageRef.current = 'landing';
        setActivePage('landing');
        return;
      }
      if (sessionRef.current && workspaceRef.current) {
        activePageRef.current = nextPage;
        setActivePage(nextPage);
      } else {
        void bootstrapDemoWorkspace(nextPage, true);
      }
    }

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  async function getActiveToken(): Promise<string> {
    if (firebaseUser) {
      return firebaseUser.getIdToken();
    }
    if (session?.token) {
      return session.token;
    }
    if (session?.isDemo) {
      const refreshed = await startDemoSession();
      setSession(refreshed.session);
      return refreshed.session.token;
    }
    throw new Error('No active session.');
  }

  async function handleStartDemo(initialTab: 'discovery' | 'dashboard' = 'dashboard') {
    setGlobalError(null);
    if (firebaseUser) {
      await signOut(auth);
    }
    await bootstrapDemoWorkspace(initialTab);
  }

  async function handleGetStarted() {
    setGlobalError(null);
    if (firebaseUser && session && workspace) {
      navigateTo('dashboard');
      return;
    }
    if (!firebaseUser && session?.isDemo && workspace) {
      navigateTo('dashboard');
      return;
    }
    await bootstrapDemoWorkspace('dashboard');
  }

  async function handleGoogleSignIn() {
    setGlobalError(null);
    authActionPendingRef.current = true;
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      authActionPendingRef.current = false;
      throw new Error(formatFirebaseAuthError(err));
    }
  }

  async function handleRegister(payload: {
    name: string;
    email: string;
    password: string;
    college: string;
    degree: string;
    branch: string;
    year: string;
  }) {
    setGlobalError(null);
    authActionPendingRef.current = true;
    pendingRegMetaRef.current = {
      name: payload.name,
      college: payload.college,
      degree: payload.degree,
      branch: payload.branch,
      year: payload.year,
    };
    try {
      const cred = await createUserWithEmailAndPassword(auth, payload.email.trim(), payload.password);
      await updateProfile(cred.user, { displayName: payload.name.trim() });
    } catch (err) {
      authActionPendingRef.current = false;
      pendingRegMetaRef.current = undefined;
      throw new Error(formatFirebaseAuthError(err));
    }
  }

  async function handleLogin(payload: { email: string; password: string }) {
    setGlobalError(null);
    authActionPendingRef.current = true;
    try {
      await signInWithEmailAndPassword(auth, payload.email.trim(), payload.password);
    } catch (err) {
      authActionPendingRef.current = false;
      throw new Error(formatFirebaseAuthError(err));
    }
  }

  async function handleLogout() {
    navigateTo('landing');
    setSession(null);
    setWorkspace(null);
    setOpportunities([]);
    if (firebaseUser) {
      await signOut(auth);
    }
  }

  async function handleResetDemo() {
    if (!session?.isDemo) return;
    setGlobalError(null);
    writeStoredDemoWorkspace(null);
    writeStoredDemoOpportunities(null);
    try {
      const token = await getActiveToken();
      const res = await resetDemoWorkspace(token);
      setWorkspace(res.workspace);
    } catch {
      setWorkspace(createDemoWorkspace());
      setOpportunities(SAMPLE_OPPORTUNITIES);
    }
  }

  async function handleSaveProfile(profile: StudentProfile) {
    if (!session || !workspace) return;
    if (session.isDemo) {
      const optimistic: StudentWorkspace = {
        ...workspace,
        profile: { ...profile, updatedAt: new Date().toISOString() },
      };
      setWorkspace(optimistic);
      if (session.token) {
        try {
          const res = await saveDemoProfile(session.token, profile);
          setWorkspace(res.workspace);
        } catch {
          // Keep optimistic local demo state if serverless store reset
        }
      }
      return;
    }
    await saveProfileToFirestore(session.userId, profile);
    setWorkspace({ ...workspace, profile: { ...profile, updatedAt: new Date().toISOString() } });
  }

  async function handleAnalyzeAnswers(answers: Record<string, string>) {
    if (!session || !workspace) return;
    const token = await getActiveToken();
    const res = await runCareerDiscoveryAI(token, answers, workspace.profile);
    const recommendations = res.recommendations ?? res.workspace?.recommendations ?? [];
    const nextCareer = workspace.selectedCareer || recommendations[0]?.title || '';
    if (session.isDemo) {
      setWorkspace({
        ...workspace,
        assessmentAnswers: answers,
        recommendations,
        selectedCareer: nextCareer,
      });
      return;
    }
    await saveAssessmentToFirestore(session.userId, answers, recommendations);
    if (!workspace.selectedCareer && nextCareer) {
      await saveSelectedCareerToFirestore(session.userId, nextCareer);
    }
    setWorkspace({
      ...workspace,
      assessmentAnswers: answers,
      recommendations,
      selectedCareer: nextCareer,
    });
  }

  async function handleSelectCareerAndBuildRoadmap(careerTitle: string) {
    if (!session || !workspace) return;
    const token = await getActiveToken();

    if (session.isDemo) {
      const optimisticWs = { ...workspace, selectedCareer: careerTitle };
      setWorkspace(optimisticWs);
      navigateTo('roadmap');
      if (token) {
        try {
          await selectDemoTargetCareer(token, careerTitle);
        } catch {
          // Keep local demo selection
        }
      }
      if (!workspace.roadmap || workspace.roadmap.careerTitle !== careerTitle) {
        const roadmapRes = await generateRoadmapAI(token, careerTitle, workspace.profile);
        setWorkspace({ ...optimisticWs, roadmap: roadmapRes.roadmap });
      }
      return;
    }

    await saveSelectedCareerToFirestore(session.userId, careerTitle);
    const updatedWs = { ...workspace, selectedCareer: careerTitle };
    setWorkspace(updatedWs);
    navigateTo('roadmap');

    if (!workspace.roadmap || workspace.roadmap.careerTitle !== careerTitle) {
      const roadmapRes = await generateRoadmapAI(token, careerTitle, workspace.profile);
      await saveRoadmapToFirestore(session.userId, roadmapRes.roadmap);
      setWorkspace({ ...updatedWs, roadmap: roadmapRes.roadmap });
    }
  }

  async function handleGenerateRoadmap(careerTitle: string) {
    if (!session || !workspace) return;
    const token = await getActiveToken();
    const res = await generateRoadmapAI(token, careerTitle, workspace.profile);
    if (session.isDemo) {
      setWorkspace({ ...workspace, selectedCareer: careerTitle, roadmap: res.roadmap });
      return;
    }
    await saveSelectedCareerToFirestore(session.userId, careerTitle);
    await saveRoadmapToFirestore(session.userId, res.roadmap);
    setWorkspace({ ...workspace, selectedCareer: careerTitle, roadmap: res.roadmap });
  }

  async function handleToggleRoadmapTask(taskId: string) {
    if (!session || !workspace?.roadmap) return;
    const updatedRoadmap = {
      ...workspace.roadmap,
      stages: workspace.roadmap.stages.map((stage) => ({
        ...stage,
        tasks: stage.tasks.map((task) =>
          task.id === taskId ? { ...task, completed: !task.completed } : task
        ),
      })),
    };
    setWorkspace({ ...workspace, roadmap: updatedRoadmap });
    try {
      if (session.isDemo) {
        if (session.token) {
          await saveDemoRoadmapProgress(session.token, updatedRoadmap).catch(() => {});
        }
      } else {
        await saveRoadmapToFirestore(session.userId, updatedRoadmap);
      }
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Unable to save roadmap progress.');
    }
  }

  async function handleAnalyzeSkillGap(careerTitle: string) {
    if (!session || !workspace) return;
    const token = await getActiveToken();
    const res = await analyzeSkillGapAI(token, careerTitle, workspace.profile);
    if (session.isDemo) {
      setWorkspace({ ...workspace, selectedCareer: careerTitle, skillGap: res.skillGap });
      return;
    }
    await saveSkillGapToFirestore(session.userId, res.skillGap, workspace.profile);
    setWorkspace({ ...workspace, skillGap: res.skillGap });
  }

  async function handleGenerateLearningPlan(careerTitle: string) {
    if (!session || !workspace) return;
    const token = await getActiveToken();
    const res = await generateLearningPlanAI(
      token,
      careerTitle,
      workspace.profile,
      workspace.skillGap
    );
    if (session.isDemo) {
      setWorkspace({ ...workspace, selectedCareer: careerTitle, learningPlan: res.learningPlan });
      return;
    }
    await saveLearningPlanToFirestore(session.userId, res.learningPlan);
    setWorkspace({ ...workspace, learningPlan: res.learningPlan });
  }

  async function handleUpdateLearningPlan(updatedPlan: LearningPlan) {
    if (!session || !workspace) return;
    setWorkspace({ ...workspace, learningPlan: updatedPlan });
    try {
      if (session.isDemo) {
        if (session.token) {
          await saveDemoLearningProgress(session.token, updatedPlan).catch(() => {});
        }
      } else {
        await saveLearningPlanToFirestore(session.userId, updatedPlan);
      }
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Unable to save learning progress.');
    }
  }

  async function handleToggleWeeklyGoal(goalId: string) {
    if (!workspace?.learningPlan) return;
    const updatedPlan: LearningPlan = {
      ...workspace.learningPlan,
      weeklyGoals: workspace.learningPlan.weeklyGoals.map((g) =>
        g.id === goalId ? { ...g, completed: !g.completed } : g
      ),
    };
    await handleUpdateLearningPlan(updatedPlan);
  }

  async function handleGenerateProjects(careerTitle: string) {
    if (!session || !workspace) return;
    const token = await getActiveToken();
    const res = await generateProjectsAI(
      token,
      careerTitle,
      workspace.profile,
      workspace.skillGap
    );
    if (session.isDemo) {
      setWorkspace({ ...workspace, selectedCareer: careerTitle, projects: res.projects });
      return;
    }
    await saveProjectPlanToFirestore(session.userId, res.projects, careerTitle);
    setWorkspace({ ...workspace, projects: res.projects });
  }

  async function handleUpdateProjects(updatedProjects: ProjectRecommendation[]) {
    if (!session || !workspace) return;
    setWorkspace({ ...workspace, projects: updatedProjects });
    try {
      if (session.isDemo) {
        if (session.token) {
          await saveDemoProjectsProgress(session.token, updatedProjects).catch(() => {});
        }
      } else {
        await saveProjectPlanToFirestore(
          session.userId,
          updatedProjects,
          workspace.selectedCareer
        );
      }
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Unable to save project progress.');
    }
  }

  async function handleAddOpportunity(payload: {
    title: string;
    category: Opportunity['category'];
    organizer: string;
    eligibility: string;
    deadline: string;
    applicationUrl: string;
  }) {
    if (!session) return;
    const newOpp: Opportunity = {
      id: `opp-${crypto.randomUUID()}`,
      title: payload.title.trim(),
      category: payload.category,
      organizer: payload.organizer.trim(),
      eligibility: payload.eligibility.trim(),
      deadline: payload.deadline.trim(),
      applicationUrl: payload.applicationUrl.trim(),
      isSample: false,
      saved: true,
      addedBy: session.name,
    };
    if (session.isDemo) {
      setOpportunities((prev) => [newOpp, ...prev]);
      if (session.token) {
        await createDemoVerifiedOpportunity(session.token, payload).catch(() => {});
      }
      return;
    }
    await addOpportunityToFirestore(session.userId, newOpp);
    setOpportunities((prev) => [newOpp, ...prev]);
  }

  async function handleToggleSaveOpportunity(id: string) {
    if (!session) return;
    if (session.isDemo) {
      setOpportunities((prev) =>
        prev.map((o) => (o.id === id ? { ...o, saved: !o.saved } : o))
      );
      if (session.token) {
        await toggleDemoSavedOpportunity(session.token, id).catch(() => {});
      }
      return;
    }
    const target = opportunities.find((o) => o.id === id);
    if (!target) return;
    await toggleOpportunityBookmarkInFirestore(session.userId, target);
    setOpportunities((prev) =>
      prev.map((o) => (o.id === id ? { ...o, saved: !o.saved } : o))
    );
  }

  async function handleDeleteOpportunity(id: string) {
    if (!session) return;
    if (session.isDemo) {
      setOpportunities((prev) => prev.filter((o) => o.id !== id));
      if (session.token) {
        await removeDemoOpportunity(session.token, id).catch(() => {});
      }
      return;
    }
    await deleteOpportunityFromFirestore(session.userId, id);
    setOpportunities((prev) => prev.filter((o) => o.id !== id));
  }

  async function handleUpsertApplication(application: ApplicationRecord) {
    if (!session || !workspace) return;
    if (session.isDemo) {
      setWorkspace((prev) => {
        if (!prev) return prev;
        const filtered = prev.applications.filter(
          (a) => a.opportunityId !== application.opportunityId
        );
        return { ...prev, applications: [application, ...filtered] };
      });
      if (session.token) {
        await saveDemoApplication(session.token, application).catch(() => {});
      }
      return;
    }
    await upsertApplicationInFirestore(session.userId, application);
    setWorkspace((prev) => {
      if (!prev) return prev;
      const filtered = prev.applications.filter(
        (a) => a.opportunityId !== application.opportunityId
      );
      return { ...prev, applications: [application, ...filtered] };
    });
  }

  async function handleDeleteApplication(opportunityId: string) {
    if (!session || !workspace) return;
    if (session.isDemo) {
      setWorkspace((prev) =>
        prev
          ? {
              ...prev,
              applications: prev.applications.filter((a) => a.opportunityId !== opportunityId),
            }
          : prev
      );
      if (session.token) {
        await removeDemoApplication(session.token, opportunityId).catch(() => {});
      }
      return;
    }
    await deleteApplicationFromFirestore(session.userId, opportunityId);
    setWorkspace((prev) =>
      prev
        ? {
            ...prev,
            applications: prev.applications.filter((a) => a.opportunityId !== opportunityId),
          }
        : prev
    );
  }

  async function handleSendAgentMessage(message: string) {
    if (!session || !workspace) return;
    const token = await getActiveToken();
    const res = await sendAgentMessageAI(token, message, workspace);
    if (session.isDemo) {
      setWorkspace({
        ...workspace,
        agentMessages: [...workspace.agentMessages, res.userEntry, res.assistantEntry],
      });
      return;
    }
    await saveChatTurnToFirestore(session.userId, res.userEntry, res.assistantEntry);
    setWorkspace({
      ...workspace,
      agentMessages: [...workspace.agentMessages, res.userEntry, res.assistantEntry],
    });
  }

  if (!authReady || loadingWorkspace) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-slate-600">
          <Loader2 className="w-6 h-6 animate-spin text-blue-700" />
          <p className="text-sm font-medium">Loading your CareerOS workspace...</p>
        </div>
      </div>
    );
  }

  const showLanding = activePage === 'landing' || !session || !workspace;

  return (
    <>
      {showLanding ? (
        <LandingPage
          onGetStarted={handleGetStarted}
          onExploreDemo={handleStartDemo}
          onOpenAuth={() => {
            if (firebaseUser && session && workspace) {
              navigateTo('dashboard');
            } else {
              setAuthModalMode('register');
              setAuthModalOpen(true);
            }
          }}
        />
      ) : (
        <WorkspaceShell
          activePage={activePage}
          workspace={workspace}
          onNavigate={navigateTo}
          onLogout={handleLogout}
          onResetDemo={handleResetDemo}
          onSwitchAccount={() => {
            setAuthModalMode('register');
            setAuthModalOpen(true);
          }}
        >
          {globalError && (
            <div className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700 flex items-center justify-between gap-4">
              <span>{globalError}</span>
              <button
                type="button"
                onClick={() => setGlobalError(null)}
                className="underline font-semibold cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          <motion.div
            key={activePage}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {activePage === 'dashboard' && (
              <StudentDashboard
                workspace={workspace}
                opportunities={opportunities}
                onNavigate={navigateTo}
                onToggleWeeklyGoal={handleToggleWeeklyGoal}
                onToggleRoadmapTask={handleToggleRoadmapTask}
              />
            )}

            {activePage === 'profile' && (
              <ProfileView profile={workspace.profile} onSaveProfile={handleSaveProfile} />
            )}

            {activePage === 'discovery' && (
              <CareerDiscoveryView
                initialAnswers={workspace.assessmentAnswers}
                recommendations={workspace.recommendations}
                selectedCareer={workspace.selectedCareer}
                onAnalyzeAnswers={handleAnalyzeAnswers}
                onSelectCareerAndBuildRoadmap={handleSelectCareerAndBuildRoadmap}
              />
            )}

            {activePage === 'roadmap' && (
              <RoadmapView
                selectedCareer={workspace.selectedCareer}
                recommendations={workspace.recommendations}
                roadmap={workspace.roadmap}
                onGenerateRoadmap={handleGenerateRoadmap}
                onToggleTask={handleToggleRoadmapTask}
              />
            )}

            {activePage === 'skill-gap' && (
              <SkillGapView
                selectedCareer={workspace.selectedCareer}
                currentSkills={workspace.profile.technicalSkills}
                skillGap={workspace.skillGap}
                onAnalyzeSkillGap={handleAnalyzeSkillGap}
                onNavigate={navigateTo}
              />
            )}

            {activePage === 'learning' && (
              <LearningView
                selectedCareer={workspace.selectedCareer}
                learningPlan={workspace.learningPlan}
                onGenerateLearningPlan={handleGenerateLearningPlan}
                onUpdateLearningPlan={handleUpdateLearningPlan}
              />
            )}

            {activePage === 'projects' && (
              <ProjectsView
                selectedCareer={workspace.selectedCareer}
                projects={workspace.projects}
                onGenerateProjects={handleGenerateProjects}
                onUpdateProjects={handleUpdateProjects}
              />
            )}

            {activePage === 'opportunities' && (
              <OpportunitiesView
                opportunities={opportunities}
                applications={workspace.applications}
                onAddOpportunity={handleAddOpportunity}
                onToggleSave={handleToggleSaveOpportunity}
                onDelete={handleDeleteOpportunity}
                onUpsertApplication={handleUpsertApplication}
                onDeleteApplication={handleDeleteApplication}
              />
            )}

            {activePage === 'agent' && (
              <AiAgentView workspace={workspace} onSendMessage={handleSendAgentMessage} />
            )}
          </motion.div>
        </WorkspaceShell>
      )}

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onGoogleSignIn={handleGoogleSignIn}
        onRegister={handleRegister}
        onLogin={handleLogin}
        onStartDemo={() => handleStartDemo('dashboard')}
      />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CareerOSApp />
    </ErrorBoundary>
  );
}

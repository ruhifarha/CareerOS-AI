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
    case 'auth/popup-closed-by-user':
      return 'Google Sign-In popup was closed before completing.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed.';
  }
}

function CareerOSApp() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [workspace, setWorkspace] = useState<StudentWorkspace | null>(null);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [activePage, setActivePage] = useState<AppPage>('landing');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'register' | 'login'>('register');
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const pendingRegMetaRef = useRef<RegistrationMeta | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        setLoadingWorkspace(true);
        setGlobalError(null);
        try {
          const idToken = await user.getIdToken();
          const meta = pendingRegMetaRef.current;
          pendingRegMetaRef.current = undefined;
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
          setActivePage((prev) => (meta ? 'profile' : prev === 'landing' ? 'dashboard' : prev));
        } catch (err) {
          setGlobalError(
            err instanceof Error ? err.message : 'Failed to load student workspace from Firestore.'
          );
        } finally {
          setLoadingWorkspace(false);
          setAuthReady(true);
        }
      } else {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  async function getActiveToken(): Promise<string> {
    if (firebaseUser) {
      return firebaseUser.getIdToken();
    }
    if (session?.token) {
      return session.token;
    }
    throw new Error('No active session.');
  }

  async function handleStartDemo(initialTab: 'discovery' | 'dashboard' = 'dashboard') {
    setGlobalError(null);
    if (firebaseUser) {
      await signOut(auth);
    }
    const res = await startDemoSession();
    setSession(res.session);
    setWorkspace(res.workspace);
    setOpportunities(res.opportunities);
    setActivePage(initialTab);
  }

  async function handleGoogleSignIn() {
    setGlobalError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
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
      pendingRegMetaRef.current = undefined;
      throw new Error(formatFirebaseAuthError(err));
    }
  }

  async function handleLogin(payload: { email: string; password: string }) {
    setGlobalError(null);
    try {
      await signInWithEmailAndPassword(auth, payload.email.trim(), payload.password);
    } catch (err) {
      throw new Error(formatFirebaseAuthError(err));
    }
  }

  async function handleLogout() {
    if (firebaseUser) {
      await signOut(auth);
    }
    setSession(null);
    setWorkspace(null);
    setOpportunities([]);
    setActivePage('landing');
  }

  async function handleResetDemo() {
    if (!session?.isDemo) return;
    setGlobalError(null);
    const res = await resetDemoWorkspace(session.token);
    setWorkspace(res.workspace);
  }

  async function handleSaveProfile(profile: StudentProfile) {
    if (!session || !workspace) return;
    if (session.isDemo) {
      const res = await saveDemoProfile(session.token, profile);
      setWorkspace(res.workspace);
      return;
    }
    await saveProfileToFirestore(session.userId, profile);
    setWorkspace({ ...workspace, profile: { ...profile, updatedAt: new Date().toISOString() } });
  }

  async function handleAnalyzeAnswers(answers: Record<string, string>) {
    if (!session || !workspace) return;
    const token = await getActiveToken();
    const res = await runCareerDiscoveryAI(token, answers, workspace.profile);
    if (session.isDemo && res.workspace) {
      setWorkspace(res.workspace);
      return;
    }
    const nextCareer = workspace.selectedCareer || res.recommendations[0]?.title || '';
    await saveAssessmentToFirestore(session.userId, answers, res.recommendations);
    if (!workspace.selectedCareer && nextCareer) {
      await saveSelectedCareerToFirestore(session.userId, nextCareer);
    }
    setWorkspace({
      ...workspace,
      assessmentAnswers: answers,
      recommendations: res.recommendations,
      selectedCareer: nextCareer,
    });
  }

  async function handleSelectCareerAndBuildRoadmap(careerTitle: string) {
    if (!session || !workspace) return;
    const token = await getActiveToken();

    if (session.isDemo) {
      const selectedRes = await selectDemoTargetCareer(token, careerTitle);
      setWorkspace(selectedRes.workspace);
      setActivePage('roadmap');
      if (
        !selectedRes.workspace.roadmap ||
        selectedRes.workspace.roadmap.careerTitle !== careerTitle
      ) {
        const roadmapRes = await generateRoadmapAI(
          token,
          careerTitle,
          selectedRes.workspace.profile
        );
        if (roadmapRes.workspace) setWorkspace(roadmapRes.workspace);
      }
      return;
    }

    await saveSelectedCareerToFirestore(session.userId, careerTitle);
    const updatedWs = { ...workspace, selectedCareer: careerTitle };
    setWorkspace(updatedWs);
    setActivePage('roadmap');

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
    if (session.isDemo && res.workspace) {
      setWorkspace(res.workspace);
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
        const res = await saveDemoRoadmapProgress(session.token, updatedRoadmap);
        setWorkspace(res.workspace);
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
    if (session.isDemo && res.workspace) {
      setWorkspace(res.workspace);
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
    if (session.isDemo && res.workspace) {
      setWorkspace(res.workspace);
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
        const res = await saveDemoLearningProgress(session.token, updatedPlan);
        setWorkspace(res.workspace);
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
    if (session.isDemo && res.workspace) {
      setWorkspace(res.workspace);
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
        const res = await saveDemoProjectsProgress(session.token, updatedProjects);
        setWorkspace(res.workspace);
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
    if (session.isDemo) {
      const res = await createDemoVerifiedOpportunity(session.token, payload);
      setOpportunities(res.opportunities);
      return;
    }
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
    await addOpportunityToFirestore(session.userId, newOpp);
    setOpportunities((prev) => [newOpp, ...prev]);
  }

  async function handleToggleSaveOpportunity(id: string) {
    if (!session) return;
    if (session.isDemo) {
      const res = await toggleDemoSavedOpportunity(session.token, id);
      setOpportunities(res.opportunities);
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
      const res = await removeDemoOpportunity(session.token, id);
      setOpportunities(res.opportunities);
      return;
    }
    await deleteOpportunityFromFirestore(session.userId, id);
    setOpportunities((prev) => prev.filter((o) => o.id !== id));
  }

  async function handleUpsertApplication(application: ApplicationRecord) {
    if (!session || !workspace) return;
    if (session.isDemo) {
      const res = await saveDemoApplication(session.token, application);
      setWorkspace(res.workspace);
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
      const res = await removeDemoApplication(session.token, opportunityId);
      setWorkspace(res.workspace);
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
    if (session.isDemo && res.workspace) {
      setWorkspace(res.workspace);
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
          onGetStarted={() => {
            setAuthModalMode('register');
            setAuthModalOpen(true);
          }}
          onExploreDemo={handleStartDemo}
        />
      ) : (
        <WorkspaceShell
          activePage={activePage}
          workspace={workspace}
          onNavigate={setActivePage}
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
                onNavigate={setActivePage}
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
                onNavigate={setActivePage}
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

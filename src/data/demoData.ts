import type { AssessmentQuestion, Opportunity, StudentWorkspace } from '../types/career.ts';

export const ASSESSMENT_QUESTIONS: AssessmentQuestion[] = [
  {
    id: 'q1',
    category: 'Core Interest',
    prompt: 'Which type of work keeps you engaged for hours without checking the clock?',
    options: [
      'Building interactive web or mobile products people use every day',
      'Analyzing messy datasets to uncover trends, metrics, and predictions',
      'Designing system architecture, APIs, cloud infrastructure, and performance',
      'Training machine learning models, AI workflows, and intelligent tools',
      'Defining product strategy, user research, and coordinating cross-functional launches',
    ],
  },
  {
    id: 'q2',
    category: 'Favourite Subjects',
    prompt: 'Which college coursework or technical topic did you enjoy most?',
    options: [
      'Web Development, UI Engineering, and Human-Computer Interaction',
      'Data Structures, Algorithms, Operating Systems, and Distributed Systems',
      'Probability, Statistics, Linear Algebra, and Data Mining',
      'Artificial Intelligence, Natural Language Processing, and Neural Networks',
      'Software Engineering Management, Economics, and Design Thinking',
    ],
  },
  {
    id: 'q3',
    category: 'Natural Strengths',
    prompt: 'When joining a student hackathon team, which role do teammates naturally rely on you for?',
    options: [
      'Shipping a polished, responsive frontend and end-to-end user flows',
      'Designing the database schema, authentication, and backend endpoints',
      'Building the AI prompt pipelines, RAG evaluation, or ML scoring logic',
      'Cleaning data, building dashboards, and presenting measurable insights',
      'Structuring the pitch, scoping the MVP, and unblocking the whole team',
    ],
  },
  {
    id: 'q4',
    category: 'Problem Solving',
    prompt: 'How do you prefer to approach an unfamiliar technical challenge?',
    options: [
      'Sketch the user experience first, prototype rapidly, and iterate visually',
      'Break the system into inputs, contracts, failure modes, and clean abstractions',
      'Run experiments with notebooks, hypotheses, and quantitative benchmarks',
      'Read research papers or docs, test model behavior, and refine evaluation sets',
      'Interview users to understand the root pain point before writing code',
    ],
  },
  {
    id: 'q5',
    category: 'Learning Preference',
    prompt: 'What kind of artifact feels most rewarding at the end of a semester?',
    options: [
      'A live deployed application with real users and crisp UX',
      'A high-throughput API or developer tool with strong test coverage',
      'An applied AI assistant or multimodal workflow solving a real bottleneck',
      'An interactive analytics report or predictive model with clear accuracy gains',
      'A validated product spec and launch case study with user adoption metrics',
    ],
  },
  {
    id: 'q6',
    category: 'Work Rhythm',
    prompt: 'Which daily engineering rhythm appeals to you most?',
    options: [
      'Fast visual feedback loops, component craft, and product polish',
      'Deep focus on reliability, security, data modeling, and scalability',
      'Iterative experimentation, data hygiene, and statistical storytelling',
      'Blending software engineering with LLM orchestration and evaluation',
      'Bridging engineering, design, and business priorities every day',
    ],
  },
  {
    id: 'q7',
    category: 'Collaboration Style',
    prompt: 'What level of user and stakeholder interaction do you want in your first role?',
    options: [
      'Frequent collaboration with designers and product leads on user experience',
      'Mostly engineering-to-engineering deep technical collaboration',
      'Presenting data findings and recommendations to product and leadership teams',
      'Working closely with applied researchers and product engineers',
      'Leading customer discovery, roadmap alignment, and cross-team execution',
    ],
  },
  {
    id: 'q8',
    category: 'Environment',
    prompt: 'What type of organization aligns best with your target internship or graduate role?',
    options: [
      'Fast-moving AI-native or SaaS startup where you wear multiple hats',
      'Established technology company with strong mentorship and engineering rigor',
      'Research lab or applied AI team pushing frontier capabilities',
      'Data-driven fintech, e-commerce, or enterprise analytics organization',
      'Product-led B2B platform with clear ownership over customer workflows',
    ],
  },
  {
    id: 'q9',
    category: 'Skill Comfort',
    prompt: 'Where do you feel most confident right now with your current skills?',
    options: [
      'TypeScript, React, HTML/CSS, and frontend state management',
      'Python, SQL, data visualization, and exploratory analysis',
      'Node.js, REST APIs, relational databases, and Git workflows',
      'Python, PyTorch/scikit-learn basics, and prompt engineering',
      'Structured communication, user interviews, wireframing, and roadmapping',
    ],
  },
  {
    id: 'q10',
    category: 'Two-Year Goal',
    prompt: 'Where do you see yourself two years after graduation?',
    options: [
      'Senior-track Full-Stack or Product Engineer owning critical user features',
      'Backend / Cloud Platform Engineer designing resilient distributed services',
      'Applied AI Engineer shipping reliable LLM-powered products in production',
      'Data Scientist or Analytics Engineer shaping product decisions with models',
      'Associate Product Manager driving strategy for technical software products',
    ],
  },
];

export const SAMPLE_OPPORTUNITIES: Opportunity[] = [
  {
    id: 'sample-opp-1',
    title: 'University Spring Applied AI Hackathon (Sample)',
    category: 'Hackathon',
    organizer: 'Campus Tech Collective (Demo Organizer)',
    eligibility: 'Undergraduate & final-year students across engineering and design',
    deadline: '2026-04-18',
    applicationUrl: 'https://example.org/sample-ai-hackathon',
    isSample: true,
    saved: true,
    addedBy: 'CareerOS Demo Catalog',
  },
  {
    id: 'sample-opp-2',
    title: 'Summer Software Engineering Internship Cohort (Sample)',
    category: 'Internship',
    organizer: 'Northstar Cloud Systems (Demo Organizer)',
    eligibility: '3rd & Final Year B.Tech / B.S. CS or related branches',
    deadline: '2026-03-30',
    applicationUrl: 'https://example.org/sample-swe-internship',
    isSample: true,
    saved: false,
    addedBy: 'CareerOS Demo Catalog',
  },
  {
    id: 'sample-opp-3',
    title: 'Production System Design & API Security Workshop (Sample)',
    category: 'Workshop',
    organizer: 'Open Systems Student Guild (Demo Organizer)',
    eligibility: 'Open to all college students with basic Git & web knowledge',
    deadline: '2026-03-22',
    applicationUrl: 'https://example.org/sample-system-design-workshop',
    isSample: true,
    saved: true,
    addedBy: 'CareerOS Demo Catalog',
  },
  {
    id: 'sample-opp-4',
    title: 'National Collegiate Data & Product Case Challenge (Sample)',
    category: 'Competition',
    organizer: 'Analytics & Product Society (Demo Organizer)',
    eligibility: 'Teams of 2-4 current university students',
    deadline: '2026-04-05',
    applicationUrl: 'https://example.org/sample-case-challenge',
    isSample: true,
    saved: false,
    addedBy: 'CareerOS Demo Catalog',
  },
];

export function createDemoWorkspace(): StudentWorkspace {
  return {
    profile: {
      id: 'demo-student',
      name: 'Maya Lin',
      email: 'maya.lin@demo.edu',
      college: 'Pacific Institute of Technology (Demo)',
      degree: 'B.Tech',
      branch: 'Computer Science & Engineering',
      year: 'Final Year',
      technicalSkills: ['TypeScript', 'React', 'Python', 'SQL', 'Git', 'REST APIs'],
      softSkills: ['Technical Writing', 'Problem Decomposition', 'Team Collaboration', 'Presentation'],
      interests: ['AI Applications', 'Developer Tools', 'Full-Stack Architecture', 'EdTech'],
      careerGoals:
        'Transition from academic coursework to an entry-level Full-Stack AI Engineer role with strong system design and production deployment skills before graduation.',
      weeklyHoursAvailable: 14,
      isDemo: true,
      updatedAt: new Date().toISOString(),
    },
    assessmentAnswers: {
      q1: 'Building interactive web or mobile products people use every day',
      q2: 'Web Development, UI Engineering, and Human-Computer Interaction',
      q3: 'Shipping a polished, responsive frontend and end-to-end user flows',
      q4: 'Break the system into inputs, contracts, failure modes, and clean abstractions',
      q5: 'A live deployed application with real users and crisp UX',
      q6: 'Blending software engineering with LLM orchestration and evaluation',
      q7: 'Frequent collaboration with designers and product leads on user experience',
      q8: 'Fast-moving AI-native or SaaS startup where you wear multiple hats',
      q9: 'TypeScript, React, HTML/CSS, and frontend state management',
      q10: 'Applied AI Engineer shipping reliable LLM-powered products in production',
    },
    recommendations: [
      {
        id: 'rec-1',
        title: 'Full-Stack AI Product Engineer',
        matchPercentage: 92,
        summary:
          'Combines TypeScript/React product craft with server-side LLM orchestration, structured outputs, and reliable backend APIs.',
        whyRecommended:
          'Your existing TypeScript, React, Python, and REST API foundation aligns directly with shipping end-to-end AI-powered user workflows.',
        requiredSkills: [
          'TypeScript',
          'React',
          'Node.js & Express',
          'PostgreSQL / Schema Design',
          'LLM Structured Outputs & Evals',
          'Automated Testing',
          'Cloud Deployment & Docker',
        ],
        growthOutlook: 'High demand across product-led SaaS and AI-native startups',
        entryRoles: ['Full-Stack Engineer (AI)', 'Product Engineer', 'Associate Software Engineer'],
      },
      {
        id: 'rec-2',
        title: 'Backend & Distributed Systems Engineer',
        matchPercentage: 81,
        summary:
          'Focuses on resilient APIs, authentication, databases, caching, and scalable cloud infrastructure.',
        whyRecommended:
          'Your preference for clean system abstractions, SQL background, and Python experience translates well to backend platform teams.',
        requiredSkills: [
          'Node.js or Go',
          'SQL & Indexing',
          'Redis Caching',
          'System Design',
          'Docker & CI/CD',
          'Observability & Logging',
        ],
        growthOutlook: 'Steady, foundational hiring across mid-to-large engineering organizations',
        entryRoles: ['Backend Engineer I', 'Platform Engineer', 'Cloud Associate'],
      },
      {
        id: 'rec-3',
        title: 'Technical Associate Product Manager',
        matchPercentage: 76,
        summary:
          'Bridges user discovery, data metrics, and technical execution to guide software roadmaps.',
        whyRecommended:
          'Strong technical writing, presentation skills, and user-centric product instincts position you well for technical PM tracks.',
        requiredSkills: [
          'SQL & Product Analytics',
          'User Research',
          'PRD & Spec Writing',
          'A/B Experimentation',
          'API Literacy',
        ],
        growthOutlook: 'Competitive rotational APM programs at product-led software firms',
        entryRoles: ['Associate Product Manager', 'Technical Product Analyst'],
      },
    ],
    selectedCareer: 'Full-Stack AI Product Engineer',
    roadmap: {
      careerTitle: 'Full-Stack AI Product Engineer',
      totalDuration: '14 Weeks',
      stages: [
        {
          stage: 'Beginner',
          duration: '4 Weeks',
          focus: 'Backend Contracts, Relational Data & Type-Safe APIs',
          tasks: [
            {
              id: 'task-b1',
              title: 'Master REST API Architecture & Input Validation',
              description:
                'Build Express endpoints with request schema validation, proper HTTP status codes, and structured error envelopes.',
              skills: ['Node.js & Express', 'REST APIs', 'Validation'],
              course: 'Full Stack Open – Node.js & Express Modules',
              estimatedHours: 10,
              completed: true,
            },
            {
              id: 'task-b2',
              title: 'Relational Schema Design & SQL Indexing',
              description:
                'Design normalized tables, foreign key constraints, and parameterized queries to prevent bottlenecks.',
              skills: ['SQL', 'PostgreSQL / Schema Design'],
              course: 'CMU Intro to Database Systems / PostgreSQL Docs',
              estimatedHours: 12,
              completed: true,
            },
            {
              id: 'task-b3',
              title: 'Authentication & Secure Session Flows',
              description:
                'Implement password hashing, signed tokens, protected middleware, and ownership checks.',
              skills: ['Auth & Security', 'Node.js & Express'],
              course: 'OWASP Application Security Foundations',
              estimatedHours: 8,
              completed: false,
            },
          ],
        },
        {
          stage: 'Intermediate',
          duration: '5 Weeks',
          focus: 'Applied LLM Integration, Streaming & Evaluation',
          tasks: [
            {
              id: 'task-i1',
              title: 'Structured JSON Schemas & Grounded AI Endpoints',
              description:
                'Use Gemini responseSchema and server-side system instructions to produce reliable structured outputs.',
              skills: ['LLM Structured Outputs & Evals', 'TypeScript'],
              course: 'Google Gemini API Developer Guide & Structured Outputs',
              estimatedHours: 12,
              completed: false,
            },
            {
              id: 'task-i2',
              title: 'Integration Testing with Vitest & Playwright',
              description:
                'Write automated API contract tests and critical end-to-end UI regression suites.',
              skills: ['Automated Testing', 'React'],
              course: 'Testing JavaScript & Modern E2E Workflows',
              estimatedHours: 10,
              completed: false,
            },
          ],
        },
        {
          stage: 'Advanced',
          duration: '5 Weeks',
          focus: 'Containerization, Observability & Capstone Launch',
          tasks: [
            {
              id: 'task-a1',
              title: 'Containerize & Deploy Full-Stack Service with CI/CD',
              description:
                'Package frontend and Node.js API in a clean Docker workflow with automated lint and build checks.',
              skills: ['Cloud Deployment & Docker', 'CI/CD'],
              course: 'Docker & Cloud Run Production Essentials',
              estimatedHours: 12,
              completed: false,
            },
            {
              id: 'task-a2',
              title: 'Prompt Evaluation Harness & Latency Profiling',
              description:
                'Measure response quality across 25 test cases and optimize token latency with streaming.',
              skills: ['LLM Structured Outputs & Evals', 'Performance'],
              course: 'Applied AI Engineering Evaluation Playbook',
              estimatedHours: 14,
              completed: false,
            },
          ],
        },
      ],
    },
    skillGap: {
      careerTitle: 'Full-Stack AI Product Engineer',
      readinessScore: 62,
      learnedSkills: [
        { skill: 'TypeScript', category: 'Frontend & Core', currentLevel: 82, requiredLevel: 85 },
        { skill: 'React', category: 'Frontend & Core', currentLevel: 80, requiredLevel: 85 },
        { skill: 'Python', category: 'Scripting & AI', currentLevel: 74, requiredLevel: 75 },
        { skill: 'SQL', category: 'Data Layer', currentLevel: 68, requiredLevel: 80 },
        { skill: 'REST APIs', category: 'Backend', currentLevel: 72, requiredLevel: 85 },
      ],
      missingSkills: [
        {
          skill: 'Node.js & Express Security Patterns',
          priority: 'High',
          currentLevel: 35,
          targetLevel: 80,
          reason: 'Essential for owning server-side API proxies, auth checks, and rate-limited AI calls.',
        },
        {
          skill: 'LLM Structured Outputs & Evals',
          priority: 'High',
          currentLevel: 25,
          targetLevel: 80,
          reason: 'Differentiates production AI engineers from basic prompt experimentation.',
        },
        {
          skill: 'Automated Testing (API & E2E)',
          priority: 'Medium',
          currentLevel: 30,
          targetLevel: 75,
          reason: 'Expected in final-year technical interviews and production engineering teams.',
        },
        {
          skill: 'Cloud Deployment & Docker',
          priority: 'Foundational',
          currentLevel: 20,
          targetLevel: 70,
          reason: 'Needed to ship live portfolio demos that recruiters can reliably test.',
        },
      ],
      nextToLearn: [
        'Server-side Node.js authentication & validation middleware',
        'Structured JSON schema generation with Gemini API',
        'Automated integration testing before capstone deployment',
      ],
    },
    learningPlan: {
      careerTitle: 'Full-Stack AI Product Engineer',
      resources: [
        {
          id: 'res-1',
          title: 'Full Stack Open – Part 3 & 4 (Node, Express, Testing)',
          provider: 'University of Helsinki',
          type: 'Course',
          duration: '12 hours',
          targetSkill: 'Node.js & Express Security Patterns',
          url: 'https://fullstackopen.com/en/',
          completed: true,
        },
        {
          id: 'res-2',
          title: 'Gemini API Structured Outputs & Thinking Config Guide',
          provider: 'Google AI for Developers',
          type: 'Documentation',
          duration: '4 hours',
          targetSkill: 'LLM Structured Outputs & Evals',
          url: 'https://ai.google.dev/gemini-api/docs',
          completed: false,
        },
        {
          id: 'res-3',
          title: 'Designing Data-Intensive Applications (Chapters 1–4)',
          provider: 'Martin Kleppmann',
          type: 'Book',
          duration: '10 hours',
          targetSkill: 'PostgreSQL / Schema Design',
          url: 'https://dataintensive.net/',
          completed: false,
        },
        {
          id: 'res-4',
          title: 'SQLBolt Interactive Query & Joins Practice',
          provider: 'SQLBolt',
          type: 'Interactive',
          duration: '3 hours',
          targetSkill: 'SQL',
          url: 'https://sqlbolt.com/',
          completed: false,
        },
      ],
      dailySchedule: [
        {
          day: 'Monday',
          focus: 'Backend Architecture',
          durationMinutes: 90,
          task: 'Implement Express validation middleware and typed error responses.',
        },
        {
          day: 'Tuesday',
          focus: 'Database & SQL',
          durationMinutes: 90,
          task: 'Write parameterized queries and analyze query plans on sample schemas.',
        },
        {
          day: 'Wednesday',
          focus: 'Applied AI Integration',
          durationMinutes: 120,
          task: 'Build a Gemini structured-output endpoint and verify schema compliance.',
        },
        {
          day: 'Thursday',
          focus: 'Automated Testing',
          durationMinutes: 90,
          task: 'Add API route tests for happy paths and invalid payload edge cases.',
        },
        {
          day: 'Friday',
          focus: 'Portfolio Project Build',
          durationMinutes: 120,
          task: 'Ship one vertical slice of your active portfolio project and commit cleanly.',
        },
        {
          day: 'Saturday',
          focus: 'Mock Interview & Review',
          durationMinutes: 150,
          task: 'Solve 2 DSA problems and document weekly architecture learnings.',
        },
      ],
      weeklyGoals: [
        {
          id: 'wg-1',
          title: 'Complete auth & input validation milestone in Roadmap',
          targetHours: 6,
          completed: false,
        },
        {
          id: 'wg-2',
          title: 'Ship structured JSON Gemini route with proper error states',
          targetHours: 4,
          completed: true,
        },
        {
          id: 'wg-3',
          title: 'Solve 4 SQL + backend debugging challenges',
          targetHours: 4,
          completed: false,
        },
      ],
      challenges: [
        {
          id: 'ch-1',
          title: 'Type-Safe Rate-Limited API Proxy',
          difficulty: 'Intermediate',
          skill: 'Node.js & Express',
          prompt:
            'Build an Express endpoint that validates a JSON body, enforces an in-memory per-user sliding window rate limit, and returns structured error codes.',
          deliverable: 'Working /api/proxy route + 3 test assertions covering 200, 400, and 429 responses.',
          completed: false,
        },
        {
          id: 'ch-2',
          title: 'Deterministic Rubric Evaluator',
          difficulty: 'Intermediate',
          skill: 'LLM Structured Outputs & Evals',
          prompt:
            'Write a server script that scores 5 sample student resumes against a job description using responseSchema and outputs consistent JSON scores.',
          deliverable: 'JSON evaluation report comparing prompt consistency across runs.',
          completed: false,
        },
      ],
    },
    projects: [
      {
        id: 'proj-1',
        title: 'Syllabus-to-Study-Sprint Planner',
        difficulty: 'Intermediate',
        summary:
          'Upload a course syllabus or topic list and generate a week-by-week study schedule with spaced repetition checkpoints and quiz prompts.',
        technologies: ['React', 'TypeScript', 'Node.js', 'Gemini API', 'SQL'],
        expectedOutcomes: [
          'Demonstrates full-stack TypeScript ownership and structured AI outputs',
          'Includes persistent completion tracking and exportable study calendar',
          'Strong talking point for product & AI engineering interviews',
        ],
        steps: [
          {
            id: 'p1-s1',
            title: 'Define syllabus & sprint data schema',
            detail: 'Create typed entities for Courses, Weekly Modules, and Checkpoints.',
            completed: true,
          },
          {
            id: 'p1-s2',
            title: 'Implement server-side Gemini parser endpoint',
            detail: 'Use responseSchema to convert pasted syllabus text into structured weekly milestones.',
            completed: false,
          },
          {
            id: 'p1-s3',
            title: 'Build interactive sprint tracker UI',
            detail: 'Allow students to check off topics, adjust study hours, and recalculate remaining weeks.',
            completed: false,
          },
          {
            id: 'p1-s4',
            title: 'Deploy live demo & write architecture README',
            detail: 'Document API contracts, prompt design, and tradeoffs in a clean GitHub README.',
            completed: false,
          },
        ],
      },
      {
        id: 'proj-2',
        title: 'API Latency & Schema Regression Guard',
        difficulty: 'Advanced',
        summary:
          'A developer tool that runs automated contract checks against REST and AI endpoints, flagging schema drift and latency regressions.',
        technologies: ['TypeScript', 'Express', 'PostgreSQL', 'Docker'],
        expectedOutcomes: [
          'Proves strong backend reliability and testing instincts',
          'Shows recruiters you think about observability and failure modes',
        ],
        steps: [
          {
            id: 'p2-s1',
            title: 'Build configurable endpoint runner',
            detail: 'Execute timed HTTP checks with payload validation.',
            completed: false,
          },
          {
            id: 'p2-s2',
            title: 'Store historical latency percentiles',
            detail: 'Track p50/p95 trends in SQL and highlight regressions.',
            completed: false,
          },
          {
            id: 'p2-s3',
            title: 'Create diff viewer for schema changes',
            detail: 'Display exact missing or mismatched JSON fields.',
            completed: false,
          },
        ],
      },
      {
        id: 'proj-3',
        title: 'Campus Placement Peer Mock-Interview Hub',
        difficulty: 'Beginner',
        summary:
          'Structured peer feedback tracker where final-year students log DSA and behavioral mock rounds and track improvement over time.',
        technologies: ['React', 'TypeScript', 'Node.js', 'Tailwind CSS'],
        expectedOutcomes: [
          'Clean CRUD architecture with actionable analytics charts',
          'Fast to ship in 1 weekend while demonstrating clean UX polish',
        ],
        steps: [
          {
            id: 'p3-s1',
            title: 'Design interview rubric & logging form',
            detail: 'Capture topic, difficulty, confidence score, and follow-up notes.',
            completed: false,
          },
          {
            id: 'p3-s2',
            title: 'Build category breakdown charts',
            detail: 'Visualize weak topics across Arrays, Graphs, System Design, and Behavioral.',
            completed: false,
          },
        ],
      },
    ],
    applications: [
      {
        id: 'app-sample-1',
        opportunityId: 'sample-opp-1',
        opportunityTitle: 'University Spring Applied AI Hackathon (Sample)',
        organizer: 'Campus Tech Collective (Demo Organizer)',
        category: 'Hackathon',
        status: 'Applied',
        notes: 'Submitted team abstract for Syllabus-to-Study-Sprint Planner prototype.',
        appliedDate: '2026-03-10',
        applicationUrl: 'https://example.org/sample-ai-hackathon',
        updatedAt: new Date().toISOString(),
      },
    ],
    agentMessages: [
      {
        id: 'msg-welcome',
        role: 'assistant',
        content:
          "Hi Maya — I've reviewed your Final Year Computer Science profile, your selected target of **Full-Stack AI Product Engineer**, and your current **62% readiness score**.\n\nYou've already completed 2 of 3 Beginner roadmap milestones (REST APIs & SQL Schema Design). Your highest-leverage next step this week is finishing **Authentication & Secure Session Flows** and building the **Structured JSON Gemini route** for your Syllabus-to-Study-Sprint project.\n\nAsk me anything about what to study next, how to tailor your resume, or ask me to generate a custom 7-day sprint plan.",
        timestamp: new Date().toISOString(),
      },
    ],
  };
}

// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

// The owner's rules (D-208). Every page that states a price or a refund uses
// these. The amount charged is set by backend/data/servicePricing.json;
// scripts/service-prices.mjs stops the build when the two differ.
export const PRICE_RULE = 'Any extra is agreed with you before work starts.'
export const REFUND_RULE = 'Full refund if work has not started and you ask within 3 days of payment. Full refund if I do not deliver, with no time limit.'

export const servicesData = [
  {
    slug: 'frontend-development',
    exampleSlug: 'instax',
    path: '/frontend-development',
    title: 'Frontend Development',
    category: 'Build Services',
    priceLabel: 'Starting at ₹1,499',
    checkoutLabel: '₹1,499',
    amount: 1499,
    summary:
      'Modern, responsive frontend experiences with clean component architecture and performance-focused implementation.',
    outcomePromise: 'Production-ready responsive frontend modules with clear handover in 3-5 days for basic scope.',
    features: [
      'React and Tailwind development',
      'Responsive layout and interaction design',
      'Performance and accessibility-first delivery',
    ],
    deliverables: [
      'Production-ready frontend code',
      'Reusable components and clean structure',
      'Deployment support and handover notes',
    ],
    youProvide: [
      'Design references or rough wireframes',
      'Feature list and content copy',
      'Brand colors or style direction',
    ],
    bestFor: [
      'Landing pages and portfolios',
      'Dashboards and admin interfaces',
      'MVP frontend for startups',
    ],
    whoThisIsFor: [
      'Founders needing a polished MVP frontend quickly',
      'Teams with backend ready but frontend pending',
      'Developers requiring component-level UI delivery',
    ],
    expectedResults: [
      'Responsive frontend that works cleanly across devices',
      'Reusable component structure for faster iterations',
      'Better perceived quality and usability for users',
    ],
    exactDeliverables: [
      'Frontend implementation for agreed pages/modules',
      'Reusable components and project structure',
      'Deployment support and handover notes',
    ],
    deliveryWindow: 'Basic agreed scope delivered in 3-5 days.',
    supportLevel: 'Bug-fix support window after initial delivery',
    comparisonDeliverable: 'Responsive frontend module delivery',
    proofArtifact: {
      type: 'github',
      label: 'See frontend delivery examples',
      url: 'https://github.com/ggauravky',
      summary: 'Check code quality, component structure, and deployment readiness in live repositories.',
    },
    pricingFaq: [
      { question: 'What is included?', answer: 'Responsive UI build, component architecture, and deployment-ready handover for agreed scope.' },
      { question: 'What is not included?', answer: 'Backend APIs, copywriting, and unlimited new pages are excluded from base pricing.' },
      { question: 'Revisions?', answer: 'One structured revision pass is included for approved scope items.' },
      { question: 'Delivery window?', answer: 'Basic scope is usually delivered in 3-5 days based on complexity.' },
      { question: 'Refund or reschedule?', answer: `Reschedule before development starts is allowed. ${REFUND_RULE}` },
    ],
    timeline: 'Basic scope in 3-5 days',
  },
  {
    slug: 'backend-development',
    exampleSlug: 'truecert',
    path: '/backend-development',
    title: 'Backend Development',
    category: 'Build Services',
    priceLabel: 'Starting at ₹1,499',
    checkoutLabel: '₹1,499',
    amount: 1499,
    summary:
      'Reliable backend systems with API design, authentication, validation, and production-focused architecture.',
    outcomePromise: 'Ship secure API modules with validation and logging baseline in 3-6 days.',
    features: [
      'REST API development with Node.js and Express',
      'Database modeling and integration',
      'Validation, rate limiting, and secure patterns',
    ],
    deliverables: [
      'API endpoints with clear contract',
      'Database integration and data models',
      'Error handling and logging baseline',
    ],
    youProvide: [
      'Feature scope and required endpoints',
      'Preferred database and deployment target',
      'Any existing codebase context',
    ],
    bestFor: [
      'Portfolio backend upgrades',
      'MVP API development',
      'System cleanup and hardening',
    ],
    whoThisIsFor: [
      'Teams needing reliable API setup for product launches',
      'Developers upgrading insecure or unstructured backend code',
      'MVPs requiring fast, maintainable backend delivery',
    ],
    expectedResults: [
      'Cleaner API contract and predictable request handling',
      'Safer backend behavior with validation and rate limiting',
      'Faster iteration with structured data models',
    ],
    exactDeliverables: [
      'API endpoint implementation for agreed scope',
      'Database model and integration setup',
      'Baseline logging and error-handling structure',
    ],
    deliveryWindow: 'Core API module delivered in 3-6 days.',
    supportLevel: 'Stability check support after first delivery',
    comparisonDeliverable: 'API module + secure baseline',
    proofArtifact: {
      type: 'github',
      label: 'Inspect backend architecture samples',
      url: 'https://github.com/ggauravky',
      summary: 'Review endpoint design, data models, and security patterns in production-style repos.',
    },
    pricingFaq: [
      { question: 'What is included?', answer: 'API development, database integration, and secure backend baseline for agreed modules.' },
      { question: 'What is not included?', answer: 'Third-party paid service costs, hosting bills, and full product maintenance are excluded.' },
      { question: 'Revisions?', answer: 'One revision pass is included for defined API scope and accepted requirements.' },
      { question: 'Delivery window?', answer: 'Core modules are typically delivered in 3-6 days depending on scope.' },
      { question: 'Refund or reschedule?', answer: `Reschedule before coding starts is allowed. ${REFUND_RULE}` },
    ],
    timeline: 'Core API module in 3-6 days',
  },
  {
    slug: 'fullstack-development',
    exampleSlug: 'buildmyteam',
    path: '/full-stack-development',
    title: 'Full Stack Development',
    category: 'Build Services',
    priceLabel: 'Starting at ₹3,499',
    checkoutLabel: '₹3,499',
    amount: 3499,
    summary:
      'End-to-end development from UI to APIs with practical product thinking, deployment support, and production readiness.',
    outcomePromise: 'Receive a functional full-stack scope with phased milestones and deployment support.',
    features: [
      'Frontend + backend integration',
      'Authentication and protected workflows',
      'Deployment-ready project setup',
    ],
    deliverables: [
      'Working full stack product scope',
      'Structured codebase with documentation',
      'Launch support and QA checklist',
    ],
    youProvide: [
      'Problem statement and target users',
      'Feature priorities and timeline',
      'Any design or brand inputs',
    ],
    bestFor: [
      'Startup MVPs',
      'Freelance product builds',
      'Portfolio-grade full stack projects',
    ],
    whoThisIsFor: [
      'Founders building MVPs with tight timelines',
      'Clients needing one owner across frontend and backend',
      'Teams wanting launch-ready product scope',
    ],
    expectedResults: [
      'Integrated frontend-backend product flow',
      'Authentication and protected workflows configured correctly',
      'Clear deployment and handover path for launch',
    ],
    exactDeliverables: [
      'Agreed end-to-end feature scope implementation',
      'Structured codebase with handover documentation',
      'Launch support with QA checklist',
    ],
    deliveryWindow: 'Delivered in milestone phases based on approved scope.',
    supportLevel: 'Milestone review support across delivery cycle',
    comparisonDeliverable: 'End-to-end MVP scope',
    proofArtifact: {
      type: 'github',
      label: 'Open full stack project proof',
      url: 'https://github.com/ggauravky',
      summary: 'Check real full stack repositories and architecture decisions before booking.',
    },
    pricingFaq: [
      { question: 'What is included?', answer: 'Frontend + backend implementation for agreed MVP scope with milestone-based delivery.' },
      { question: 'What is not included?', answer: 'Unlimited new features, external vendor subscriptions, and long-term support retainers are excluded.' },
      { question: 'Revisions?', answer: 'One structured revision round per milestone is included for agreed scope.' },
      { question: 'Delivery window?', answer: 'Delivery is milestone-based; exact dates depend on final feature scope.' },
      { question: 'Refund or reschedule?', answer: `Reschedule is possible before milestone start. ${REFUND_RULE}` },
    ],
    timeline: 'Delivery in phased milestones',
  },
  {
    slug: 'ai-data-guidance',
    exampleSlug: 'insightaudio',
    path: '/ai-data-science-guidance',
    title: 'AI / Data Science Guidance',
    category: 'Specialized Guidance',
    priceLabel: 'Starting at ₹499',
    checkoutLabel: '₹499',
    amount: 499,
    summary:
      'Applied guidance for ML and data science projects including roadmap, experimentation, and practical implementation strategy.',
    outcomePromise: 'Get a practical execution plan and experiment strategy within 48 hours.',
    features: [
      'Problem framing and approach selection',
      'Dataset and experiment strategy',
      'Model evaluation and improvement direction',
    ],
    deliverables: [
      'Project execution plan',
      'Experiment checklist and metrics strategy',
      'Code structure recommendations',
    ],
    youProvide: [
      'Project idea or objective',
      'Dataset details or source',
      'Current model status if already started',
    ],
    bestFor: [
      'Students building major projects',
      'Beginner ML engineers seeking direction',
      'Teams evaluating practical AI implementation',
    ],
    whoThisIsFor: [
      'Students with ML project deadlines and unclear direction',
      'Early-stage ML engineers needing practical guidance',
      'Teams validating AI feasibility before deeper investment',
    ],
    expectedResults: [
      'Better problem framing and metric alignment',
      'Cleaner experimentation roadmap with fewer dead-ends',
      'Actionable improvement direction for model iterations',
    ],
    exactDeliverables: [
      'Project execution plan with milestones',
      'Experiment checklist and metric strategy',
      'Implementation structure recommendations',
    ],
    deliveryWindow: 'Guidance call and execution plan delivered within 48 hours.',
    supportLevel: 'One follow-up clarification for experiment direction',
    comparisonDeliverable: 'Execution plan + experiment map',
    proofArtifact: {
      type: 'github',
      label: 'Review AI and data project references',
      url: 'https://github.com/ggauravky',
      summary: 'Public repositories show project structure and practical implementation standards.',
    },
    pricingFaq: [
      { question: 'What is included?', answer: 'Guidance call, problem framing support, and practical execution roadmap for your project.' },
      { question: 'What is not included?', answer: 'Full model training service, dataset labeling operations, and production ML hosting are excluded.' },
      { question: 'Revisions?', answer: 'One refinement round on the provided plan is included within 48 hours.' },
      { question: 'Delivery window?', answer: 'Guidance and written plan are shared within 48 hours for standard queue.' },
      { question: 'Refund or reschedule?', answer: `Reschedule before call start is allowed. ${REFUND_RULE}` },
    ],
    timeline: 'Guidance call and plan within 48 hours',
  },
]

export const serviceMap = Object.fromEntries(servicesData.map((service) => [service.slug, service]))

export const getServiceBySlug = (slug) => serviceMap[String(slug || '').trim()] || null

export const servicePaths = servicesData.map((service) => service.path)

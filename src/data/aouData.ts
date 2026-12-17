/**
 * AOU AI Campus Assistant — file purpose
 * Bilingual UI copy and shared TypeScript types for chat messages,
 * conversation threads, HITL questions and published knowledge articles.
 */

export type Lang = 'en' | 'ar';
export type PortalId = 'public' | 'student' | 'staff' | 'admin';
export type ViewId = 'landing' | 'signin' | 'portal';

export interface SourceRef {
  label: string;
  icon: 'description' | 'menu_book' | 'calendar_today' | 'school' | 'payments' | 'badge';
  excerpt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  paragraphs: string[];
  sources?: SourceRef[];
  escalated?: boolean;
  escalationReason?: string;
}

export interface ConversationThread {
  id: string;
  portal: PortalId;
  titleEn: string;
  titleAr: string;
  timeEn: string;
  timeAr: string;
  messages: ChatMessage[];
}

export interface HitlQuestion {
  id: string;
  portal: 'Public' | 'Student' | 'Staff';
  portalAr: string;
  language: 'English' | 'Arabic';
  languageAr: string;
  timeEn: string;
  timeAr: string;
  status: 'new' | 'review';
  textEn: string;
  textAr: string;
  draftEn: string;
  draftAr: string;
  category: string;
  audience: string;
}

export interface KnowledgeArticle {
  id: string;
  titleEn: string;
  titleAr: string;
  questionEn?: string;
  questionAr?: string;
  answerEn?: string;
  answerAr?: string;
  timeEn: string;
  timeAr: string;
  category: string;
  audience: string;
  content: string;
  isPublished?: boolean;
}

export interface UserSession {
  role: 'student' | 'staff' | 'admin';
  nameEn: string;
  nameAr: string;
  initials: string;
  subtitleEn: string;
  subtitleAr: string;
  email: string;
}

/**
 * Bilingual UI copy for English and Arabic. Keep this data-only so every
 * portal reads the same labels and the RTL layout stays consistent.
 */
export const UI_COPY = {
  en: {
    brandShort: 'AOU',
    brandFull: 'AOU Campus Assistant',
    brandSidebar: 'Campus Assistant',
    campusLabel: 'ARAB OPEN UNIVERSITY · KUWAIT',
    campusShort: 'Arab Open University · Kuwait',
    navPublic: 'Public',
    navStudent: 'Student',
    navStaff: 'Staff',
    navAdmin: 'Admin',
    workspaceHub: 'All portals',
    signIn: 'Sign in',
    signOut: 'Sign out',
    newChat: 'New chat',
    recent: 'Recent',
    recentlyPublished: 'Recently published',
    langSwitchTo: 'العربية',
    langDual: 'EN | العربية',
    landingHeading: 'How can I help you today?',
    landingSubline:
      'Ask about programmes, admission, fees, schedules, policies or your student record.',
    landingPlaceholder: 'Ask anything about AOU Kuwait…',
    landingChips: [
      'What programmes do you offer?',
      'What are the admission requirements?',
      'How much is BIT tuition?',
      'Can I take M269?',
    ],
    footerLine: 'AOU AI Campus Assistant · Graduation Project',
    footerDeveloper: 'Developed by Ibrahim Abubaker · 231558',
    publicAssistant: 'Public assistant',
    publicWelcome:
      'Welcome. Ask me about programmes, admission requirements, tuition, prerequisites or campus services.',
    followUpPlaceholder: 'Ask a follow-up…',
    disclaimer:
      'AI answers may be incomplete. Verify critical decisions with the relevant office.',
    signInTitle: 'Sign in',
    signInSubline: 'Students and staff use the same account.',
    emailLabel: 'Email',
    passwordLabel: 'Password',
    passwordPlaceholder: 'Enter your password',
    forgotPassword: 'Forgot password?',
    forgotPasswordSent: 'Password reset link sent to your @aou.edu.kw inbox.',
    adminNote: 'Admin accounts are redirected to the HITL queue.',
    studentPortalTitle: 'Student portal',
    studentWelcome: 'Welcome back, Ibrahim',
    studentSubline: 'BIT · Student 241558',
    gpaLabel: 'GPA',
    creditsLabel: 'Credits',
    balanceLabel: 'Balance',
    nextClassLabel: 'Next class',
    regStatusLabel: 'Registration status',
    noHolds: 'No holds',
    studentChatWelcome:
      'Ask me about your degree progress, next courses, schedule or balance.',
    staffPortalTitle: 'Staff portal',
    staffWelcome: 'Welcome, Dr. Yahya',
    staffSubline: 'Faculty of Computer Studies · Staff 1042',
    sectionsLabel: 'Sections',
    studentsLabel: 'Students',
    adviseesLabel: 'Advisees',
    todayLabel: 'Today',
    openHitlLink: 'Open HITL queue',
    staffChatWelcome:
      'Ask me about your sections, roster, advisees or teaching schedule.',
    openQuestions: 'Open questions',
    tabNew: 'New',
    tabReview: 'In review',
    queueClear: 'No open questions. The queue is clear.',
    humanAnswer: 'Human answer',
    humanAnswerPlaceholder:
      'Write a clear, verified answer grounded in AOU Kuwait policy…',
    categoryLabel: 'Category',
    audienceLabel: 'Audience',
    publishAnswer: 'Publish answer',
    publishHelper: 'Publishing creates a knowledge article.',
    publishToast: 'Published. A new knowledge article is live.',
    suggestDraft: 'Draft with AI',
    escalatedNotice: 'Sent to the human review queue. The review team has been notified.',
    escalateBtn: 'Request human review',
    escalatedDone: 'Sent to review',
    sourceModalTitle: 'Grounded Source',
    close: 'Close',
    thinking: 'Checking AOU Kuwait knowledge…',
    welcomeHubTitle: 'Welcome to AOU AI Campus Assistant',
    welcomeHubSub:
      'A calm, intelligent campus companion for Arab Open University Kuwait. Ask a verified question or open your portal below.',
    navigatePortal: 'Navigate to a portal',
    fourPortals: '4 portals',
  },
  ar: {
    brandShort: 'AOU',
    brandFull: 'مساعد الحرم الجامعي',
    brandSidebar: 'مساعد الحرم الجامعي',
    campusLabel: 'الجامعة العربية المفتوحة · الكويت',
    campusShort: 'الجامعة العربية المفتوحة · الكويت',
    navPublic: 'العامة',
    navStudent: 'الطالب',
    navStaff: 'الهيئة التدريسية',
    navAdmin: 'المشرف',
    workspaceHub: 'جميع البوابات',
    signIn: 'تسجيل الدخول',
    signOut: 'تسجيل الخروج',
    newChat: 'محادثة جديدة',
    recent: 'الأخيرة',
    recentlyPublished: 'المنشورات الأخيرة',
    langSwitchTo: 'English',
    langDual: 'EN | العربية',
    landingHeading: 'كيف يمكنني مساعدتك اليوم؟',
    landingSubline:
      'اسأل عن البرامج، القبول، الرسوم، الجداول، السياسات أو سجلك الطلابي.',
    landingPlaceholder: 'اسأل أي شيء عن الجامعة العربية المفتوحة الكويت…',
    landingChips: [
      'ما البرامج التي تقدمونها؟',
      'ما شروط القبول؟',
      'كم رسوم تخصص تقنية المعلومات؟',
      'هل يمكنني تسجيل M269؟',
    ],
    footerLine: 'مساعد الجامعة الذكي · مشروع التخرج',
    footerDeveloper: 'تطوير: إبراهيم أبوبكر · 231558',
    publicAssistant: 'المساعد العام',
    publicWelcome:
      'مرحباً. اسألني عن البرامج الأكاديمية، شروط القبول، الرسوم الدراسية، المتطلبات السابقة أو خدمات الحرم الجامعي.',
    followUpPlaceholder: 'اطرح سؤالاً إضافياً…',
    disclaimer:
      'قد تكون إجابات الذكاء الاصطناعي غير مكتملة. يُرجى التحقق من القرارات المهمة مع المكتب المختص.',
    signInTitle: 'تسجيل الدخول',
    signInSubline: 'يستخدم الطلبة وأعضاء هيئة التدريس الحساب نفسه.',
    emailLabel: 'البريد الإلكتروني',
    passwordLabel: 'كلمة المرور',
    passwordPlaceholder: 'أدخل كلمة المرور',
    forgotPassword: 'نسيت كلمة المرور؟',
    forgotPasswordSent: 'تم إرسال رابط إعادة التعيين إلى بريدك الجامعي.',
    adminNote: 'يتم توجيه حسابات الإدارة إلى قائمة المراجعة البشرية (HITL).',
    studentPortalTitle: 'بوابة الطالب',
    studentWelcome: 'أهلاً بعودتك، إبراهيم',
    studentSubline: 'تقنية المعلومات · طالب 241558',
    gpaLabel: 'المعدل التراكمي',
    creditsLabel: 'الساعات المجتازة',
    balanceLabel: 'الرصيد المستحق',
    nextClassLabel: 'المحاضرة القادمة',
    regStatusLabel: 'حالة التسجيل',
    noHolds: 'لا توجد قيود',
    studentChatWelcome:
      'اسألني عن تقدمك الأكاديمي، المقررات القادمة، الجدول أو الرصيد.',
    staffPortalTitle: 'بوابة الهيئة التدريسية',
    staffWelcome: 'مرحباً، د. يحيى',
    staffSubline: 'كلية دراسات الحاسوب · موظف 1042',
    sectionsLabel: 'الشُعب',
    studentsLabel: 'الطلبة',
    adviseesLabel: 'المرشدون',
    todayLabel: 'اليوم',
    openHitlLink: 'فتح قائمة المراجعة',
    staffChatWelcome:
      'اسألني عن شعبك الدراسية، كشوف الطلبة، المرشدين أو جدول التدريس.',
    openQuestions: 'الأسئلة المفتوحة',
    tabNew: 'جديد',
    tabReview: 'قيد المراجعة',
    queueClear: 'لا توجد أسئلة مفتوحة. القائمة فارغة.',
    humanAnswer: 'الإجابة المعتمدة',
    humanAnswerPlaceholder:
      'اكتب إجابة واضحة وموثقة وفق سياسات الجامعة العربية المفتوحة بالكويت…',
    categoryLabel: 'التصنيف',
    audienceLabel: 'الجمهور المستهدف',
    publishAnswer: 'نشر الإجابة',
    publishHelper: 'النشر ينشئ مقالاً معرفياً مباشراً.',
    publishToast: 'تم النشر. أصبح المقال المعرفي الجديد متاحاً.',
    suggestDraft: 'صياغة بالذكاء الاصطناعي',
    escalatedNotice: 'تم إرسال السؤال إلى قائمة المراجعة البشرية. تم إشعار فريق المراجعة.',
    escalateBtn: 'طلب مراجعة بشرية',
    escalatedDone: 'تم الإرسال للمراجعة',
    sourceModalTitle: 'المصدر المعتمد',
    close: 'إغلاق',
    thinking: 'جارٍ البحث في بيانات الجامعة…',
    welcomeHubTitle: 'مرحباً بك في مساعد الحرم الجامعي الذكي',
    welcomeHubSub:
      'رفيقك الهادئ والذكي في الجامعة العربية المفتوحة بالكويت. اطرح سؤالاً موثقاً أو افتح بوابتك أدناه.',
    navigatePortal: 'اختر البوابة',
    fourPortals: '٤ بوابات',
  },
} as const;

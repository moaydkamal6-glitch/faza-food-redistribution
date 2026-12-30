"use client"

import { createContext, useContext, useEffect, useState } from "react"

export type Locale = "ar" | "en"

export const JORDAN_GOVERNORATES = [
  { value: "Amman", ar: "عمّان", en: "Amman" },
  { value: "Irbid", ar: "إربد", en: "Irbid" },
  { value: "Zarqa", ar: "الزرقاء", en: "Zarqa" },
  { value: "Aqaba", ar: "العقبة", en: "Aqaba" },
  { value: "Balqa", ar: "السلط (البلقاء)", en: "Al-Salt (Balqa)" },
  { value: "Madaba", ar: "مأدبا", en: "Madaba" },
  { value: "Karak", ar: "الكرك", en: "Karak" },
  { value: "Jerash", ar: "جرش", en: "Jerash" },
  { value: "Ajloun", ar: "عجلون", en: "Ajloun" },
  { value: "Mafraq", ar: "المفرق", en: "Mafraq" },
  { value: "Tafilah", ar: "الطفيلة", en: "Tafilah" },
  { value: "Maan", ar: "معان", en: "Ma'an" },
] as const

const dictionaries = {
  ar: {
    brand: {
      name: "فزعة",
      latin: "Faz'a",
      tagline: "لإنقاذ وتوزيع فائض الطعام في الأردن",
      jordanBadge: "مبادرة أردنية · من كل محافظات المملكة",
    },
    nav: {
      dashboard: "لوحة التحكم",
      signIn: "تسجيل الدخول",
      getStarted: "ابدأ الفزعة",
      logout: "خروج",
      switchLang: "EN",
      roles: {
        provider: "مزوّد طعام",
        charity: "جمعية خيرية",
        admin: "إدارة المنصة",
      },
    },
    auth: {
      welcomeBack: "يا هلا بعودتك لفزعة",
      loginSubtitle: "سجّل دخولك لإدارة تبرعات فائض الطعام أو طلبات الاستلام",
      createAccountTitle: "انضم لعائلة فزعة",
      createAccountSubtitle: "سجّل مطعمك أو جمعيتك الخيرية وساهم بإنقاذ النعمة في الأردن",
      fullName: "الاسم الكامل",
      fullNamePlaceholder: "مثال: أحمد العبداللات",
      email: "البريد الإلكتروني",
      emailPlaceholder: "name@organisation.jo",
      password: "كلمة المرور",
      passwordPlaceholder: "8 خانات على الأقل (أحرف وأرقام)",
      passwordHint: "لأمان حسابك: استخدم 8 خانات على الأقل تحتوي أحرف وأرقام.",
      accountType: "نوع الحساب",
      providerLabel: "مزوّد طعام",
      providerDesc: "مطعم، مخبز، فندق، أو سوبرماركت",
      charityLabel: "جمعية خيرية",
      charityDesc: "جمعية أو مبادرة مجتمعية معتمدة",
      organisation: "اسم المؤسسة أو المطعم",
      organisationPlaceholder: "مثال: مخبز ومطعم الأصالة — عمّان",
      signInBtn: "تسجيل الدخول",
      signingIn: "جارٍ الدخول...",
      createBtn: "إنشاء الحساب",
      creatingAccount: "جارٍ إنشاء الحساب...",
      noAccount: "لسا ما عندك حساب؟",
      createOne: "سجّل الآن",
      haveAccount: "عندك حساب مسبقاً؟",
      signInLink: "سجّل دخولك",
      securityNote: "محمي بتشفير كامل وصلاحيات مقيّدة على الخادم",
      confirmEmailTitle: "تم إنشاء حسابك بنجاح!",
      confirmEmailDesc:
        "أرسلنا رابط تفعيل لبريدك الإلكتروني. افتح بريدك واضغط الرابط وبعدها سجّل دخولك.",
      invalidCredentials: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
      emailAlreadyUsed: "هذا البريد الإلكتروني مسجّل مسبقاً.",
      genericError: "حدث خطأ غير متوقع، حاول مرة أخرى.",
    },
    home: {
      heroEyebrow: "الأردن أولاً في حفظ النعمة والتكافل",
      heroTitlePart1: "فزعتنا للنعمة..",
      heroTitlePart2: "ونخوتنا لأهلنا.",
      heroSubtitle:
        "منصة أردنية ذكية وآمنة تربط المطاعم والمخابز والفنادق بالجمعيات الخيرية الموثّقة لإيصال فائض الطعام الطازج بكرامة وسرعة، من إربد شمالاً حتى العقبة جنوباً.",
      ctaPrimary: "انضم كمزوّد أو جمعية",
      ctaSecondary: "تسجيل الدخول",
      ctaDashboard: "الانتقال إلى لوحة التحكم",
      liveBadge: "إحصائيات مباشرة من المنصة",
      statDonations: "تبرّع غذائي مسجّل",
      statRescued: "عملية إنقاذ مكتملة",
      statKg: "كغم طعام تم إنقاذه",
      statPartners: "شريك وجمعية في الأردن",
      governoratesTitle: "شبكة فزعة تمتد عبر محافظات المملكة الـ 12",
      howTitle: "كيف تشتغل فزعة؟",
      howSubtitle: "ثلاث خطوات سريعة ومؤمّنة بالكامل لضمان وصول الطعام طازجاً قبل انتهاء صلاحيته.",
      step1Title: "١. أعلن عن فائض الطعام",
      step1Desc:
        "المطاعم والمخابز والأسواق تضيف تفاصيل الفائض، الوزن التقريبي، المحافظة، وتاريخ الصلاحية بأقل من دقيقة.",
      step2Title: "٢. حجز فوري وآمن للجمعيات",
      step2Desc:
        "الجمعيات تبحث وتفلتر حسب المنطقة ونوع الطعام، والنظام يقفل تلقائياً أي وجبة منتهية الصلاحية حفاظاً على السلامة الغذائية.",
      step3Title: "٣. تسليم موثّق بكود استلام",
      step3Desc:
        "عند قبول الطلب يصدر كود استلام خاص من 6 خانات للجمعية، ولا يكتمل التسليم إلا بعد مطابقة الكود لدى المزوّد.",
      trustTitle: "مبنية بأعلى معايير الأمان والموثوقية",
      trust1Title: "قفل تلقائي للصلاحية",
      trust1Desc: "يستحيل طلب أو تسليم أي طعام منتهي الصلاحية من الخادم مباشرة.",
      trust2Title: "كود استلام لكل طلب",
      trust2Desc: "توثيق حقيقي لعملية الاستلام ومنع الحجز المزدوج بين الجمعيات.",
      trust3Title: "حماية وخصوصية البيانات",
      trust3Desc: "تشفير كامل، عزل صلاحيات على مستوى قاعدة البيانات، وحسابات موثّقة.",
      providerBadge: "لمزوّدي الطعام (مطاعم · مخابز · فنادق)",
      providerCardTitle: "قلّل الهدر الغذائي وضاعف أثرك المجتمعي",
      providerPoints: [
        "نشر فائض الطعام خلال ثوانٍ مع تنبيهات تلقائية لقرب الصلاحية",
        "إدارة الطلبات الواردة وقبولها بنقرة واحدة مع إصدار كود استلام فوري",
        "توثيق أثرك البيئي بعدد الكيلوغرامات المنقذة وتخفيض انبعاثات الكربون",
      ],
      providerCta: "سجّل كمزوّد طعام",
      charityBadge: "للجمعيات الخيرية والمبادرات الأردنية",
      charityCardTitle: "أوصل وجبات طازجة للعائلات المتعففة كل يوم",
      charityPoints: [
        "فلترة فورية حسب المحافظة ونوع الطعام (مخبوزات، خضار، وجبات جاهزة)",
        "حماية مدمجة تمنع طلب أي مواد منتهية الصلاحية لضمان سلامة المستفيدين",
        "متابعة حالة كل طلب لحظة بلحظة مع كود استلام واضح للمندوب",
      ],
      charityCta: "سجّل كجمعية خيرية",
      footerTagline: "صُنع بفخر في الأردن — معاً نحو أردن بلا هدر غذائي.",
      footerRights: "منصة فزعة لإنقاذ وتوزيع فائض الطعام",
    },
    categories: {
      all: "كل التصنيفات",
      vegetables: "خضروات",
      fruits: "فواكه",
      "baked goods": "مخبوزات ومعجنات",
      dairy: "ألبان وأجبان",
      "prepared meals": "وجبات جاهزة",
      mixed: "متنوّع",
    },
    statuses: {
      active: "متاح الآن",
      accepted: "محجوز للاستلام",
      rejected: "مرفوض",
      completed: "تم التسليم",
      pending: "قيد الانتظار",
      expired: "منتهي الصلاحية",
    },
    common: {
      loading: "جارٍ التحميل...",
      cancel: "إلغاء",
      save: "حفظ",
      delete: "حذف",
      edit: "تعديل",
      kg: "كغم",
      verified: "موثّق",
      unverified: "بانتظار التوثيق",
      unknown: "غير معروف",
      allGovernorates: "كل المحافظات",
    },
    donation: {
      quantity: "الكمية",
      weight: "الوزن التقريبي",
      location: "الموقع",
      expiredOn: "انتهت الصلاحية في",
      expiresSoon: "تنتهي قريباً",
      bestBefore: "صالح حتى",
      providedBy: "مقدّم من",
      cannotRequestExpired: "لا يمكن طلب طعام منتهي الصلاحية",
      requestBtn: "اطلب التبرّع الآن",
      requestedBtn: "تم إرسال طلبك",
      unavailableBtn: "غير متاح حالياً",
      expiredBtn: "منتهي الصلاحية",
      createTitle: "إضافة تبرّع فائض طعام",
      editTitle: "تعديل بيانات التبرّع",
      createDesc: "شارك تفاصيل فائض الطعام لتتمكن الجمعيات القريبة من طلبه واستلامه.",
      editDesc: "حدّث تفاصيل التبرّع أدناه.",
      titleLabel: "عنوان التبرّع",
      titlePlaceholder: "مثال: خبز طابون ومعجنات طازجة",
      descLabel: "الوصف والتفاصيل",
      descPlaceholder: "اذكر طريقة التغليف، حالة الحفظ، أو أي ملاحظات للاستلام...",
      categoryLabel: "تصنيف الطعام",
      quantityLabel: "الكمية",
      quantityPlaceholder: "مثال: 30 وجبة أو 20 رغيف",
      weightLabel: "الوزن التقريبي (كغم)",
      locationLabel: "المحافظة والمنطقة",
      locationPlaceholder: "مثال: عمّان — الصويفية، قرب دوار باريس",
      expiryLabel: "تاريخ انتهاء الصلاحية",
      publishBtn: "نشر التبرّع",
      saveChangesBtn: "حفظ التعديلات",
    },
    request: {
      empty: "لا توجد طلبات حتى الآن.",
      requestedOn: "تاريخ الطلب",
      requestedBy: "مقدّم الطلب",
      pickupCodeLabel: "كود الاستلام",
      pickupCodeHint: "أبرز هذا الكود للمزوّد عند استلام الطعام",
      enterPickupCode: "أدخل كود الاستلام (6 خانات)",
      acceptBtn: "قبول وإصدار الكود",
      rejectBtn: "رفض",
      completeBtn: "تأكيد التسليم",
      confirmCompleteTitle: "تأكيد التسليم بكود الاستلام",
      invalidCode: "كود الاستلام غير صحيح، تأكد منه مع مندوب الجمعية.",
    },
    provider: {
      title: "لوحة تحكم مزوّد الطعام",
      subtitle: "أدر تبرعاتك اليومية ونسّق عمليات الاستلام مع الجمعيات الخيرية.",
      postBtn: "إضافة تبرّع جديد",
      statTotal: "إجمالي التبرعات",
      statActive: "المتاح حالياً",
      statPending: "طلبات بانتظارك",
      statCompleted: "تسليمات مكتملة",
      tabDonations: "تبرعاتي",
      tabRequests: "الطلبات الواردة",
      emptyTitle: "لم تنشر أي تبرع بعد",
      emptyDesc: "ابدأ بنشر فائض الطعام من مطعمك أو مخبزك لتساهم في فزعة اليوم.",
      firstBtn: "أضف أول تبرّع",
    },
    charity: {
      title: "لوحة تحكم الجمعية الخيرية",
      subtitle: "تصفّح فائض الطعام المتاح في الأردن وتابع طلبات الاستلام وكود التسليم.",
      statAvailable: "تبرعات متاحة الآن",
      statPending: "طلبات قيد الانتظار",
      statApproved: "مقبولة ومكتملة",
      tabBrowse: "تصفّح التبرعات",
      tabRequests: "طلباتي",
      searchPlaceholder: "ابحث بالاسم، الوصف، أو المنطقة (مثال: عمّان، إربد)...",
      emptyTitle: "لا توجد تبرعات مطابقة حالياً",
      emptyDesc: "جرّب تغيير الفلتر أو البحث، أو راجع الصفحة لاحقاً مع نشر تبرعات جديدة.",
    },
    admin: {
      title: "لوحة إدارة منصة فزعة",
      subtitle: "إشراف شامل على المؤسسات، توثيق الحسابات، التبرعات، والطلبات في المملكة.",
      statUsers: "المؤسسات المسجّلة",
      statDonations: "إجمالي التبرعات",
      statRequests: "إجمالي الطلبات",
      statCompleted: "إنقاذات مكتملة",
      tabDonations: "التبرعات",
      tabRequests: "الطلبات",
      tabUsers: "المستخدمون والتوثيق",
      verifyBtn: "توثيق الحساب",
      unverifyBtn: "إلغاء التوثيق",
    },
  },
  en: {
    brand: {
      name: "Faz'a",
      latin: "فزعة",
      tagline: "Jordan Surplus Food Redistribution",
      jordanBadge: "Jordanian Initiative · Across All 12 Governorates",
    },
    nav: {
      dashboard: "Dashboard",
      signIn: "Sign In",
      getStarted: "Join Faz'a",
      logout: "Logout",
      switchLang: "العربية",
      roles: {
        provider: "Provider",
        charity: "Charity",
        admin: "Admin",
      },
    },
    auth: {
      welcomeBack: "Welcome back to Faz'a",
      loginSubtitle: "Sign in to manage surplus food listings or charity pickups",
      createAccountTitle: "Join the Faz'a Network",
      createAccountSubtitle: "Register your restaurant or charity to rescue food across Jordan",
      fullName: "Full Name",
      fullNamePlaceholder: "e.g., Ahmad Al-Abdallat",
      email: "Email Address",
      emailPlaceholder: "name@organisation.jo",
      password: "Password",
      passwordPlaceholder: "At least 8 characters (letters & numbers)",
      passwordHint: "For your security: minimum 8 characters with letters and numbers.",
      accountType: "Account Role",
      providerLabel: "Food Provider",
      providerDesc: "Restaurant, bakery, hotel, or market",
      charityLabel: "Charitable Organisation",
      charityDesc: "Registered charity or community initiative",
      organisation: "Organisation / Business Name",
      organisationPlaceholder: "e.g., Al-Asala Bakery — Amman",
      signInBtn: "Sign In",
      signingIn: "Signing in...",
      createBtn: "Create Account",
      creatingAccount: "Creating account...",
      noAccount: "Don't have an account yet?",
      createOne: "Create one",
      haveAccount: "Already have an account?",
      signInLink: "Sign in",
      securityNote: "Protected by encrypted sessions & server-side access control",
      confirmEmailTitle: "Account created successfully!",
      confirmEmailDesc:
        "We sent a confirmation link to your email. Please verify your inbox, then sign in.",
      invalidCredentials: "Invalid email or password.",
      emailAlreadyUsed: "An account with this email already exists.",
      genericError: "Something went wrong. Please try again.",
    },
    home: {
      heroEyebrow: "Jordan's Spirit of Solidarity & Zero Food Waste",
      heroTitlePart1: "Rescue Surplus Food.",
      heroTitlePart2: "Stand Together for Jordan.",
      heroSubtitle:
        "Faz'a is a secure Jordanian platform connecting restaurants, bakeries, and supermarkets with verified charitable organisations to deliver fresh surplus meals safely from Irbid to Aqaba.",
      ctaPrimary: "Join as Provider or Charity",
      ctaSecondary: "Sign In",
      ctaDashboard: "Go to Your Dashboard",
      liveBadge: "Live Platform Impact",
      statDonations: "Food Listings Shared",
      statRescued: "Completed Rescues",
      statKg: "kg Food Rescued",
      statPartners: "Jordanian Partners",
      governoratesTitle: "Serving All 12 Governorates Across the Kingdom",
      howTitle: "How Faz'a Works",
      howSubtitle: "Three fast, security-first steps built to move fresh food before it expires.",
      step1Title: "1. Post Surplus Food",
      step1Desc:
        "Restaurants, bakeries, and markets list excess food with estimated weight, governorate location, and expiry date in under a minute.",
      step2Title: "2. Instant & Safe Charity Matching",
      step2Desc:
        "Charities filter live listings by area and category. Expired items are automatically locked server-side for food safety.",
      step3Title: "3. Verified Pickup Code Handover",
      step3Desc:
        "Approving a request generates a unique 6-character pickup code. Handover is completed only when the code is verified on site.",
      trustTitle: "Engineered with Enterprise-Grade Security",
      trust1Title: "Automatic Expiry Lock",
      trust1Desc: "Database policies strictly block requesting or approving expired food.",
      trust2Title: "6-Digit Pickup Verification",
      trust2Desc: "Atomic reservations prevent double-booking and verify real handovers.",
      trust3Title: "Strict Data Isolation",
      trust3Desc: "Encrypted sessions, Row Level Security, and admin-verified accounts.",
      providerBadge: "For Food Providers (Restaurants · Bakeries · Hotels)",
      providerCardTitle: "Cut food waste and amplify your community impact",
      providerPoints: [
        "Publish surplus food in seconds with smart expiry alerts",
        "Approve charity pickup requests in one click with auto-generated pickup codes",
        "Measure real environmental impact in kilograms rescued and CO2 prevented",
      ],
      providerCta: "Register as a Provider",
      charityBadge: "For Jordanian Charities & Initiatives",
      charityCardTitle: "Deliver fresh, dignified meals to families every day",
      charityPoints: [
        "Filter live surplus food by governorate and category in real time",
        "Built-in expiry protection guarantees safe food for every recipient",
        "Track every request status with a clear pickup code for your drivers",
      ],
      charityCta: "Register as a Charity",
      footerTagline: "Proudly built in Jordan — Together towards a zero-waste Kingdom.",
      footerRights: "Faz'a Surplus Food Redistribution Platform",
    },
    categories: {
      all: "All Categories",
      vegetables: "Vegetables",
      fruits: "Fruits",
      "baked goods": "Baked Goods",
      dairy: "Dairy",
      "prepared meals": "Prepared Meals",
      mixed: "Mixed",
    },
    statuses: {
      active: "Available",
      accepted: "Reserved",
      rejected: "Rejected",
      completed: "Completed",
      pending: "Pending",
      expired: "Expired",
    },
    common: {
      loading: "Loading...",
      cancel: "Cancel",
      save: "Save",
      delete: "Delete",
      edit: "Edit",
      kg: "kg",
      verified: "Verified",
      unverified: "Pending Verification",
      unknown: "Unknown",
      allGovernorates: "All Governorates",
    },
    donation: {
      quantity: "Quantity",
      weight: "Est. Weight",
      location: "Location",
      expiredOn: "Expired on",
      expiresSoon: "Expires soon",
      bestBefore: "Best before",
      providedBy: "Provided by",
      cannotRequestExpired: "Cannot request expired food items",
      requestBtn: "Request Donation",
      requestedBtn: "Already Requested",
      unavailableBtn: "No Longer Available",
      expiredBtn: "Expired — Unavailable",
      createTitle: "Post Surplus Food Donation",
      editTitle: "Edit Food Donation",
      createDesc: "Share surplus food details so nearby charities can request pickup.",
      editDesc: "Update the details of your food listing below.",
      titleLabel: "Donation Title",
      titlePlaceholder: "e.g., Fresh Taboon Bread & Pastries",
      descLabel: "Description",
      descPlaceholder: "Describe packaging, storage notes, or pickup details...",
      categoryLabel: "Food Category",
      quantityLabel: "Quantity",
      quantityPlaceholder: "e.g., 30 meals or 20 loaves",
      weightLabel: "Estimated Weight (kg)",
      locationLabel: "Governorate & Area",
      locationPlaceholder: "e.g., Amman — Sweifieh, near Paris Circle",
      expiryLabel: "Expiry Date",
      publishBtn: "Publish Donation",
      saveChangesBtn: "Save Changes",
    },
    request: {
      empty: "No requests yet.",
      requestedOn: "Requested on",
      requestedBy: "Requested by",
      pickupCodeLabel: "Pickup Code",
      pickupCodeHint: "Show this code to the provider upon pickup",
      enterPickupCode: "Enter 6-char pickup code",
      acceptBtn: "Accept & Issue Code",
      rejectBtn: "Reject",
      completeBtn: "Verify & Complete",
      confirmCompleteTitle: "Confirm Pickup with Code",
      invalidCode: "Invalid pickup code. Please check with the charity representative.",
    },
    provider: {
      title: "Provider Dashboard",
      subtitle: "Manage your surplus food listings and coordinate verified charity pickups.",
      postBtn: "Post Surplus Food",
      statTotal: "Total Donations",
      statActive: "Active Listings",
      statPending: "Pending Requests",
      statCompleted: "Completed Pickups",
      tabDonations: "My Donations",
      tabRequests: "Incoming Requests",
      emptyTitle: "No donations posted yet",
      emptyDesc: "Start sharing surplus food from your kitchen or store to join today's Faz'a.",
      firstBtn: "Create First Donation",
    },
    charity: {
      title: "Charity Dashboard",
      subtitle: "Discover available surplus food across Jordan and track pickup codes.",
      statAvailable: "Available Now",
      statPending: "Pending Requests",
      statApproved: "Approved & Completed",
      tabBrowse: "Browse Donations",
      tabRequests: "My Requests",
      searchPlaceholder: "Search by food title, description, or area (e.g., Amman, Irbid)...",
      emptyTitle: "No matching donations found",
      emptyDesc: "Try adjusting your search or filter, or check back soon for new listings.",
    },
    admin: {
      title: "Faz'a Admin Console",
      subtitle: "Kingdom-wide oversight of verified organisations, donations, and requests.",
      statUsers: "Registered Organisations",
      statDonations: "Total Donations",
      statRequests: "Total Requests",
      statCompleted: "Completed Rescues",
      tabDonations: "Donations",
      tabRequests: "Requests",
      tabUsers: "Users & Verification",
      verifyBtn: "Verify Account",
      unverifyBtn: "Revoke Verification",
    },
  },
} as const

type Dictionary = (typeof dictionaries)[Locale]

interface LanguageContextValue {
  locale: Locale
  dir: "rtl" | "ltr"
  isRTL: boolean
  setLocale: (locale: Locale) => void
  toggleLocale: () => void
  t: Dictionary
  getCategoryLabel: (category: string) => string
  getStatusLabel: (status: string) => string
}

const LanguageContext = createContext<LanguageContextValue>({
  locale: "ar",
  dir: "rtl",
  isRTL: true,
  setLocale: () => {},
  toggleLocale: () => {},
  t: dictionaries.ar,
  getCategoryLabel: (c) => c,
  getStatusLabel: (s) => s,
})

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("ar")

  useEffect(() => {
    const saved = localStorage.getItem("faza_locale")
    if (saved === "ar" || saved === "en") {
      setLocaleState(saved)
    }
  }, [])

  useEffect(() => {
    const dir = locale === "ar" ? "rtl" : "ltr"
    document.documentElement.dir = dir
    document.documentElement.lang = locale
    localStorage.setItem("faza_locale", locale)
  }, [locale])

  const setLocale = (next: Locale) => setLocaleState(next)
  const toggleLocale = () => setLocaleState((prev) => (prev === "ar" ? "en" : "ar"))

  const currentDict = dictionaries[locale]

  const getCategoryLabel = (category: string) => {
    const key = category.toLowerCase() as keyof typeof currentDict.categories
    return currentDict.categories[key] || category
  }

  const getStatusLabel = (status: string) => {
    const key = status.toLowerCase() as keyof typeof currentDict.statuses
    return currentDict.statuses[key] || status
  }

  return (
    <LanguageContext.Provider
      value={{
        locale,
        dir: locale === "ar" ? "rtl" : "ltr",
        isRTL: locale === "ar",
        setLocale,
        toggleLocale,
        t: currentDict,
        getCategoryLabel,
        getStatusLabel,
      }}
    >
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  return useContext(LanguageContext)
}
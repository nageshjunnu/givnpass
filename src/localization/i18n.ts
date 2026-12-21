import { useAppStore } from '../store/appStore';
import type { AppLanguage } from '../types/domain';

const dictionaries = {
  en: {
    welcomeTitle: 'Welcome to GivNpass',
    welcomeSub: 'Live signals from your Hyderabad neighborhood — food, transit, events and help, as they happen.',
    createAccount: 'Create account',
    login: 'Log in',
    forYou: '✦ For You',
    following: '👥 Following',
    nearby: '📍 Nearby',
    exploreSignals: 'Explore Signals',
    radarTitle: 'Neighborhood Radar',
    messagesTitle: 'Messages',
    newSignal: 'New Signal',
    share: 'Share',
    backToMain: 'BACK TO MAIN PAGE',
    noSignals: 'No matching Hyderabad signals',
    offlineBanner: 'Offline mode — showing cached signals. Actions will sync automatically.',
  },
  te: {
    welcomeTitle: 'GivNpass కు స్వాగతం',
    welcomeSub: 'మీ హైదరాబాద్ ప్రాంతంలో ఆహారం, మెట్రో, ఈవెంట్లు మరియు సహాయ సందేశాలు తక్షణమే చూడండి.',
    createAccount: 'ఖాతా సృష్టించండి',
    login: 'లాగిన్',
    forYou: '✦ మీ కోసం',
    following: '👥 ఫాలోయింగ్',
    nearby: '📍 సమీపంలో',
    exploreSignals: 'సిగ్నల్స్ చూడండి',
    radarTitle: 'పరిసర రాడార్',
    messagesTitle: 'సందేశాలు',
    newSignal: 'కొత్త సిగ్నల్',
    share: 'షేర్ చేయండి',
    backToMain: 'ప్రధాన పేజీకి తిరిగి వెళ్ళండి',
    noSignals: 'సరిపోలే సిగ్నల్స్ లేవు',
    offlineBanner: 'ఆఫ్‌లైన్ మోడ్ — సేవ్ చేసిన సిగ్నల్స్ చూపిస్తున్నాము.',
  },
  hi: {
    welcomeTitle: 'GivNpass में आपका स्वागत है',
    welcomeSub: 'आपके हैदराबाद इलाके से लाइव सिग्नल — खाना, मेट्रो, इवेंट्स और पड़ोसी मदद तुरंत पाएं।',
    createAccount: 'अकाउंट बनाएं',
    login: 'लॉग इन करें',
    forYou: '✦ आपके लिए',
    following: '👥 फॉलोइंग',
    nearby: '📍 आस-पास',
    exploreSignals: 'सिग्नल एक्सप्लोर करें',
    radarTitle: 'नेबरहुड रडार',
    messagesTitle: 'संदेश',
    newSignal: 'नया सिग्नल',
    share: 'शेयर करें',
    backToMain: 'मुख्य पेज पर वापस जाएं',
    noSignals: 'कोई सिग्नल नहीं मिला',
    offlineBanner: 'ऑफ़लाइन मोड — कैश किए गए सिग्नल दिख रहे हैं।',
  },
} as const;

export type TranslationKey = keyof typeof dictionaries.en;

export function translate(lang: AppLanguage, key: TranslationKey): string {
  return dictionaries[lang]?.[key] ?? dictionaries.en[key];
}

export function useTranslation() {
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  return {
    language,
    setLanguage,
    t: (key: TranslationKey) => translate(language, key),
  };
}

import { useLanguage } from '@/contexts/LanguageContext';

export default function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();

  const base =
    'px-4 py-2 text-sm font-semibold rounded-xl transition-all duration-300 shadow-sm';

  const active =
    'bg-gradient-to-r from-blue-500 to-purple-500 text-white dark:from-blue-400 dark:to-purple-400';
  const inactive =
    'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 border border-gray-300 dark:border-gray-700';

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => setLanguage('en')}
        className={`${base} ${language === 'en' ? active : inactive}`}
      >
        EN
      </button>
      <button
        onClick={() => setLanguage('ar')}
        className={`${base} ${language === 'ar' ? active : inactive}`}
      >
        عربي
      </button>
    </div>
  );
}

import React from "react";
import { useTranslation } from "react-i18next";
import { Globe } from "lucide-react";

interface TutorialLanguageSelectorProps {
  onLanguageSelected: (language: string) => void;
}

export const TutorialLanguageSelector: React.FC<TutorialLanguageSelectorProps> = ({
  onLanguageSelected,
}) => {
  const { t, i18n } = useTranslation();

  const languages = [
    { code: "en", name: "English", flag: "🇺🇸" },
    { code: "pt", name: "Português", flag: "🇧🇷" },
    { code: "fr", name: "Français", flag: "🇫🇷" },
  ];

  const handleLanguageSelect = (languageCode: string) => {
    i18n.changeLanguage(languageCode);
    localStorage.setItem("language", languageCode);
    onLanguageSelected(languageCode);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full mx-4 p-6 animate-in fade-in duration-300">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full mb-4">
            <Globe className="w-8 h-8 text-blue-600 dark:text-blue-400" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            {t("tutorial.selectLanguage.title", "Welcome to Taskify!")}
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            {t("tutorial.selectLanguage.description", "Choose your preferred language for the tutorial")}
          </p>
        </div>

        {/* Language Options */}
        <div className="space-y-3">
          {languages.map((lang) => (
            <button
              key={lang.code}
              onClick={() => handleLanguageSelect(lang.code)}
              className="w-full flex items-center gap-4 px-5 py-4 rounded-xl transition-all hover:scale-[1.02] bg-gray-50 dark:bg-gray-700/50 hover:bg-blue-50 dark:hover:bg-blue-900/20 border-2 border-transparent hover:border-blue-500 dark:hover:border-blue-400 group"
            >
              <span className="text-3xl">{lang.flag}</span>
              <span className="text-lg font-medium text-gray-700 dark:text-gray-300 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                {lang.name}
              </span>
              <svg
                className="ml-auto w-5 h-5 text-gray-400 group-hover:text-blue-500 dark:group-hover:text-blue-400 transition-colors"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </button>
          ))}
        </div>

        {/* Footer Note */}
        <p className="text-xs text-center text-gray-500 dark:text-gray-400 mt-6">
          {t("tutorial.selectLanguage.footer", "You can change the language later in settings")}
        </p>
      </div>
    </div>
  );
};

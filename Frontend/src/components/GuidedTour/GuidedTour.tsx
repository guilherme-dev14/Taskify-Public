import { logger } from "../../utils/logger";
import { useState, useCallback, useEffect } from "react";
import Joyride, { STATUS, ACTIONS, EVENTS } from "react-joyride-react-19";
import type { CallBackProps, Step } from "react-joyride-react-19";
import { useI18nTranslation } from "../../context/LanguageContext";
import userService from "../../services/User/user.service";
import { useAuthStore } from "../../services/auth.store";

interface GuidedTourProps {
  onComplete: () => void;
}

// Componente de Card customizado para o tooltip
const TutorialCard = ({ children }: { children: React.ReactNode }) => (
  <div className="bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl rounded-2xl p-6 shadow-2xl border border-gray-200/50 dark:border-gray-700/50">
    {children}
  </div>
);

export const GuidedTour = ({ onComplete }: GuidedTourProps) => {
  const { t } = useI18nTranslation();
  const [run, setRun] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const { checkAuth } = useAuthStore();

  // Wait for DOM elements to be ready before starting the tour
  useEffect(() => {
    const timer = setTimeout(() => {
      setRun(true);
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  const steps: Step[] = [
    {
      target: "body",
      content: (
        <TutorialCard>
          <div className="space-y-4">
            <div className="text-5xl text-center">👋</div>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white text-center bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              {t("tutorial.steps.welcome.title")}
            </h2>
            <p className="text-gray-600 dark:text-gray-300 text-center leading-relaxed">
              {t("tutorial.steps.welcome.description")}
            </p>
            <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 p-4 rounded-xl border border-blue-200/50 dark:border-blue-700/50">
              <p className="text-sm text-blue-700 dark:text-blue-300 flex items-center gap-2">
                <span className="text-xl">💡</span>
                <span>{t("tutorial.steps.welcome.tips.0")}</span>
              </p>
            </div>
          </div>
        </TutorialCard>
      ),
      placement: "center",
      disableBeacon: true,
    },
    {
      target: '[data-tour="dashboard-stats"]',
      content: (
        <TutorialCard>
          <div className="space-y-3">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">📊</span>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                {t("tutorial.steps.dashboard.title")}
              </h3>
            </div>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              {t("tutorial.steps.dashboard.description")}
            </p>
            <div className="mt-4 space-y-2">
              {(
                t("tutorial.steps.dashboard.tips", {
                  returnObjects: true,
                }) as string[]
              ).map((tip, i) => (
                <div key={i} className="flex items-start gap-2 text-sm">
                  <span className="text-green-500 dark:text-green-400 mt-0.5">
                    ✓
                  </span>
                  <span className="text-gray-600 dark:text-gray-300">
                    {tip}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </TutorialCard>
      ),
      placement: "bottom",
      styles: {
        spotlight: {
          zIndex: 10001,
          position: "relative",
        },
      },
    },
    {
      target: '[data-tour="quick-actions"]',
      content: (
        <TutorialCard>
          <div className="space-y-3">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">⚡</span>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                {t("tutorial.steps.quickActions.title")}
              </h3>
            </div>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              {t("tutorial.steps.quickActions.description")}
            </p>
            <div className="mt-4 space-y-2">
              {(
                t("tutorial.steps.quickActions.tips", {
                  returnObjects: true,
                }) as string[]
              ).map((tip, i) => (
                <div key={i} className="flex items-start gap-2 text-sm">
                  <span className="text-green-500 dark:text-green-400 mt-0.5">
                    ✓
                  </span>
                  <span className="text-gray-600 dark:text-gray-300">
                    {tip}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </TutorialCard>
      ),
      placement: "top",
    },
    {
      target: '[data-tour="main-dock"]',
      content: (
        <TutorialCard>
          <div className="space-y-3">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">🎯</span>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                {t("tutorial.steps.mainDock.title")}
              </h3>
            </div>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              {t("tutorial.steps.mainDock.description")}
            </p>
            <div className="mt-4 space-y-2">
              {(
                t("tutorial.steps.mainDock.tips", {
                  returnObjects: true,
                }) as string[]
              ).map((tip, i) => (
                <div key={i} className="flex items-start gap-2 text-sm">
                  <span className="text-green-500 dark:text-green-400 mt-0.5">
                    ✓
                  </span>
                  <span className="text-gray-600 dark:text-gray-300">
                    {tip}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </TutorialCard>
      ),
      placement: "top",
    },
    {
      target: '[data-tour="workspaces"]',
      content: (
        <TutorialCard>
          <div className="space-y-3">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">🏢</span>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                {t("tutorial.steps.workspaces.title")}
              </h3>
            </div>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              {t("tutorial.steps.workspaces.description")}
            </p>
            <div className="mt-4 space-y-2">
              {(
                t("tutorial.steps.workspaces.tips", {
                  returnObjects: true,
                }) as string[]
              ).map((tip, i) => (
                <div key={i} className="flex items-start gap-2 text-sm">
                  <span className="text-green-500 dark:text-green-400 mt-0.5">
                    ✓
                  </span>
                  <span className="text-gray-600 dark:text-gray-300">
                    {tip}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </TutorialCard>
      ),
      placement: "top",
    },
    {
      target: '[data-tour="tasks"]',
      content: (
        <TutorialCard>
          <div className="space-y-3">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">✅</span>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                {t("tutorial.steps.tasks.title")}
              </h3>
            </div>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              {t("tutorial.steps.tasks.description")}
            </p>
            <div className="mt-4 space-y-2">
              {(
                t("tutorial.steps.tasks.tips", {
                  returnObjects: true,
                }) as string[]
              ).map((tip, i) => (
                <div key={i} className="flex items-start gap-2 text-sm">
                  <span className="text-green-500 dark:text-green-400 mt-0.5">
                    ✓
                  </span>
                  <span className="text-gray-600 dark:text-gray-300">
                    {tip}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </TutorialCard>
      ),
      placement: "top",
    },
    {
      target: '[data-tour="kanban"]',
      content: (
        <TutorialCard>
          <div className="space-y-3">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">📋</span>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                {t("tutorial.steps.kanban.title")}
              </h3>
            </div>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              {t("tutorial.steps.kanban.description")}
            </p>
            <div className="mt-4 space-y-2">
              {(
                t("tutorial.steps.kanban.tips", {
                  returnObjects: true,
                }) as string[]
              ).map((tip, i) => (
                <div key={i} className="flex items-start gap-2 text-sm">
                  <span className="text-green-500 dark:text-green-400 mt-0.5">
                    ✓
                  </span>
                  <span className="text-gray-600 dark:text-gray-300">
                    {tip}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </TutorialCard>
      ),
      placement: "top",
    },
    {
      target: '[data-tour="calendar"]',
      content: (
        <TutorialCard>
          <div className="space-y-3">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">📅</span>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                {t("tutorial.steps.calendar.title")}
              </h3>
            </div>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              {t("tutorial.steps.calendar.description")}
            </p>
            <div className="mt-4 space-y-2">
              {(
                t("tutorial.steps.calendar.tips", {
                  returnObjects: true,
                }) as string[]
              ).map((tip, i) => (
                <div key={i} className="flex items-start gap-2 text-sm">
                  <span className="text-green-500 dark:text-green-400 mt-0.5">
                    ✓
                  </span>
                  <span className="text-gray-600 dark:text-gray-300">
                    {tip}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </TutorialCard>
      ),
      placement: "top",
    },
    {
      target: '[data-tour="notifications"]',
      content: (
        <TutorialCard>
          <div className="space-y-3">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">🔔</span>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                {t("tutorial.steps.notifications.title")}
              </h3>
            </div>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              {t("tutorial.steps.notifications.description")}
            </p>
            <div className="mt-4 space-y-2">
              {(
                t("tutorial.steps.notifications.tips", {
                  returnObjects: true,
                }) as string[]
              ).map((tip, i) => (
                <div key={i} className="flex items-start gap-2 text-sm">
                  <span className="text-green-500 dark:text-green-400 mt-0.5">
                    ✓
                  </span>
                  <span className="text-gray-600 dark:text-gray-300">
                    {tip}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </TutorialCard>
      ),
      placement: "bottom",
    },
    {
      target: '[data-tour="settings"]',
      content: (
        <TutorialCard>
          <div className="space-y-3">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">⚙️</span>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                {t("tutorial.steps.settings.title")}
              </h3>
            </div>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              {t("tutorial.steps.settings.description")}
            </p>
            <div className="mt-4 space-y-2">
              {(
                t("tutorial.steps.settings.tips", {
                  returnObjects: true,
                }) as string[]
              ).map((tip, i) => (
                <div key={i} className="flex items-start gap-2 text-sm">
                  <span className="text-green-500 dark:text-green-400 mt-0.5">
                    ✓
                  </span>
                  <span className="text-gray-600 dark:text-gray-300">
                    {tip}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </TutorialCard>
      ),
      placement: "top",
    },
    {
      target: '[data-tour="profile"]',
      content: (
        <TutorialCard>
          <div className="space-y-3">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">👤</span>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                {t("tutorial.steps.profile.title")}
              </h3>
            </div>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              {t("tutorial.steps.profile.description")}
            </p>
            <div className="mt-4 space-y-2">
              {(
                t("tutorial.steps.profile.tips", {
                  returnObjects: true,
                }) as string[]
              ).map((tip, i) => (
                <div key={i} className="flex items-start gap-2 text-sm">
                  <span className="text-green-500 dark:text-green-400 mt-0.5">
                    ✓
                  </span>
                  <span className="text-gray-600 dark:text-gray-300">
                    {tip}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </TutorialCard>
      ),
      placement: "top",
    },
    {
      target: "body",
      content: (
        <TutorialCard>
          <div className="space-y-4 text-center">
            <div className="text-6xl animate-bounce">🎉</div>
            <h2 className="text-3xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
              {t("tutorial.steps.ready.title")}
            </h2>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              {t("tutorial.steps.ready.description")}
            </p>
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 p-4 rounded-xl space-y-2 border border-green-200/50 dark:border-green-700/50">
              {(
                t("tutorial.steps.ready.tips", {
                  returnObjects: true,
                }) as string[]
              ).map((tip, i) => (
                <p
                  key={i}
                  className="text-sm text-green-700 dark:text-green-300 flex items-center gap-2"
                >
                  <span className="text-green-500 dark:text-green-400">✓</span>
                  <span>{tip}</span>
                </p>
              ))}
            </div>
          </div>
        </TutorialCard>
      ),
      placement: "center",
    },
  ];

  const handleJoyrideCallback = useCallback(
    async (data: CallBackProps) => {
      const { status, action, index, type } = data;

      if (([STATUS.FINISHED, STATUS.SKIPPED] as string[]).includes(status)) {
        try {
          await userService.completeTutorial();
          await checkAuth();
          setRun(false);
          onComplete();
        } catch (error) {
          logger.error("Error completing tutorial:", error);
        }
      } else if (type === EVENTS.STEP_AFTER && action === ACTIONS.NEXT) {
        setStepIndex(index + 1);
      } else if (type === EVENTS.STEP_AFTER && action === ACTIONS.PREV) {
        setStepIndex(index - 1);
      }
    },
    [onComplete, checkAuth]
  );

  return (
    <Joyride
      steps={steps}
      run={run}
      stepIndex={stepIndex}
      continuous
      showProgress
      showSkipButton
      callback={handleJoyrideCallback}
      disableOverlayClose
      disableCloseOnEsc
      hideCloseButton
      scrollToFirstStep
      scrollOffset={100}
      styles={{
        options: {
          primaryColor: "#3b82f6",
          zIndex: 10000,
          width: 500,
        },
        spotlight: {
          boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.75)",
          borderRadius: 16,
        },
        tooltip: {
          backgroundColor: "transparent",
          padding: 0,
          borderRadius: 20,
        },
        tooltipContainer: {
          textAlign: "left",
        },
        tooltipContent: {
          padding: 0,
        },
        buttonNext: {
          backgroundColor: "#3b82f6",
          borderRadius: 10,
          padding: "12px 24px",
          fontSize: "14px",
          fontWeight: 600,
          color: "#ffffff",
          outline: "none",
          border: "none",
          boxShadow: "0 4px 14px 0 rgba(59, 130, 246, 0.4)",
          transition: "all 0.2s",
        },
        buttonBack: {
          color: "#6b7280",
          marginRight: 10,
          padding: "12px 20px",
          borderRadius: 10,
          outline: "none",
          border: "1px solid #e5e7eb",
          backgroundColor: "transparent",
          transition: "all 0.2s",
        },
        buttonSkip: {
          color: "#ef4444",
          padding: "12px 20px",
          borderRadius: 10,
          outline: "none",
          border: "none",
          backgroundColor: "transparent",
          transition: "all 0.2s",
        },
      }}
      locale={{
        back: t("tutorial.previous"),
        close: t("common.close"),
        last: t("tutorial.finish"),
        next: t("tutorial.next"),
        skip: t("tutorial.skip"),
      }}
      floaterProps={{
        styles: {
          floater: {
            filter: "drop-shadow(0 20px 25px rgba(0, 0, 0, 0.4))",
          },
        },
      }}
    />
  );
};

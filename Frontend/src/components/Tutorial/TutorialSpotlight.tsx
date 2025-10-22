import { useEffect, useState, useRef } from "react";
import { X, ChevronLeft, ChevronRight, Check } from "lucide-react";

interface SpotlightPosition {
  top: number;
  left: number;
  width: number;
  height: number;
  radius?: number;
}

interface TutorialSpotlightProps {
  targetSelector?: string;
  title: string;
  description: string;
  tips?: string[];
  currentStep: number;
  totalSteps: number;
  onNext: () => void;
  onPrevious: () => void;
  onSkip: () => void;
  onComplete: () => void;
  isFirstStep: boolean;
  isLastStep: boolean;
  isCompleting: boolean;
  tooltipPosition?: "top" | "bottom" | "left" | "right";
}

export const TutorialSpotlight = ({
  targetSelector,
  title,
  description,
  tips,
  currentStep,
  totalSteps,
  onNext,
  onPrevious,
  onSkip,
  onComplete,
  isFirstStep,
  isLastStep,
  isCompleting,
  tooltipPosition = "bottom",
}: TutorialSpotlightProps) => {
  const [spotlightPos, setSpotlightPos] = useState<SpotlightPosition | null>(
    null
  );
  const tooltipRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!targetSelector) {
      setSpotlightPos(null);
      return;
    }

    const element = document.querySelector<HTMLElement>(targetSelector);

    const updatePosition = () => {
      if (element) {
        const rect = element.getBoundingClientRect();
        const padding = 8;
        setSpotlightPos({
          top: rect.top - padding,
          left: rect.left - padding,
          width: rect.width + padding * 2,
          height: rect.height + padding * 2,
          radius: 12,
        });
      }
    };

    if (element) {
      updatePosition();
      element.classList.add("tutorial-highlight");
    }

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition);

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition);
      if (element) {
        element.classList.remove("tutorial-highlight");
      }
    };
  }, [targetSelector]);

  const progress = ((currentStep + 1) / totalSteps) * 100;
  const getTooltipPosition = () => {
    if (!spotlightPos || !tooltipRef.current) {
      return { top: "50%", left: "50%", transform: "translate(-50%, -50%)" };
    }

    const tooltipHeight = tooltipRef.current.offsetHeight || 400;
    const tooltipWidth = tooltipRef.current.offsetWidth || 500;
    const margin = 20;

    const positions = {
      bottom: {
        top: `${spotlightPos.top + spotlightPos.height + margin}px`,
        left: `${spotlightPos.left + spotlightPos.width / 2}px`,
        transform: "translateX(-50%)",
      },
      top: {
        top: `${spotlightPos.top - tooltipHeight - margin}px`,
        left: `${spotlightPos.left + spotlightPos.width / 2}px`,
        transform: "translateX(-50%)",
      },
      right: {
        top: `${spotlightPos.top + spotlightPos.height / 2}px`,
        left: `${spotlightPos.left + spotlightPos.width + margin}px`,
        transform: "translateY(-50%)",
      },
      left: {
        top: `${spotlightPos.top + spotlightPos.height / 2}px`,
        left: `${spotlightPos.left - tooltipWidth - margin}px`,
        transform: "translateY(-50%)",
      },
    };

    return positions[tooltipPosition];
  };

  return (
    <div className="fixed inset-0 z-50 pointer-events-none">
      {/* Tooltip de explicação (agora permite cliques) */}
      <div
        ref={tooltipRef}
        className="absolute bg-white dark:bg-gray-800 rounded-lg shadow-2xl max-w-md w-full mx-4 pointer-events-auto transition-all duration-300"
        style={getTooltipPosition()}
      >
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              {title}
            </h2>
            <button
              onClick={onSkip}
              disabled={isCompleting}
              className="p-1.5 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              <X size={20} />
            </button>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5">
            <div
              className="bg-blue-600 h-1.5 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-1.5 text-xs text-gray-600 dark:text-gray-400 text-center">
            Passo {currentStep + 1} de {totalSteps}
          </div>
        </div>
        <div className="p-4 max-h-[60vh] overflow-y-auto">
          <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
            {description}
          </p>
          {tips && tips.length > 0 && (
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3 mt-3">
              <h4 className="font-semibold text-sm text-blue-900 dark:text-blue-300 mb-2">
                Dicas:
              </h4>
              <ul className="space-y-1.5">
                {tips.map((tip, index) => (
                  <li
                    key={index}
                    className="flex items-start text-xs text-blue-800 dark:text-blue-300"
                  >
                    <Check size={14} className="mr-1.5 mt-0.5 flex-shrink-0" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <button
            onClick={onPrevious}
            disabled={isFirstStep}
            className="flex items-center px-3 py-1.5 text-sm text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft size={16} className="mr-1" />
            Anterior
          </button>
          <div className="flex gap-2">
            {!isLastStep ? (
              <>
                <button
                  onClick={onSkip}
                  disabled={isCompleting}
                  className="px-3 py-1.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  Pular
                </button>
                <button
                  onClick={onNext}
                  className="flex items-center px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Próximo
                  <ChevronRight size={16} className="ml-1" />
                </button>
              </>
            ) : (
              <button
                onClick={onComplete}
                disabled={isCompleting}
                className="flex items-center px-4 py-1.5 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isCompleting ? "Finalizando..." : "Finalizar"}
                <Check size={16} className="ml-1.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

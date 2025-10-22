import React from "react";
import { motion } from "framer-motion";
import { useTaskStore } from "../../stores/task.store";
import ActivityFeed from "./ActivityFeed";
import OverdueTasksAlert from "./OverdueTasksAlert";
import { useI18nTranslation } from "../../context/LanguageContext";
const DashboardContainer: React.FC = () => {
  const { getOverdueTasks } = useTaskStore();

  const overdueTasks = getOverdueTasks();

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5 },
    },
  };
  const { t } = useI18nTranslation();
  return (
    <motion.div
      className="p-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* Header */}
      <motion.div className="mb-8" variants={itemVariants}>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              {t("dashboard.title")}
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              {t("dashboard.subtitle")}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Overdue Tasks Alert */}
      {overdueTasks.length > 0 && (
        <motion.div className="mb-8" variants={itemVariants}>
          <OverdueTasksAlert tasks={overdueTasks} />
        </motion.div>
      )}

      {/* Main Content */}
      <div className="grid grid-cols-1 gap-6">
        <motion.div className="space-y-6" variants={itemVariants}>
          {/* Activity Feed */}
          <ActivityFeed />
        </motion.div>
      </div>
    </motion.div>
  );
};

export default DashboardContainer;

function getPriorityTranslationKey(
  p: "LOW" | "MEDIUM" | "HIGH" | "URGENT"
): string {
  switch (p) {
    case "LOW":
      return "modals.taskDetails.priorities.low";
    case "MEDIUM":
      return "modals.taskDetails.priorities.medium";
    case "HIGH":
      return "modals.taskDetails.priorities.high";
    case "URGENT":
      return "modals.taskDetails.priorities.urgent";
    default:
      return "";
  }
}
export { getPriorityTranslationKey };

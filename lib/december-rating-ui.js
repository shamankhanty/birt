/** Display grade. A comparative podium position never masks a critical result.
 * Ties use the official shared position, with no arbitrary split.
 */
export function decemberDisplayStatus(org) {
  if (!org.complete || org.place === null || org.status === "Предварительно") return "Предварительно";
  if (org.status === "Требует внимания" || org.critical?.length) return "Требует внимания";
  if (org.place >= 1 && org.place <= 3) return "Лидер";
  if (org.status === "Лидер") return "Высокий результат";
  return org.status;
}

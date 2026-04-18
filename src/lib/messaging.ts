export function buildConversationId(userAId: string, userBId: string): string {
  const [left, right] = [userAId.trim().toLowerCase(), userBId.trim().toLowerCase()].sort();
  return `${left}:${right}`;
}
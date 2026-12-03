type SupabaseErrorInfo = {
  code?: string;
  message?: string;
  status?: number;
};

export function isMissingRelationError(error: SupabaseErrorInfo, relation: string) {
  const mentionsRelation = error.message?.toLowerCase().includes(relation.toLowerCase()) ?? false;
  return (
    (error.status === 404 || error.code === "PGRST205" || error.code === "42P01") &&
    mentionsRelation
  );
}

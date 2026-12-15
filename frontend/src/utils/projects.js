// Adapter si le schéma OpenAPI annonce une forme de réponse différente.
export function extractProjects(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.projects)) return data.projects;
  if (Array.isArray(data?.items)) return data.items;
  return null;
}
export function projectLabel(project, index) {
  if (typeof project === 'string') return project;
  return project?.title ?? project?.name ?? `Projet ${index + 1}`;
}

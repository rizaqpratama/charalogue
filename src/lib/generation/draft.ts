export type StudioDraft = { characterId: string; prompt: string; negativePrompt: string };

/** Carries a composed prompt to the studio in memory: too long for a URL, and gone on reload. */
let draft: StudioDraft | null = null;
export const setStudioDraft = (next: StudioDraft) => { draft = next; };
export const getStudioDraft = () => draft;

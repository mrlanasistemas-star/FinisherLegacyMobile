import type { LinkMode, TagLink } from '@/schemas/tag-link';

/**
 * "¿Qué abrirá esta tarjeta?" — the linked-card choice made before the NFC
 * write (pure, unit-tested). Each physical card keeps its own `/t/{code}`;
 * the backend binds it for good to a new memory, to one of mine, to the
 * memory of whoever invited me, or to my profile.
 */

export interface LinkChoice {
  mode: LinkMode;
  /** `link_story`: one of my memories. */
  storyPublicId: string | null;
  /** Shown on the confirmation / success screens. */
  storyTitle: string | null;
  /** `link_invite`: the token of a `/encadenar/{token}` link. */
  inviteToken: string;
  /** "¿Para quién es esta tarjeta?" — Papá, Tío Juan… (optional). */
  holderName: string;
}

/** Body fields added to `start` / `confirm`. */
export interface LinkPayload {
  mode: LinkMode;
  story_public_id?: string;
  invite_token?: string;
  holder_name?: string;
}

export const HOLDER_NAME_MAX = 40;

export function initialLinkChoice(inviteToken?: string | null): LinkChoice {
  const token = normalizeInviteToken(inviteToken ?? '');
  return { mode: token ? 'link_invite' : 'new', storyPublicId: null, storyTitle: null, inviteToken: token ?? '', holderName: '' };
}

/**
 * A pasted invite: the bare token, or the whole `https://…/encadenar/{token}`
 * link someone sent by WhatsApp. Null when it cannot be a token.
 */
export function normalizeInviteToken(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  const fromUrl = trimmed.match(/\/encadenar\/([A-Za-z0-9_-]+)/);
  const token = fromUrl ? fromUrl[1] : trimmed;
  return /^[A-Za-z0-9_-]{6,128}$/.test(token) ? token : null;
}

export function cleanHolderName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, HOLDER_NAME_MAX);
}

export type LinkChoiceProblem = 'story_required' | 'invite_required' | null;

/** What is still missing before writing (null = ready). */
export function linkChoiceProblem(choice: LinkChoice): LinkChoiceProblem {
  if (choice.mode === 'link_story' && !choice.storyPublicId) return 'story_required';
  if (choice.mode === 'link_invite' && !normalizeInviteToken(choice.inviteToken)) return 'invite_required';
  return null;
}

/** Links to something that already exists — the step that deserves a "this is permanent" confirmation. */
export function isLinkingMode(mode: LinkMode): boolean {
  return mode !== 'new';
}

/** The fields sent with `start` / `confirm`. Only the ones the mode uses. */
export function linkPayload(choice: LinkChoice): LinkPayload {
  const holder = cleanHolderName(choice.holderName);
  const payload: LinkPayload = { mode: choice.mode };
  if (choice.mode === 'link_story' && choice.storyPublicId) payload.story_public_id = choice.storyPublicId;
  if (choice.mode === 'link_invite') {
    const token = normalizeInviteToken(choice.inviteToken);
    if (token) payload.invite_token = token;
  }
  if (holder !== '') payload.holder_name = holder;
  return payload;
}

/** In-app destination of a linked card: the memory (or the athlete profile) it opens. */
export function linkedDestination(link: TagLink | null | undefined): string | null {
  if (!link) return null;
  if (link.type === 'athlete' && link.athlete_slug && /^[A-Za-z0-9_.-]+$/.test(link.athlete_slug)) return `/athlete/${link.athlete_slug}`;
  if (link.story_public_id && /^[A-Za-z0-9_-]{4,64}$/.test(link.story_public_id)) return `/stories/${link.story_public_id}`;
  return null;
}

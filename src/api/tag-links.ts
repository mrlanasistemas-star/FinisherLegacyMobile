import type { z } from 'zod';

import { apiClient } from '@/api/client';
import { AppError, toAppError } from '@/api/errors';
import { t } from '@/i18n';
import {
  linkableStorySchema,
  linkedTagSchema,
  linkInvitePreviewSchema,
  linkInviteSchema,
  type LinkableStory,
  type LinkedTag,
  type LinkInvite,
  type LinkInvitePreview,
} from '@/schemas/tag-link';

/**
 * Linked cards ("tarjetas encadenadas") — several NFC cards of the same
 * medal opening one memory. See src/schemas/tag-link.ts for the contract.
 */

function unwrap(body: unknown): unknown {
  return body && typeof body === 'object' && 'data' in body ? (body as { data: unknown }).data : body;
}

function parsed<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new AppError({ kind: 'server', message: t('Respuesta inesperada del servidor.') });
  return result.data;
}

/** Rows that do not match the contract are dropped instead of breaking the list. */
function parsedList<T>(schema: z.ZodType<T>, rows: unknown): T[] {
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((row) => {
    const result = schema.safeParse(row);
    return result.success ? [result.data] : [];
  });
}

const story = (publicId: string) => `stories/${encodeURIComponent(publicId)}`;

/** `GET /me/linkable-stories` — my memories a new card can be linked to. */
export async function getLinkableStories(): Promise<LinkableStory[]> {
  try {
    const { data } = await apiClient.get('me/linkable-stories');
    return parsedList(linkableStorySchema, unwrap(data));
  } catch (error) {
    throw toAppError(error);
  }
}

/** `GET /stories/{id}/linked-tags` — the cards linked to one of my memories. */
export async function getLinkedTags(publicId: string): Promise<LinkedTag[]> {
  try {
    const { data } = await apiClient.get(`${story(publicId)}/linked-tags`);
    return parsedList(linkedTagSchema, unwrap(data));
  } catch (error) {
    throw toAppError(error);
  }
}

/** `POST /stories/{id}/link-invites` — a link someone else opens to link their own card to this memory. */
export async function createLinkInvite(publicId: string, input: { holder_name?: string; max_uses?: number } = {}): Promise<LinkInvite> {
  try {
    const { data } = await apiClient.post(`${story(publicId)}/link-invites`, input);
    return parsed(linkInviteSchema, unwrap(data));
  } catch (error) {
    throw toAppError(error);
  }
}

/** `DELETE /stories/{id}/link-invites/{token}` — the invite stops working at once. */
export async function revokeLinkInvite(publicId: string, token: string): Promise<void> {
  try {
    await apiClient.delete(`${story(publicId)}/link-invites/${encodeURIComponent(token)}`);
  } catch (error) {
    throw toAppError(error);
  }
}

/** `GET /link-invites/{token}` — public preview of an invite (memory title, who sent it). */
export async function getLinkInvitePreview(token: string): Promise<LinkInvitePreview> {
  try {
    const { data } = await apiClient.get(`link-invites/${encodeURIComponent(token)}`);
    return parsed(linkInvitePreviewSchema, unwrap(data));
  } catch (error) {
    throw toAppError(error);
  }
}

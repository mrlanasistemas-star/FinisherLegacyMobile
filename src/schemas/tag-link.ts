import { z } from 'zod';

/**
 * Linked cards ("tarjetas encadenadas"): several NFC cards of the same
 * medal — one for the athlete, one for Dad, one for an uncle… — each with
 * its own `/t/{code}`, all opening the same memory (or profile). The link
 * is set once at activation and is permanent (`locked: true`).
 *
 * Endpoints: `GET /tags/{code}` (`link`), `GET /me/linkable-stories`,
 * `POST|DELETE /stories/{id}/link-invites`, `GET /stories/{id}/linked-tags`,
 * `GET /link-invites/{token}`.
 */

export const LINK_MODES = ['new', 'link_story', 'link_invite', 'link_profile'] as const;
export type LinkMode = (typeof LINK_MODES)[number];

/** What a tapped card is permanently linked to (null when it is a card of its own). */
export const tagLinkSchema = z.object({
  type: z.enum(['story', 'athlete']).catch('story'),
  story_public_id: z.string().nullish(),
  athlete_slug: z.string().nullish(),
  profile_url: z.string().nullish(),
  holder_name: z.string().nullish(),
  linked_at: z.string().nullish(),
  locked: z.boolean().optional(),
});

/** One of my memories a new card can be linked to. */
export const linkableStorySchema = z.object({
  public_id: z.string(),
  title: z.string().nullish(),
  cover_url: z.string().nullish(),
  event_name: z.string().nullish(),
  race_name: z.string().nullish(),
  medal_label: z.string().nullish(),
  linked_cards_count: z.coerce.number().catch(0).optional(),
});

/** A card linked to one of my memories. */
export const linkedTagSchema = z.object({
  serial_masked: z.string().nullish(),
  holder_name: z.string().nullish(),
  linked_at: z.string().nullish(),
  last_tap_at: z.string().nullish(),
  owner_first_name: z.string().nullish(),
  mine: z.boolean().optional(),
});

export const linkInviteSchema = z.object({
  token: z.string().min(1),
  url: z.string().min(1),
  expires_at: z.string().nullish(),
});

export const linkInvitePreviewSchema = z.object({
  /** Backend sends `story_title`; `title` kept as an alias. */
  story_title: z.string().nullish(),
  title: z.string().nullish(),
  holder_name: z.string().nullish(),
  state: z.string().nullish(),
  owner_first_name: z.string().nullish(),
  cover_url: z.string().nullish(),
  valid: z.boolean(),
});

export type TagLink = z.infer<typeof tagLinkSchema>;
export type LinkableStory = z.infer<typeof linkableStorySchema>;
export type LinkedTag = z.infer<typeof linkedTagSchema>;
export type LinkInvite = z.infer<typeof linkInviteSchema>;
export type LinkInvitePreview = z.infer<typeof linkInvitePreviewSchema>;

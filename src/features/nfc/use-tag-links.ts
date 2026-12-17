import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { createLinkInvite, getLinkableStories, getLinkedTags, getLinkInvitePreview } from '@/api/tag-links';
import { ensureOnline } from '@/utils/network';

export const tagLinkKeys = {
  linkable: ['tag-links', 'linkable-stories'] as const,
  linked: (publicId: string) => ['tag-links', 'linked', publicId] as const,
  invite: (token: string) => ['tag-links', 'invite', token] as const,
};

export function useLinkableStories(enabled = true) {
  return useQuery({ queryKey: tagLinkKeys.linkable, queryFn: getLinkableStories, enabled });
}

export function useLinkedTags(publicId: string, enabled = true) {
  return useQuery({ queryKey: tagLinkKeys.linked(publicId), queryFn: () => getLinkedTags(publicId), enabled: enabled && publicId !== '' });
}

export function useLinkInvitePreview(token: string | null) {
  return useQuery({ queryKey: tagLinkKeys.invite(token ?? ''), queryFn: () => getLinkInvitePreview(token ?? ''), enabled: !!token, retry: false });
}

export function useCreateLinkInvite(publicId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { holder_name?: string } = {}) => {
      await ensureOnline();
      return createLinkInvite(publicId, input);
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: tagLinkKeys.linked(publicId) }),
  });
}

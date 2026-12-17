import { cleanHolderName, initialLinkChoice, isLinkingMode, linkChoiceProblem, linkedDestination, linkPayload, normalizeInviteToken, type LinkChoice } from './link-mode';

const base: LinkChoice = { mode: 'new', storyPublicId: null, storyTitle: null, inviteToken: '', holderName: '' };

describe('linkPayload', () => {
  it('new memory: only the mode (and who it is for)', () => {
    expect(linkPayload(base)).toEqual({ mode: 'new' });
    expect(linkPayload({ ...base, holderName: '  Tío   Juan ' })).toEqual({ mode: 'new', holder_name: 'Tío Juan' });
  });

  it('link to one of my medals sends the story', () => {
    expect(linkPayload({ ...base, mode: 'link_story', storyPublicId: 'abc123', holderName: 'Papá' })).toEqual({ mode: 'link_story', story_public_id: 'abc123', holder_name: 'Papá' });
  });

  it('invite accepts the bare token or the shared link', () => {
    expect(linkPayload({ ...base, mode: 'link_invite', inviteToken: 'https://finisherlegacy.com/encadenar/Tok_123456' })).toEqual({ mode: 'link_invite', invite_token: 'Tok_123456' });
    expect(linkPayload({ ...base, mode: 'link_invite', inviteToken: ' Tok_123456 ' })).toEqual({ mode: 'link_invite', invite_token: 'Tok_123456' });
  });

  it('profile ignores story and token', () => {
    expect(linkPayload({ ...base, mode: 'link_profile', storyPublicId: 'x', inviteToken: 'abcdefgh' })).toEqual({ mode: 'link_profile' });
  });
});

describe('link choice rules', () => {
  it('reports what is missing', () => {
    expect(linkChoiceProblem(base)).toBeNull();
    expect(linkChoiceProblem({ ...base, mode: 'link_story' })).toBe('story_required');
    expect(linkChoiceProblem({ ...base, mode: 'link_invite', inviteToken: 'x' })).toBe('invite_required');
    expect(linkChoiceProblem({ ...base, mode: 'link_invite', inviteToken: 'abcdef12' })).toBeNull();
  });

  it('only linking modes ask for the permanent-link confirmation', () => {
    expect(isLinkingMode('new')).toBe(false);
    expect(isLinkingMode('link_story')).toBe(true);
    expect(isLinkingMode('link_profile')).toBe(true);
  });

  it('an invite deep link preselects link_invite', () => {
    expect(initialLinkChoice('abcdef12')).toEqual(expect.objectContaining({ mode: 'link_invite', inviteToken: 'abcdef12' }));
    expect(initialLinkChoice(undefined).mode).toBe('new');
    expect(normalizeInviteToken('no válido!')).toBeNull();
    expect(cleanHolderName('x'.repeat(60))).toHaveLength(40);
  });
});

describe('linkedDestination', () => {
  it('opens the linked memory or profile', () => {
    expect(linkedDestination(null)).toBeNull();
    expect(linkedDestination({ type: 'story', story_public_id: 'abc12345' })).toBe('/stories/abc12345');
    expect(linkedDestination({ type: 'athlete', athlete_slug: 'ana.r' })).toBe('/athlete/ana.r');
    expect(linkedDestination({ type: 'story', story_public_id: '../x' })).toBeNull();
  });
});

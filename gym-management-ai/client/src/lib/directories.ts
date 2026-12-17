import { apiList } from './api';
import { useResource } from './useResource';
import type { Member, Plan, Subscription } from './types';

/**
 * Membership plans have no endpoint of their own on this API. The plans that
 * exist are the ones attached to members and subscriptions, so the directory is
 * built from those two lists and de-duplicated by id.
 */
export function usePlanDirectory(): Plan[] {
  const { data } = useResource<Plan[]>(async () => {
    const [members, subscriptions] = await Promise.all([
      apiList<Member>('/members', { limit: 100 }),
      apiList<Subscription>('/subscriptions', { limit: 100 }),
    ]);

    const byId = new Map<string, Plan>();
    for (const member of members.items) {
      if (member.plan) byId.set(member.plan.id, member.plan);
    }
    for (const subscription of subscriptions.items) {
      if (subscription.plan) byId.set(subscription.plan.id, subscription.plan);
    }
    return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, []);

  return data ?? [];
}

/** Members whose name, email or phone matches the search term. */
export function useMemberSearch(term: string, limit = 8): {
  members: Member[];
  loading: boolean;
  error: string | null;
} {
  const { data, loading, error } = useResource<Member[]>(
    async () => (await apiList<Member>('/members', { search: term, limit })).items,
    [term, limit],
    { enabled: term.length > 0 }
  );

  return { members: data ?? [], loading, error };
}

/**
 * The memberships money can be taken for. The API filters by one status at a
 * time, so this reads the newest page and keeps the open ones.
 */
export function useOpenSubscriptions(): {
  subscriptions: Subscription[];
  loading: boolean;
  error: string | null;
  reload: () => void;
} {
  const { data, loading, error, reload } = useResource<Subscription[]>(
    async () => (await apiList<Subscription>('/subscriptions', { limit: 100 })).items,
    []
  );

  const subscriptions = (data ?? []).filter((subscription) =>
    ['PENDING', 'ACTIVE', 'FROZEN'].includes(subscription.status)
  );

  return { subscriptions, loading, error, reload };
}

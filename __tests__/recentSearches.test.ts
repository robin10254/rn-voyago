import { MAX_RECENT, pushRecent, useRecentSearches, type RecentRoute } from '@/store/recentSearches';

const route = (from: string, to: string): RecentRoute => ({
  from: { code: from, city: from },
  to: { code: to, city: to },
});

describe('recent searches', () => {
  it('puts the newest route first', () => {
    const list = pushRecent([route('DAC', 'CXB')], route('DAC', 'CGP'));
    expect(list.map((r) => r.to.code)).toEqual(['CGP', 'CXB']);
  });

  it('moves a repeated route to the top instead of duplicating it', () => {
    const list = pushRecent([route('DAC', 'CGP'), route('DAC', 'CXB')], route('DAC', 'CXB'));
    expect(list.map((r) => r.to.code)).toEqual(['CXB', 'CGP']);
  });

  it(`keeps at most ${MAX_RECENT}`, () => {
    let list: RecentRoute[] = [];
    for (const to of ['A', 'B', 'C', 'D', 'E', 'F', 'G']) list = pushRecent(list, route('DAC', to));
    expect(list).toHaveLength(MAX_RECENT);
    expect(list[0].to.code).toBe('G');
  });

  it('ignores a route to the same airport', () => {
    expect(pushRecent([], route('DAC', 'DAC'))).toEqual([]);
  });

  it('store add / remove / clear', () => {
    const { add, remove, clear } = useRecentSearches.getState();
    clear();
    add(route('DAC', 'CXB'));
    add(route('DAC', 'CGP'));
    remove(route('DAC', 'CXB'));
    expect(useRecentSearches.getState().routes.map((r) => r.to.code)).toEqual(['CGP']);
    clear();
    expect(useRecentSearches.getState().routes).toEqual([]);
  });
});

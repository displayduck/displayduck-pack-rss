import { signal, Widget, type Signal, type WidgetConfigValues } from '@displayduck/base';
import { parseFeed, type FeedEntry } from './feed-parser';

// One cache per widget: the last good feed, so it shows on a launch without network.
// Each successful fetch overwrites it, which drops items that left the feed.
const CACHE_KEY = 'feed-cache';
// localStorage is small and shared by all widgets: very large images are not cached.
const MAX_CACHED_IMAGE_LENGTH = 300_000;

type FeedCache = { url: string; skip: number; max: number; entries: FeedEntry[]; images: [string, string][] };

type RssConfig = WidgetConfigValues & {
  url?: string;
  refreshInterval?: number;
  maxItems?: number;
  skipItems?: number;
  shadow?: boolean;
  alignment?: string;
};

export class DisplayDuckWidget extends Widget<RssConfig> {
  private refreshTimerId: ReturnType<typeof setInterval> | null = null;
  private lastAppliedUrl = '';
  private lastAppliedInterval = 0;
  private lastAppliedMaxItems = 5;
  private lastAppliedSkipItems = 0;
  private effectiveInterval = 0;
  private effectiveMaxItems = 5;
  private effectiveSkipItems = 0;

  public readonly feedEntries: Signal<FeedEntry[]>;
  public readonly errorMessage: Signal<string | null>;
  public readonly fetching: Signal<boolean>;
  public readonly shadows: Signal<boolean> = signal(false);
  public readonly alignment: Signal<string> = signal('left');

  private readonly feedEntriesState = signal<FeedEntry[]>([]);
  private readonly errorMessageState = signal<string | null>(null);
  private readonly fetchingState = signal(false);
  // Remote image URL -> data URL. The app's CSP blocks remote images, so they go through the network permission.
  private imageCache = new Map<string, string>();

  public constructor() {
    super();
    this.feedEntries = this.feedEntriesState;
    this.errorMessage = this.errorMessageState;
    this.fetching = this.fetchingState;
  }

  public onInit(): void {
    this.applyInputs();
  }

  public onUpdate(): void {
    this.applyInputs();
  }

  public onDestroy(): void {
    if (this.refreshTimerId) {
      clearInterval(this.refreshTimerId);
      this.refreshTimerId = null;
    }
  }

  public entries(): FeedEntry[] {
    return this.feedEntries();
  }

  public feedClass(): string {
    const count = Math.max(0, Math.min(5, this.entries().length));
    return `feed-items-${count}`;
  }

  public showEntries(): boolean {
    return !this.errorMessage() && !this.fetching() && this.entries().length > 0;
  }

  public showFetchingState(): boolean {
    return this.fetching();
  }

  public showErrorState(): boolean {
    return !this.fetching() && !this.showEntries();
  }

  public shadowsEnabled(): boolean {
    return this.shadows();
  }

  public alignmentClass(): string {
    return `align-${this.alignment()}`;
  }

  private getConfig<T>(key: string, fallback: T): T {
    return (this.config as Record<string, unknown>)[key] as T ?? fallback;
  }

  private applyInputs(): void {
    const nextUrl = String(this.getConfig('url', '') ?? '').trim();
    const refreshIntervalCandidate = Number(this.getConfig('refreshInterval', 0));
    const nextInterval = Number.isFinite(refreshIntervalCandidate)
      ? Math.max(0, Math.floor(refreshIntervalCandidate))
      : 0;
    const parsedMaxItems = Number(this.getConfig('maxItems', 5));
    const nextMaxItems = Number.isFinite(parsedMaxItems)
      ? Math.max(1, Math.min(5, Math.floor(parsedMaxItems)))
      : 5;
    const parsedSkipItems = Number(this.getConfig('skipItems', 0));
    const nextSkipItems = Number.isFinite(parsedSkipItems)
      ? Math.max(0, Math.floor(parsedSkipItems))
      : 0;
    const nextShadows = Boolean(this.getConfig('shadow', false));
    const nextAlignment = String(this.getConfig('alignment', 'left'));

    this.shadows.set(nextShadows);
    this.alignment.set(nextAlignment);

    const changed =
      nextUrl !== this.lastAppliedUrl ||
      nextInterval !== this.lastAppliedInterval ||
      nextMaxItems !== this.lastAppliedMaxItems ||
      nextSkipItems !== this.lastAppliedSkipItems;

    if (!changed) {
      return;
    }

    this.lastAppliedUrl = nextUrl;
    this.lastAppliedInterval = nextInterval;
    this.lastAppliedMaxItems = nextMaxItems;
    this.lastAppliedSkipItems = nextSkipItems;
    this.effectiveInterval = nextInterval;
    this.effectiveMaxItems = nextMaxItems;
    this.effectiveSkipItems = nextSkipItems;
    this.configureRefreshTimer();
    void this.fetchFeed();
  }

  private configureRefreshTimer(): void {
    if (this.refreshTimerId) {
      clearInterval(this.refreshTimerId);
      this.refreshTimerId = null;
    }

    if (this.effectiveInterval <= 0) {
      return;
    }

    const refreshMs = this.effectiveInterval * 60_000;
    this.refreshTimerId = setInterval(() => {
      void this.fetchFeed();
    }, refreshMs);
  }

  private async fetchFeed(): Promise<void> {
    const targetUrl = this.lastAppliedUrl;
    if (!targetUrl) {
      this.updateEntries([]);
      this.errorMessageState.set('No RSS URL provided');
      return;
    }

    try {
      new URL(targetUrl);
    } catch {
      this.updateEntries([]);
      this.errorMessageState.set('Invalid RSS URL');
      return;
    }

    if (!this.permissions.has('network')) {
      this.updateEntries([]);
      this.errorMessageState.set('Enable network access in widget settings.');
      return;
    }

    const hasExistingEntries = this.feedEntries().length > 0 || await this.restoreCache(targetUrl);
    if (!hasExistingEntries) {
      this.fetchingState.set(true);
      this.app.setLoading(true);
    }
    this.errorMessageState.set(null);

    try {
      const text = await this.network.fetch(targetUrl);
      const entries = parseFeed(text)
        .slice(this.effectiveSkipItems, this.effectiveSkipItems + this.effectiveMaxItems);
      this.updateEntries(await this.loadImages(entries));
      void this.saveCache(targetUrl, entries);
    } catch (error) {
      this.logFeedFetchError(targetUrl, error);
      if (!hasExistingEntries) {
        this.updateEntries([]);
        this.errorMessageState.set(this.buildUserFacingFetchError(error));
      }
    } finally {
      this.fetchingState.set(false);
      this.app.setLoading(false);
    }
  }

  private async loadImages(entries: FeedEntry[]): Promise<FeedEntry[]> {
    const cache = new Map<string, string>();
    const loaded = await Promise.all(entries.map(async (entry) => {
      const url = entry.imageUrl;
      if (!/^https?:\/\//i.test(url)) {
        return entry;
      }
      const dataUrl = cache.get(url)
        ?? (this.imageCache.get(url) || await this.network.fetchAsDataUrl(url).catch(() => ''));
      cache.set(url, dataUrl);
      return { ...entry, imageUrl: dataUrl };
    }));
    this.imageCache = cache; // keep only the images still in the feed
    return loaded;
  }

  private withCachedImages(entries: FeedEntry[]): FeedEntry[] {
    return entries.map((entry) => /^https?:\/\//i.test(entry.imageUrl)
      ? { ...entry, imageUrl: this.imageCache.get(entry.imageUrl) ?? '' }
      : entry);
  }

  private async restoreCache(url: string): Promise<boolean> {
    try {
      const cache = JSON.parse((await this.storage.get(CACHE_KEY)) ?? 'null') as FeedCache | null;
      if (!cache || cache.url !== url || cache.skip !== this.effectiveSkipItems || cache.max !== this.effectiveMaxItems
        || !Array.isArray(cache.entries) || !cache.entries.length) {
        return false;
      }
      this.imageCache = new Map(cache.images);
      this.updateEntries(this.withCachedImages(cache.entries));
      return true;
    } catch {
      return false;
    }
  }

  private async saveCache(url: string, entries: FeedEntry[]): Promise<void> {
    const images = [...this.imageCache].filter(([, dataUrl]) => dataUrl && dataUrl.length <= MAX_CACHED_IMAGE_LENGTH);
    const cache: FeedCache = { url, skip: this.effectiveSkipItems, max: this.effectiveMaxItems, entries, images };
    await this.storage.set(CACHE_KEY, JSON.stringify(cache)).catch(() => undefined);
  }

  private updateEntries(newEntries: FeedEntry[]): void {
    if (!this.areEntriesEqual(this.feedEntries(), newEntries)) {
      this.feedEntriesState.set(newEntries);
    }
  }

  private areEntriesEqual(current: FeedEntry[], next: FeedEntry[]): boolean {
    if (current.length !== next.length) {
      return false;
    }

    for (let index = 0; index < current.length; index += 1) {
      const left = current[index];
      const right = next[index];
      if (
        left.title !== right.title ||
        left.link !== right.link ||
        left.description !== right.description ||
        left.pubDate !== right.pubDate ||
        left.imageUrl !== right.imageUrl
      ) {
        return false;
      }
    }

    return true;
  }

  private logFeedFetchError(targetUrl: string, error: unknown): void {
    const ownProps = error && typeof error === 'object' ? Object.getOwnPropertyNames(error) : [];
    if (error instanceof Error) {
      console.error('Failed to fetch RSS feed', {
        url: targetUrl,
        message: error.message,
        name: error.name,
        stack: error.stack,
        ownProps,
        raw: error,
      });
      return;
    }

    console.error('Failed to fetch RSS feed', {
      url: targetUrl,
      ownProps,
      error,
    });
  }

  private buildUserFacingFetchError(error: unknown): string {
    const base = 'Failed to fetch RSS feed';
    const message =
      error instanceof Error
        ? error.message
        : typeof error === 'string'
          ? error
          : '';

    if (!message) {
      return base;
    }

    const parenthesizedStatus = message.match(/\((\d{3}\s+[^)]+)\)/);
    if (parenthesizedStatus?.[1]) {
      return `${base} (${parenthesizedStatus[1].trim()})`;
    }

    const inlineStatus = message.match(/\bHTTP\s+(\d{3}(?:\s+[A-Za-z][A-Za-z\s-]*)?)/i);
    if (inlineStatus?.[1]) {
      return `${base} (${inlineStatus[1].trim()})`;
    }

    return base;
  }

}

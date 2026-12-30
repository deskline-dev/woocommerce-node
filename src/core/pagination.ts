/**
 * Cursor pagination. List endpoints return one page plus a
 * `nextCursor` when more records exist. Cursors stay valid for 24
 * hours. Iteration stops on an empty page, a missing cursor, or a
 * cursor the server already handed out, so a bad cursor cannot loop
 * forever.
 */
export interface CursorPageResponse<T> {
  data: T[];
  nextCursor?: string | null;
}

export class CursorPage<T> implements AsyncIterable<T> {
  readonly data: T[];
  readonly nextCursor: string | null;
  private readonly fetchNext: (() => Promise<CursorPage<T>>) | null;

  constructor(
    body: CursorPageResponse<T>,
    fetchNext: (() => Promise<CursorPage<T>>) | null,
  ) {
    this.data = Array.isArray(body?.data) ? body.data : [];
    this.nextCursor =
      typeof body?.nextCursor === "string" ? body.nextCursor : null;
    this.fetchNext = fetchNext;
  }

  hasNextPage(): boolean {
    return Boolean(this.nextCursor && this.fetchNext && this.data.length);
  }

  async getNextPage(): Promise<CursorPage<T>> {
    if (!this.fetchNext) {
      throw new Error("This page cannot fetch a next page.");
    }
    return this.fetchNext();
  }

  async *[Symbol.asyncIterator](): AsyncIterator<T> {
    let page: CursorPage<T> = this;
    const seen = new Set<string>();
    for (;;) {
      for (const item of page.data) yield item;
      if (!page.hasNextPage() || !page.nextCursor) return;
      if (seen.has(page.nextCursor)) return;
      seen.add(page.nextCursor);
      page = await page.getNextPage();
    }
  }
}

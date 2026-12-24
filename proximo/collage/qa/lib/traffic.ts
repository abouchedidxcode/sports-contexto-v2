import type { Session } from "./browser";

/** One request with everything that went over the wire for it. */
export interface Exchange {
  id: string;
  method: string;
  url: string;
  type: string;
  /** Milliseconds since the epoch. */
  asked: number;
  answered: number | null;
  status: number;
  mime: string;
  sent: string;
  headers: string;
  body: string;
  /** Bytes over the wire, headers included. 0 when it came out of the browser's own cache. */
  bytes: number;
  cached: boolean;
}

const TEXT = /json|javascript|text|xml|svg|x-component/;

/** Listens to every request of a Chrome session and keeps what was said in both directions. */
export class Traffic {
  readonly exchanges: Exchange[] = [];
  private readonly open = new Map<string, Exchange>();
  private readonly reading = new Set<Promise<void>>();
  private zero = 0;

  constructor(private readonly session: Session, private readonly bodies = true) {}

  async start(): Promise<void> {
    const { cdp } = this.session;
    cdp.on("Network.requestWillBeSent", ({ requestId, request, type, timestamp, wallTime, redirectResponse }) => {
      this.zero = wallTime - timestamp;
      const before = this.open.get(requestId);
      if (before && redirectResponse) before.answered = wallTime * 1000;
      const exchange: Exchange = { id: requestId, method: request.method, url: request.url, type: type ?? "Other", asked: wallTime * 1000, answered: null, status: 0, mime: "", sent: request.postData ?? "", headers: JSON.stringify(request.headers), body: "", bytes: 0, cached: false };
      this.open.set(requestId, exchange);
      this.exchanges.push(exchange);
    });
    cdp.on("Network.requestServedFromCache", ({ requestId }) => { const exchange = this.open.get(requestId); if (exchange) exchange.cached = true; });
    cdp.on("Network.responseReceived", ({ requestId, response }) => {
      const exchange = this.open.get(requestId);
      if (!exchange) return;
      Object.assign(exchange, { status: response.status, mime: response.mimeType, headers: `${exchange.headers}\n${JSON.stringify(response.headers)}`, cached: exchange.cached || response.fromDiskCache === true });
    });
    cdp.on("Network.loadingFinished", ({ requestId, timestamp, encodedDataLength }) => {
      const exchange = this.open.get(requestId);
      if (!exchange) return;
      exchange.answered = (timestamp + this.zero) * 1000;
      exchange.bytes = encodedDataLength;
      if (!this.bodies || !TEXT.test(exchange.mime)) return;
      const work: Promise<void> = cdp.send("Network.getResponseBody", { requestId }).then(({ body, base64Encoded }) => { exchange.body = base64Encoded ? Buffer.from(body, "base64").toString("utf8") : body; }, () => undefined);
      this.reading.add(work);
      void work.finally(() => this.reading.delete(work));
    });
    await cdp.send("Network.enable", { maxTotalBufferSize: 200_000_000, maxResourceBufferSize: 50_000_000, maxPostDataSize: 1_000_000 });
  }

  /** Waits until every answer that has arrived has been read. */
  async settled(): Promise<Exchange[]> { while (this.reading.size > 0) await Promise.all(this.reading); return [...this.exchanges]; }
}

import { HttpException } from '@nestjs/common';

// Source addresses are used only in this bounded, one-minute in-memory limit.
export class WriteLimit {
  private until = 0;
  private readonly counts = new Map<string, number>();
  constructor(private readonly maximum: number) {}
  check(source: string) {
    if (Date.now() >= this.until) {
      this.counts.clear();
      this.until = Date.now() + 60000;
    }
    const count = this.counts.get(source) ?? 0;
    if (count >= this.maximum || (!count && this.counts.size >= 10000))
      throw new HttpException('Please try again in a minute.', 429);
    this.counts.set(source, count + 1);
  }
}

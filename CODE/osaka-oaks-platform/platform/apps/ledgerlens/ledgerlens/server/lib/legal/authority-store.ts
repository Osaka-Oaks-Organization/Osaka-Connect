import { createHash } from 'crypto';
import { Authority, AuthorityCorpus } from './types';
import authorityCorpusData from './authority-corpus.json';

export class AuthorityStore {
  private _by_id: Map<string, Authority>;
  public readonly corpus_version: string;
  public readonly pins: AuthorityCorpus['pins'];

  constructor(corpus?: AuthorityCorpus) {
    const data = corpus || (authorityCorpusData as AuthorityCorpus);
    this.corpus_version = data.corpus_version;
    this.pins = data.pins;
    this._by_id = new Map();

    for (const auth of data.authorities) {
      this._by_id.set(auth.id, auth);
    }
  }

  get(aid: string): Authority {
    const authority = this._by_id.get(aid);
    if (!authority) {
      throw new Error(`Authority not found: ${aid}`);
    }
    return authority;
  }

  cite(ids: string[]): Authority[] {
    return ids.map(id => this.get(id));
  }

  contentHash(authority: Authority): string {
    return createHash('sha256')
      .update(authority.text)
      .digest('hex')
      .substring(0, 16);
  }

  all(): Authority[] {
    return Array.from(this._by_id.values());
  }
}

export const authorityStore = new AuthorityStore();

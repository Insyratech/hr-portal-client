export type InventorySearchOption = {
  value: string;
  label: string;
  name?: string;
  size?: string;
  searchTerms?: readonly (string | null | undefined)[];
  disabled?: boolean;
};

type SearchField = {
  text: string;
  tokens: string[];
};

export type IndexedInventorySearchOption = {
  option: InventorySearchOption;
  name: SearchField;
  fields: SearchField[];
  initials: string[];
};

export type InventorySearchResult = {
  option: InventorySearchOption;
  matchedTerm?: string;
};

type SearchClause = {
  token: string;
  unit?: string;
};

function normalize(value: string): string {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[µμ]/g, 'u');
}

function canonicalNumber(value: string): string {
  return value.includes('.') ? value.replace(/0+$/, '').replace(/\.$/, '') : value;
}

function isNumber(value: string): boolean {
  return /^\d/.test(value);
}

function tokenize(value: string): string[] {
  return (normalize(value).match(/\d+(?:\.\d+)?|\p{L}+/gu) ?? []).map((token) =>
    isNumber(token) ? canonicalNumber(token) : token,
  );
}

function field(text: string): SearchField {
  return { text, tokens: tokenize(text) };
}

function nameWords(value: string): string[] {
  return tokenize(value.replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2'));
}

export function indexInventorySearchOptions(
  options: readonly InventorySearchOption[],
): IndexedInventorySearchOption[] {
  return options.map((option) => {
    const name = field(option.name ?? option.label);
    const texts = [name.text, option.size, option.label, ...(option.searchTerms ?? [])];
    const unique = new Set<string>();
    for (const text of texts) {
      const trimmed = text?.trim();
      if (trimmed) unique.add(trimmed);
    }
    const words = nameWords(name.text);
    const initials = new Set<string>();
    if (words.length > 1) {
      initials.add(words.map((word) => word[0]).join(''));
      const letters = words.filter((word) => !isNumber(word));
      if (letters.length > 1) initials.add(letters.map((word) => word[0]).join(''));
    }
    return {
      option,
      name,
      fields: [...unique].map(field),
      initials: [...initials],
    };
  });
}

/** Match abbreviations formed from prefixes of consecutive words in a name. */
function matchesWordPrefixes(query: string, words: string[]): boolean {
  if (query.length < 2 || words.length < 2 || isNumber(query)) return false;
  const memo = new Map<string, boolean>();

  function visit(position: number, wordIndex: number, used: number): boolean {
    if (position === query.length) return used >= 2;
    if (wordIndex >= words.length) return false;
    const key = `${position}:${wordIndex}:${used}`;
    const cached = memo.get(key);
    if (cached !== undefined) return cached;

    const word = words[wordIndex]!;
    let matched = false;
    for (let length = 1; length <= word.length && position + length <= query.length; length += 1) {
      if (query[position + length - 1] !== word[length - 1]) break;
      if (visit(position + length, wordIndex + 1, used + 1)) {
        matched = true;
        break;
      }
    }
    memo.set(key, matched);
    return matched;
  }

  return visit(0, 0, 0);
}

function matchesClause(searchField: SearchField, clause: SearchClause): boolean {
  const { tokens } = searchField;
  if (clause.unit) {
    return tokens.some(
      (token, index) =>
        token === clause.token && (tokens[index + 1]?.startsWith(clause.unit!) ?? false),
    );
  }
  if (isNumber(clause.token)) {
    return tokens.some((token) => isNumber(token) && token.startsWith(clause.token));
  }
  return tokens.some((token) => token.includes(clause.token));
}

function parseQuery(
  query: string,
  indexed: readonly IndexedInventorySearchOption[],
): SearchClause[] {
  // Learn which words follow numbers from the current data, so any stored size or unit works.
  const suffixes = new Set<string>();
  for (const item of indexed) {
    for (const searchField of item.fields) {
      searchField.tokens.forEach((token, index, tokens) => {
        const next = tokens[index + 1];
        if (isNumber(token) && next && !isNumber(next)) suffixes.add(next);
      });
    }
  }

  const parts: Array<{ token: string; chunk: number }> = [];
  query
    .trim()
    .split(/\s+/)
    .forEach((chunk, chunkIndex) => {
      for (const token of tokenize(chunk)) parts.push({ token, chunk: chunkIndex });
    });

  const clauses: SearchClause[] = [];
  for (let index = 0; index < parts.length; index += 1) {
    const current = parts[index]!;
    const next = parts[index + 1];
    if (isNumber(current.token) && next && !isNumber(next.token)) {
      const attached = current.chunk === next.chunk;
      const knownSuffix =
        suffixes.has(next.token) ||
        (index + 1 === parts.length - 1 &&
          [...suffixes].some((suffix) => suffix.startsWith(next.token)));
      if (attached || knownSuffix) {
        clauses.push({ token: current.token, unit: next.token });
        index += 1;
        continue;
      }
    }
    clauses.push({ token: current.token });
  }
  return clauses;
}

export function filterInventorySearchOptions(
  indexed: readonly IndexedInventorySearchOption[],
  query: string,
): InventorySearchResult[] {
  if (!query.trim()) return indexed.map(({ option }) => ({ option }));
  const clauses = parseQuery(query, indexed);
  if (!clauses.length) {
    const literal = normalize(query.trim());
    return indexed
      .filter((item) =>
        item.fields.some((searchField) => normalize(searchField.text).includes(literal)),
      )
      .map(({ option }) => ({ option }));
  }

  const normalizedQuery = tokenize(query).join(' ');
  const ranked: Array<InventorySearchResult & { score: number; index: number }> = [];

  indexed.forEach((item, index) => {
    let score = 0;
    let matchedTerm: string | undefined;
    const nameText = item.name.tokens.join(' ');
    const words = nameWords(item.name.text);
    const visible = normalize(`${item.option.label} ${item.option.size ?? ''}`);

    for (const clause of clauses) {
      if (matchesClause(item.name, clause)) continue;

      const initialMatch =
        !clause.unit &&
        clause.token.length >= 2 &&
        item.initials.some((initial) => initial.startsWith(clause.token));
      if (initialMatch) {
        score += 2;
        continue;
      }

      const matched = item.fields.find((searchField) => matchesClause(searchField, clause));
      if (matched) {
        score += 4;
        if (!matchedTerm && !visible.includes(normalize(matched.text))) {
          matchedTerm = matched.text;
        }
        continue;
      }

      if (!clause.unit && matchesWordPrefixes(clause.token, words)) {
        score += 6;
        continue;
      }
      return;
    }

    if (nameText === normalizedQuery) score -= 100;
    else if (nameText.startsWith(normalizedQuery)) score -= 20;
    else if (item.initials.includes(normalizedQuery)) score -= 10;

    ranked.push({ option: item.option, matchedTerm, score, index });
  });

  return ranked
    .sort((a, b) => a.score - b.score || a.index - b.index)
    .map(({ option, matchedTerm }) => ({ option, matchedTerm }));
}

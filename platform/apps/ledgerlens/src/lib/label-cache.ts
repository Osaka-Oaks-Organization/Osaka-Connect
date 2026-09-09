'use client';

import { useEffect, useState } from 'react';
import { uniqueTags } from '@/domain/labels';
import { COMMON_VENDORS } from '@/domain/pf/merchant';

const TAGS_KEY = 'ledgerlens.tags.v1';
const VENDORS_KEY = 'ledgerlens.vendors.v1';

function readList(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      : [];
  } catch {
    return [];
  }
}

function writeList(key: string, values: string[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(key, JSON.stringify(values.slice(0, 80)));
}

export function cachedTags(): string[] {
  return uniqueTags(readList(TAGS_KEY));
}

export function rememberTags(tags: Iterable<string>): string[] {
  const next = uniqueTags([...cachedTags(), ...tags]);
  writeList(TAGS_KEY, next);
  return next;
}

export function cachedVendors(): string[] {
  const remembered = readList(VENDORS_KEY);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const name of [...COMMON_VENDORS, ...remembered]) {
    const key = name.trim();
    if (!key || seen.has(key.toLowerCase())) continue;
    seen.add(key.toLowerCase());
    out.push(key);
  }
  return out;
}

export function rememberVendor(name: string | null | undefined): string[] {
  const clean = (name ?? '').trim();
  if (!clean) return cachedVendors();
  const next = [clean, ...readList(VENDORS_KEY).filter((item) => item.toLowerCase() !== clean.toLowerCase())];
  writeList(VENDORS_KEY, next);
  return cachedVendors();
}

export function useCachedTags(): string[] {
  const [tags, setTags] = useState<string[]>([]);
  useEffect(() => {
    setTags(cachedTags());
  }, []);
  return tags;
}

export function useCachedVendors(): string[] {
  const [vendors, setVendors] = useState<string[]>([]);
  useEffect(() => {
    setVendors(cachedVendors());
  }, []);
  return vendors;
}
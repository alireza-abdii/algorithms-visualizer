import { useEffect, useMemo, useState } from 'react';
import { createHighlighterCore, type HighlighterCore, type ThemedToken } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import langJavaScript from 'shiki/langs/javascript.mjs';
import langTypeScript from 'shiki/langs/typescript.mjs';
import themeGithubDark from 'shiki/themes/github-dark-default.mjs';
import themeGithubLight from 'shiki/themes/github-light-default.mjs';
import type { StudioTheme } from '@/providers/ThemeProvider';

export type CodeLanguage = 'javascript' | 'typescript';

export interface HighlightedToken {
  content: string;
  color?: string;
  fontStyle?: number;
}

export interface HighlightedLine {
  lineNumber: number;
  tokens: readonly HighlightedToken[];
}

const THEME_ID: Record<StudioTheme, string> = {
  dark: 'github-dark-default',
  light: 'github-light-default',
};

let highlighterPromise: Promise<HighlighterCore> | null = null;
const tokenCache = new Map<string, readonly HighlightedLine[]>();

function getHighlighter(): Promise<HighlighterCore> {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighterCore({
      themes: [themeGithubDark, themeGithubLight],
      langs: [langJavaScript, langTypeScript],
      engine: createJavaScriptRegexEngine(),
    });
  }
  return highlighterPromise;
}

function buildFallbackLines(code: string): readonly HighlightedLine[] {
  return code.split('\n').map((line, index) => ({
    lineNumber: index + 1,
    tokens: [{ content: line.length > 0 ? line : ' ' }],
  }));
}

function mapTokensToLines(
  tokensByLine: readonly (readonly ThemedToken[])[]
): readonly HighlightedLine[] {
  return tokensByLine.map((lineTokens, index) => ({
    lineNumber: index + 1,
    tokens:
      lineTokens.length > 0
        ? lineTokens.map((token) => ({
            content: token.content,
            color: token.color,
            fontStyle: token.fontStyle,
          }))
        : [{ content: ' ' }],
  }));
}

export function useHighlightedCode(
  code: string,
  theme: StudioTheme,
  lang: CodeLanguage = 'javascript'
): { lines: readonly HighlightedLine[]; isReady: boolean } {
  const cacheKey = `${theme}:${lang}:${code}`;
  const [highlighted, setHighlighted] = useState<readonly HighlightedLine[] | null>(
    () => tokenCache.get(cacheKey) ?? null
  );

  useEffect(() => {
    const cached = tokenCache.get(cacheKey);
    if (cached) {
      setHighlighted(cached);
      return;
    }

    let cancelled = false;
    void getHighlighter().then((highlighter) => {
      if (cancelled) {
        return;
      }
      const result = highlighter.codeToTokens(code, {
        lang,
        theme: THEME_ID[theme],
      });
      const mapped = mapTokensToLines(result.tokens);
      if (tokenCache.size > 200) {
        tokenCache.clear();
      }
      tokenCache.set(cacheKey, mapped);
      setHighlighted(mapped);
    });

    return () => {
      cancelled = true;
    };
  }, [cacheKey, code, lang, theme]);

  const fallbackLines = useMemo(() => buildFallbackLines(code), [code]);

  return {
    lines: highlighted ?? fallbackLines,
    isReady: highlighted !== null,
  };
}

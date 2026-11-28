import LZString from "lz-string";
import type { Composition } from "@atomcraft-studio/shared";

/** Longest encoded composition accepted in a link. Larger ones should be saved instead. */
export const MAX_SHARE_LENGTH = 12_000;

export const encodeComposition = (composition: Composition): string =>
  LZString.compressToEncodedURIComponent(JSON.stringify(composition));

/** Returns the parsed JSON, or undefined when the text is not a valid encoded composition. */
export function decodeComposition(encoded: string): unknown {
  if (!encoded || encoded.length > MAX_SHARE_LENGTH) return undefined;
  try {
    const json = LZString.decompressFromEncodedURIComponent(encoded);
    return json ? (JSON.parse(json) as unknown) : undefined;
  } catch {
    return undefined;
  }
}

export interface ShareLink {
  url: string;
  tooLong: boolean;
}

export function createShareLink(composition: Composition, origin: string): ShareLink {
  const encoded = encodeComposition(composition);
  return { url: `${origin}/studio?c=${encoded}`, tooLong: encoded.length > MAX_SHARE_LENGTH };
}

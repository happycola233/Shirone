export const BILIBILI_BVID_PATTERN: RegExp;

export type BilibiliEmbedData = {
	bvid: string;
	title: string;
	part: number;
	preload: "none" | "auto";
	/** happycola：封面地址，空字符串表示没有封面。 */
	poster: string;
};

export function getBilibiliEmbedData(
	attributes?: Record<string, unknown>,
): BilibiliEmbedData | null;

export function getBilibiliPlayerUrl(
	bvid: string,
	part: string | number,
	options?: { autoplay?: boolean },
): string | null;

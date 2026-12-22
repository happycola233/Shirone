import assert from "node:assert/strict";
import { test } from "node:test";

import { getBilibiliPlayerUrl } from "../../../../src/plugins/markdown/core/bilibili.mjs";
import { siteMarkdownProcessor } from "../../../../src/utils/markdown-processor.mjs";

const renderer = await siteMarkdownProcessor.createRenderer({});

async function render(markdown) {
	return renderer.render(markdown);
}

test("renders a Bilibili facade without a provider iframe", async () => {
	const result = await render(
		'::bilibili{bvid="BV1fK4y1s7Qf" title="Example video" p=2}',
	);

	assert.deepEqual(result.metadata.frontmatter.markdownSyntaxes, {
		schema: 1,
		syntaxes: ["bilibili"],
	});
	assert.match(result.code, /data-bilibili=""/);
	assert.match(result.code, /data-bilibili-bvid="BV1fK4y1s7Qf"/);
	assert.match(result.code, /data-bilibili-part="2"/);
	assert.match(result.code, /aria-label="Example video"/);
	assert.match(
		result.code,
		/href="https:\/\/www\.bilibili\.com\/video\/BV1fK4y1s7Qf\/\?p=2"/,
	);
	assert.match(result.code, /rel="noopener noreferrer"/);
	assert.doesNotMatch(result.code, /<iframe|player\.bilibili\.com|<script/);
});

test("rejects malformed Bilibili fields without producing a facade", async () => {
	for (const markdown of [
		'::bilibili{bvid="av170001" title="Legacy ID"}',
		'::bilibili{bvid="BV1fK4y1s7Qf" title=""}',
		'::bilibili{bvid="BV1fK4y1s7Qf" title="Invalid preload" preload="eager"}',
		'::bilibili{bvid="BV1fK4y1s7Qf" title="Bad part" p=0}',
	]) {
		const result = await render(markdown);
		assert.doesNotMatch(result.code, /data-bilibili/);
		assert.match(result.code, /::bilibili/);
		assert.deepEqual(result.metadata.frontmatter.markdownSyntaxes.syntaxes, []);
	}
});

// happycola：恢复了封面（poster），原来的「忽略 poster」测试改成下面三条。
test("renders an optional poster without a Referer", async () => {
	const result = await render(
		'::bilibili{bvid="BV1fK4y1s7Qf" title="Video" poster="https://i0.hdslb.com/bfs/archive/a.jpg"}',
	);
	assert.match(result.code, /data-bilibili/);
	assert.match(
		result.code,
		/<img class="m3-bilibili__poster" src="https:\/\/i0\.hdslb\.com\/bfs\/archive\/a\.jpg" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">/,
	);
	assert.doesNotMatch(result.code, /<iframe|player\.bilibili\.com/);

	const sitePath = await render(
		'::bilibili{bvid="BV1fK4y1s7Qf" title="Video" poster="/images/poster.webp"}',
	);
	assert.match(sitePath.code, /src="\/images\/poster\.webp"/);
});

test("omits the poster element when no poster is given", async () => {
	const result = await render('::bilibili{bvid="BV1fK4y1s7Qf" title="Video"}');
	assert.doesNotMatch(result.code, /m3-bilibili__poster/);
});

test("rejects unsafe poster URLs", async () => {
	for (const poster of [
		"http://i0.hdslb.com/a.jpg",
		"//i0.hdslb.com/a.jpg",
		"javascript:alert(1)",
	]) {
		const result = await render(
			`::bilibili{bvid="BV1fK4y1s7Qf" title="Video" poster="${poster}"}`,
		);
		assert.doesNotMatch(result.code, /data-bilibili/);
	}
});

test("adds autoplay to the player URL only when asked", async () => {
	const { getBilibiliPlayerUrl } = await import(
		"../../../../src/plugins/markdown/core/bilibili.mjs"
	);
	assert.equal(
		getBilibiliPlayerUrl("BV1fK4y1s7Qf", 1),
		"https://player.bilibili.com/player.html?bvid=BV1fK4y1s7Qf&p=1&high_quality=1&danmaku=0",
	);
	assert.equal(
		getBilibiliPlayerUrl("BV1fK4y1s7Qf", 1, { autoplay: true }),
		"https://player.bilibili.com/player.html?bvid=BV1fK4y1s7Qf&p=1&high_quality=1&danmaku=0&autoplay=1",
	);
});

test("accepts viewport-aware preloading", async () => {
	const result = await render(
		'::bilibili{bvid="BV1fK4y1s7Qf" title="Prepared video" preload="auto"}',
	);
	assert.match(result.code, /data-video-preload="auto"/);
});

test("autoplays only when the reader starts the player", () => {
	const base =
		"https://player.bilibili.com/player.html?bvid=BV1fK4y1s7Qf&p=1&high_quality=1&danmaku=0";
	assert.equal(getBilibiliPlayerUrl("BV1fK4y1s7Qf", 1), base);
	assert.equal(
		getBilibiliPlayerUrl("BV1fK4y1s7Qf", 1, { autoplay: false }),
		base,
	);
	assert.equal(
		getBilibiliPlayerUrl("BV1fK4y1s7Qf", 1, { autoplay: true }),
		`${base}&autoplay=1`,
	);
	assert.equal(getBilibiliPlayerUrl("av170001", 1, { autoplay: true }), null);
});

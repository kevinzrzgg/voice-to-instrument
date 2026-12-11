# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
_(none yet)_

## Open issues
- 2026-12-11 · Home first-screen render cannot run: the owner's Cloudflare browser is held (included hours used or cloud checks off) and the site runner cannot serve. — why: render_draft returned owner_browser_unavailable:cloud_browser_held twice this design run, so the home draft was aligned to the contract in source only. (from run_73311ebd-f04-design)
- 2026-12-10 · QA keeps finding: route-1:jtbd-e2e-failed:tool-spec:hum-to-instrument:sample:hum-to-piano:tool_input_missing:sensitivity — why: it blocked 4 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 4×] (from run_25b8f3de-0c7)
- 2026-12-10 · Hum-to-piano QA sample still fails: on QA's chords-under-melody fixture the tool reports Key F minor with 4 notes (expected C major). lib/pitch.ts is a monophonic YIN tracker; it needs a multi-pitch rewrite (key from all — why: A naive FFT-salience rewrite tried in this run gave C minor, so it was reverted; the next run needs the fixture's chroma in hand before changing the key scoring. (from run_11b6f917-786)

## Lessons
- 2026-12-11 · Download export events must POST name export with sid (evt_ + 16 hex) into shipsite_events; the kit click listener does not fire if no visit id exists yet. Preview D1 needs the sid column. — why: QA saw no export row after a real download because only page_view, task_start, task_complete and visit were stored. (from run_b25382ec-3aa)
- 2026-12-11 · Contact messages land only when the Worker inserts id (msg_ + 16 hex), path, payload JSON, and created_at into shipsite_contact_messages, and events only when /api/_site/events writes shipsite_events; preview D1 is voice — why: QA found no contact row and no visit/task/export events because the insert shape did not match the live table. (from run_ad151442-01a)
- 2026-12-10 · Hum-to-instrument QA samples: the tool root needs data-capability + data-operation="tool-spec" and QA's music fixture is chords under a melody (key from all partials, lead note by spectral scoring), the Convert button mu — why: three build checks failed on these one after another; a bare note-only format-0 file with few notes was under the sample floor. (from run_2be9abc1-8f0)
- 2026-12-10 · Voice to Instrument 首页：输入前结果区必须为空（只有一行落点说明），卷帘、数字和播放/下载按钮运行后才出现，且各占自己的行，不能用绝对定位压在卷帘上。 — why: 首页首屏渲染的三个时刻测到就绪态预摆了音符块、卷帘文字被盖住，重画机会已用完，只能由工程师按文档构建。 (from run_96d17460-827-design)

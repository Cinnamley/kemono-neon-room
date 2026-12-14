'use strict';
// Built-in track metadata & word-synced lyric YAML/LRC sources

  // =========================================================================
  // 4B. WORD-BY-WORD LYRIC ENGINE (ENHANCED LRC + LRCLIB.NET AUTO-SYNC)
  // =========================================================================
  const SAMPLE_GRRR_LRC = `[00:15.75] <00:15.75>Fuck <00:16.05>you <00:16.35>bastard,
[00:17.10] <00:17.10>What's <00:17.32>the <00:17.55>password?
[00:17.95] <00:17.95>Your <00:18.18>brain <00:18.42>will <00:18.62>get <00:18.85>plastered
[00:19.25] <00:19.25>On <00:19.48>the <00:19.70>wall!
[00:20.00] <00:20.00>I'm <00:20.25>your <00:20.52>master,
[00:21.00] <00:21.00>So <00:21.25>move <00:21.52>faster,
[00:21.95] <00:21.95>I <00:22.12>don't <00:22.32>wanna <00:22.58>hear <00:22.85>your <00:23.08>voice <00:23.38>at <00:23.62>all!
[00:23.95] <00:23.95>Spellcaster,
[00:24.95] <00:24.95>Necromancer,
[00:25.95] <00:25.95>How <00:26.15>you <00:26.32>gonna <00:26.60>fight <00:26.88>with <00:27.08>your <00:27.28>back <00:27.52>to <00:27.68>the <00:27.82>wall?
[00:28.00] <00:28.00>I <00:28.18>can <00:28.35>speak <00:28.62>to <00:28.78>the <00:28.92>dead,
[00:29.20] <00:29.20>Put <00:29.36>a <00:29.48>bullet <00:29.74>in <00:29.88>your <00:30.02>head,
[00:30.30] <00:30.30>Now <00:30.52>you <00:30.72>get <00:30.92>on <00:31.12>all <00:31.32>fours <00:31.58>and <00:31.78>crawl!
[00:32.00] <00:32.00>6 <00:32.50>6 <00:33.00>6,
[00:33.50] <00:33.50>Why <00:33.75>don't <00:34.00>you <00:34.25>suck <00:34.62>my <00:34.95>dick?
[00:35.50] <00:35.50>I've <00:35.75>got <00:35.98>a <00:36.15>million <00:36.58>better <00:36.92>things <00:37.25>to <00:37.45>do
[00:37.75] <00:37.75>Than <00:38.05>whatever <00:38.55>this <00:38.82>is!
[00:39.25] <00:39.25>Got <00:39.50>nowhere <00:39.88>to <00:40.08>run, <00:40.55>run, <00:41.02>run,
[00:41.55] <00:41.55>So <00:41.80>why <00:42.08>don't <00:42.32>you <00:42.60>come
[00:43.05] <00:43.05>And <00:43.28>have <00:43.55>some <00:43.88>fun, <00:44.45>fun, <00:45.05>fun!
[00:47.55] <00:47.55>You're <00:47.78>a <00:47.92>fluke, <00:48.25>took <00:48.48>a <00:48.62>dive,
[00:49.00] <00:49.00>Nobody <00:49.45>in <00:49.62>the <00:49.78>lab,
[00:50.05] <00:50.05>Why <00:50.25>the <00:50.42>fuck <00:50.68>do <00:50.85>you <00:51.05>think <00:51.35>you <00:51.55>matter?
[00:51.95] <00:51.95>Head <00:52.22>on <00:52.40>a <00:52.55>platter,
[00:53.00] <00:53.00>Invisible <00:53.52>attacker,
[00:54.00] <00:54.00>Ask <00:54.22>your <00:54.42>girl <00:54.68>about <00:55.02>how <00:55.28>I <00:55.48>crack <00:55.72>her!
[00:55.95] <00:55.95>Spineless, <00:56.60>toothless, <00:57.25>style-less,
[00:58.00] <00:58.00>I <00:58.20>am <00:58.40>nothing <00:58.78>if <00:58.98>not <00:59.22>your <00:59.48>Highness!
[01:00.00] <01:00.00>Do <01:00.28>I <01:00.55>come <01:00.92>divine?
[01:01.75] <01:01.75>Because <01:02.20>that <01:02.52>is <01:02.82>what <01:03.12>I <01:03.42>am!
[01:04.00] <01:04.00>6 <01:04.50>6 <01:05.00>6,
[01:05.50] <01:05.50>Why <01:05.75>don't <01:06.00>you <01:06.25>suck <01:06.62>my <01:06.95>dick?
[01:07.50] <01:07.50>I've <01:07.75>got <01:07.98>a <01:08.15>million <01:08.58>better <01:08.92>things <01:09.25>to <01:09.45>do
[01:09.75] <01:09.75>Than <01:10.05>whatever <01:10.55>this <01:10.82>is!
[01:11.25] <01:11.25>Got <01:11.50>nowhere <01:11.88>to <01:12.08>run, <01:12.55>run, <01:13.02>run,
[01:13.55] <01:13.55>So <01:13.80>why <01:14.08>don't <01:14.32>you, <01:14.60>why <01:14.88>don't <01:15.12>you,
[01:15.40] <01:15.40>Run, <01:16.00>run, <01:16.60>run!
[01:35.75] <01:35.75>Fuck <01:36.05>you <01:36.35>bastard,
[01:37.10] <01:37.10>What's <01:37.32>the <01:37.55>password?
[01:37.95] <01:37.95>Your <01:38.18>brain <01:38.42>will <01:38.62>get <01:38.85>plastered
[01:39.25] <01:39.25>On <01:39.48>the <01:39.70>wall!
[01:40.00] <01:40.00>I'm <01:40.25>your <01:40.52>master,
[01:41.00] <01:41.00>So <01:41.25>move <01:41.52>faster,
[01:41.95] <01:41.95>I <01:42.12>don't <01:42.32>wanna <01:42.58>hear <01:42.85>your <01:43.08>voice <01:43.38>at <01:43.62>all!
[01:43.95] <01:43.95>Spellcaster,
[01:44.95] <01:44.95>Necromancer,
[01:45.95] <01:45.95>How <01:46.15>you <01:46.32>gonna <01:46.60>fight <01:46.88>with <01:47.08>your <01:47.28>back <01:47.52>to <01:47.68>the <01:47.82>wall?
[01:48.00] <01:48.00>I <01:48.18>can <01:48.35>speak <01:48.62>to <01:48.78>the <01:48.92>dead,
[01:49.20] <01:49.20>Put <01:49.36>a <01:49.48>bullet <01:49.74>in <01:49.88>your <01:50.02>head,
[01:50.30] <01:50.30>Now <01:50.52>you <01:50.72>get <01:50.92>on <01:51.12>all <01:51.32>fours <01:51.58>and <01:51.78>crawl!
[01:52.00] <01:52.00>6 <01:52.50>6 <01:53.00>6,
[01:53.50] <01:53.50>Why <01:53.75>don't <01:54.00>you <01:54.25>suck <01:54.62>my <01:54.95>dick?
[01:55.50] <01:55.50>I've <01:55.75>got <01:55.98>a <01:56.15>million <01:56.58>better <01:56.92>things <01:57.25>to <01:57.45>do
[01:57.75] <01:57.75>Than <01:58.05>whatever <01:58.55>this <01:58.82>is!
[01:59.25] <01:59.25>Got <01:59.50>nowhere <01:59.88>to <02:00.08>run, <02:00.55>run, <02:01.02>run,
[02:01.55] <02:01.55>So <02:01.80>why <02:02.08>don't <02:02.32>you <02:02.60>come
[02:03.05] <02:03.05>And <02:03.28>have <02:03.55>some <02:03.88>fun, <02:04.45>fun, <02:05.05>fun!`;

  const SAMPLE_NAIVE_YAML = `version: '1.0'
metadata:
  title: NAIVE
  artist: fur:trash
  album: SCHOOLYARD UNDERDOG
  duration_ms: 181000
  instrumental: false
lines:
- text: <00:01.05>(don't <00:01.27>you <00:01.50>worry, <00:02.04>i'll <00:02.25>take <00:02.45>care <00:02.71>of <00:02.97>it!)
  start_ms: 1050
  end_ms: 3370
- text: <00:03.37>(we'll <00:03.56>be <00:03.74>happy, <00:04.23>forever <00:04.58>and <00:04.91>ever!)
  start_ms: 3370
  end_ms: 5610
- text: <00:05.61>(you <00:05.79>know <00:05.98>better <00:06.16>than <00:06.41>this, <00:06.66>don't <00:06.94>you?)
  start_ms: 5610
  end_ms: 7320
- text: <00:07.32>(you're <00:07.50>so <00:07.75>mature <00:08.24>for <00:08.55>your <00:08.75>age!)
  start_ms: 7320
  end_ms: 9140
- text: <00:09.14>(don't <00:09.41>you <00:09.63>worry, <00:10.00>i'll <00:10.30>take <00:10.57>care <00:10.82>of <00:11.01>it!)
  start_ms: 9140
  end_ms: 11380
- text: <00:11.38>(we'll <00:11.59>be <00:11.77>happy, <00:12.25>forever <00:12.55>and <00:12.82>e-)
  start_ms: 11380
  end_ms: 13730
- text: <00:13.73>I <00:14.05>don't <00:14.44>know <00:14.92>how <00:15.39>you <00:16.10>do <00:17.17>it <00:17.48>to <00:17.69>me
  start_ms: 13730
  end_ms: 19370
- text: <00:19.37>No <00:19.69>matter <00:20.25>what <00:20.78>i <00:21.07>say <00:21.67>i'm <00:22.46>wrong
  start_ms: 19370
  end_ms: 26570
- text: <00:26.57>And <00:26.83>i <00:27.23>believed <00:28.05>you <00:28.35>were <00:28.85>right
  start_ms: 26570
  end_ms: 30730
- text: <00:30.73>You <00:30.87>knew <00:31.33>the <00:31.53>best <00:31.83>for <00:32.24>me
  start_ms: 30730
  end_ms: 34360
- text: <00:34.36>And <00:34.53>i <00:34.68>let <00:34.92>you <00:35.46>lead
  start_ms: 34360
  end_ms: 39250
- text: <00:39.25>Oh <00:39.65>how <00:40.02>naive <00:41.02>of <00:41.71>me <00:42.79>to <00:43.15>believe
  start_ms: 39250
  end_ms: 44880
- text: <00:44.88>That <00:45.28>you <00:45.50>wanted <00:46.24>the <00:46.60>best <00:47.21>for <00:48.04>me
  start_ms: 44880
  end_ms: 52090
- text: <00:52.09>'cause <00:52.46>when <00:52.82>i <00:53.11>walked <00:53.67>into <00:54.20>your <00:54.60>arms
  start_ms: 52090
  end_ms: 56060
- text: <00:56.06>You <00:56.27>wouldn't <00:57.03>let <00:57.45>me <00:57.86>go
  start_ms: 56060
  end_ms: 59850
- text: <00:59.85>And <01:00.06>i <01:00.25>couldn't <01:00.60>say <01:01.03>no
  start_ms: 59850
  end_ms: 62930
- text: ''
  start_ms: 62930
  end_ms: 86730
- text: <01:26.73>(you're <01:27.23>so <01:27.60>mature <01:27.93>for <01:28.26>your <01:28.48>age!)
  start_ms: 86730
  end_ms: 90710
- text: <01:30.71>'cause <01:31.07>when <01:31.45>i <01:31.70>walked <01:32.32>into <01:32.82>your <01:33.23>arms
  start_ms: 90710
  end_ms: 94650
- text: <01:34.65>You <01:34.92>wouldn't <01:35.70>let <01:36.09>me <01:36.51>go
  start_ms: 94650
  end_ms: 98700
- text: <01:38.70>And <01:38.84>i <01:38.98>couldn't <01:39.34>say <01:39.75>no
  start_ms: 98700
  end_ms: 103560
- text: <01:43.56>'cause <01:43.89>when <01:44.26>i <01:44.48>took <01:44.92>off <01:45.31>all <01:45.73>my <01:46.14>clothes
  start_ms: 103560
  end_ms: 107480
- text: <01:47.48>You <01:47.73>wouldn't <01:48.48>let <01:48.79>me <01:49.25>go
  start_ms: 107480
  end_ms: 111540
- text: <01:51.54>And <01:51.68>i <01:51.81>couldn't <01:52.18>say <01:52.54>no
  start_ms: 111540
  end_ms: 116370
- text: <01:56.37>'cause <01:56.68>when <01:57.07>you <01:57.32>ruined <01:58.15>my <01:58.50>whole <01:58.93>life
  start_ms: 116370
  end_ms: 120070
- text: <02:00.07>And <02:00.37>convinced <02:00.90>me <02:01.34>this <02:01.73>was <02:02.12>love
  start_ms: 120070
  end_ms: 123310
- text: <02:03.31>I <02:03.65>couldn't <02:04.21>see <02:04.79>the <02:05.28>blood
  start_ms: 123310
  end_ms: 129120
- text: <02:09.12>'cause <02:09.46>when <02:09.71>i <02:10.09>had <02:10.59>just <02:10.90>turned <02:11.71>fifteen
  start_ms: 129120
  end_ms: 132900
- text: <02:12.90>Didn't <02:13.31>think <02:13.69>i <02:14.15>was <02:14.78>a <02:14.97>kid
  start_ms: 132900
  end_ms: 136090
- text: <02:16.09>Guess <02:16.31>i <02:16.52>was <02:16.88>still <02:17.31>too <02:18.12>naive
  start_ms: 136090
  end_ms: 140240
- text: ''
  start_ms: 140240
  end_ms: 143710
- text: <02:23.71>(don't <02:23.86>you <02:24.03>worry, <02:24.50>i'll <02:24.97>take <02:25.21>care <02:25.37>of <02:25.63>it!)
  start_ms: 143710
  end_ms: 145910
- text: <02:25.91>(we'll <02:26.08>be <02:26.30>happy, <02:26.78>forever <02:27.43>and <02:27.59>ever!)
  start_ms: 145910
  end_ms: 148240
- text: <02:28.24>(you <02:28.40>know <02:28.55>better <02:28.74>than <02:28.96>this, <02:29.28>don't <02:29.56>you?)
  start_ms: 148240
  end_ms: 149910
- text: <02:29.91>(you're <02:30.09>s- <02:30.28>so <02:30.50>mature-)
  start_ms: 149910
  end_ms: 150810
- text: <02:30.81>(don't <02:31.46>you <02:31.62>worry, <02:32.11>i'll <02:32.43>take <02:32.59>care <02:32.75>of <02:32.90>it!)
  start_ms: 150810
  end_ms: 153030
- text: <02:33.03>(we'll <02:33.28>be <02:33.84>happy, <02:34.43>fore- <02:34.72>n- <02:35.21>never)
  start_ms: 153030
  end_ms: 156380
- text: <02:36.38>'cause <02:36.74>when <02:37.15>i <02:37.43>walked <02:38.80>into <02:39.16>your <02:39.71>arms
  start_ms: 156380
  end_ms: 161780
- text: <02:41.78>You <02:42.18>wouldn't <02:42.91>let <02:43.30>me <02:44.00>go
  start_ms: 161780
  end_ms: 167750
- text: <02:47.75>And <02:47.96>i <02:48.09>couldn't <02:48.41>say <02:49.08>no
  start_ms: 167750
  end_ms: 171220
- text: <02:51.22>(forever <02:51.38>and <02:51.59>ever!)
  start_ms: 171220
  end_ms: 172300
- text: <02:52.30>(you <02:52.43>know <02:52.62>better <02:52.81>than <02:53.12>this, <02:53.38>don't <02:53.62>you?)
  start_ms: 172300
  end_ms: 173910
- text: <02:53.91>(you're <02:54.13>so <02:54.33>mature <02:54.69>for <02:54.91>your <02:55.46>age!)
  start_ms: 173910
  end_ms: 175830
- text: <02:55.83>(don't <02:56.00>you <02:56.25>worry, <02:56.68>i'll <02:56.96>take <02:57.25>care <02:57.50>of <02:57.75>it!)
  start_ms: 175830
  end_ms: 177930
- text: <02:57.93>(take <02:58.30>care-)
  start_ms: 177930`;

  const SAMPLE_PUPSTAR_YAML = `version: '1.0'
metadata:
  title: INTERNET PUPSTAR (feat. pawcord)
  artist: fur:trash, pawcord, Miko Kaila
  album: SCHOOLYARD UNDERDOG
  duration_ms: 216000
  instrumental: false
lines:
- text: <00:00.85>(Don't <00:01.08>you <00:01.28>worry)
  start_ms: 850
  end_ms: 2450
- text: ''
  start_ms: 2450
  end_ms: 8740
- text: <00:08.74>Am <00:08.99>I <00:09.13>your <00:09.42>favourite <00:09.97>artist?
  start_ms: 8740
  end_ms: 10620
- text: <00:10.62>(artist, <00:11.02>artist, <00:11.45>artist)
  start_ms: 10620
  end_ms: 12260
- text: <00:12.26>Am <00:12.43>I <00:12.63>on <00:12.85>all <00:13.15>your <00:13.39>playlists?
  start_ms: 12260
  end_ms: 14200
- text: <00:14.20>(playlists, <00:14.78>playlists)
  start_ms: 14200
  end_ms: 15650
- text: ''
  start_ms: 15650
  end_ms: 27320
- text: <00:27.32>(i-i-internet <00:28.36>pupstar)
  start_ms: 27320
  end_ms: 29320
- text: <00:29.32>Am <00:29.45>I <00:29.67>your <00:29.84>favourite <00:30.32>artist?
  start_ms: 29320
  end_ms: 31030
- text: <00:31.03>Am <00:31.18>I <00:31.38>just <00:31.70>what <00:31.93>you <00:32.13>want?
  start_ms: 31030
  end_ms: 32710
- text: <00:32.71>Am <00:32.89>I <00:33.09>on <00:33.25>all <00:33.53>your <00:33.74>playlists?
  start_ms: 32710
  end_ms: 34570
- text: <00:34.57>Or <00:34.73>am <00:34.93>I <00:35.14>not <00:35.34>your <00:35.56>style?
  start_ms: 34570
  end_ms: 36220
- text: <00:36.22>Make <00:36.44>it <00:36.64>just <00:36.84>how <00:37.07>I <00:37.17>like <00:37.50>it
  start_ms: 36220
  end_ms: 37830
- text: <00:37.83>Make <00:38.13>it <00:38.34>the <00:38.56>way <00:38.77>I <00:39.00>want
  start_ms: 37830
  end_ms: 39630
- text: <00:39.63>Love <00:39.86>it <00:40.05>or <00:40.15>hate <00:40.39>me <00:40.54>I <00:40.70>am
  start_ms: 39630
  end_ms: 41080
- text: <00:41.08>(your <00:41.34>internet <00:42.00>pupstar)
  start_ms: 41080
  end_ms: 43050
- text: '<00:43.05>Rate <00:43.28>it <00:43.49>on <00:43.70>"Rate <00:43.92>Your <00:44.14>Music"'
  start_ms: 43050
  end_ms: 44890
- text: '<00:44.89>On <00:45.08>"Album <00:45.52>of <00:45.70>the <00:45.91>Year"'
  start_ms: 44890
  end_ms: 46540
- text: <00:46.54>Attention <00:47.07>whore, <00:47.41>I <00:47.56>need <00:47.77>it
  start_ms: 46540
  end_ms: 48190
- text: <00:48.19>(whisper <00:48.63>it <00:48.84>in <00:49.06>my <00:49.28>ear)
  start_ms: 48190
  end_ms: 49870
- text: <00:49.87>Tell <00:50.14>me <00:50.33>you <00:50.57>hate <00:50.77>my <00:51.00>music
  start_ms: 49870
  end_ms: 51680
- text: <00:51.68>Put <00:51.90>me <00:52.07>down <00:52.39>like <00:52.64>a <00:52.80>dog
  start_ms: 51680
  end_ms: 53380
- text: <00:53.38>I'm <00:53.56>on <00:53.70>all <00:53.89>fours <00:54.12>for <00:54.27>you <00:54.43>and
  start_ms: 53380
  end_ms: 54800
- text: <00:54.80>(I-I-I'll <00:55.53>be <00:55.72>your <00:55.99>pupstar)
  start_ms: 54800
  end_ms: 57030
- text: <00:57.03>Tell <00:57.42>me <00:57.79>do <00:58.16>you <00:58.57>listen <00:59.22>to <00:59.57>me?
  start_ms: 57030
  end_ms: 60570
- text: <01:00.57>Tell <01:00.88>me <01:01.18>please, <01:01.75>this <01:02.06>is <01:02.35>what <01:02.63>I <01:02.89>need
  start_ms: 60570
  end_ms: 63860
- text: <01:03.86>Will <01:04.20>you <01:04.56>put <01:04.93>me <01:05.36>on <01:05.57>your <01:05.96>favourite <01:06.78>playlist?
  start_ms: 63860
  end_ms: 68270
- text: <01:08.27>Listen <01:08.99>to <01:09.31>me <01:09.71>again
  start_ms: 68270
  end_ms: 71110
- text: <01:11.11>Won't <01:11.79>be
  start_ms: 71110
  end_ms: 72640
- text: <01:12.64>An <01:12.91>underdog
  start_ms: 72640
  end_ms: 74420
- text: <01:14.42>When <01:15.01>I <01:15.43>am
  start_ms: 74420
  end_ms: 76270
- text: <01:16.27>At <01:16.66>the <01:17.02>top
  start_ms: 76270
  end_ms: 78010
- text: <01:18.01>I <01:18.31>don't <01:18.68>want
  start_ms: 78010
  end_ms: 79450
- text: <01:19.45>To <01:19.81>wake <01:20.36>up
  start_ms: 79450
  end_ms: 82280
- text: <01:22.28>(i-i-internet <01:23.25>pupstar)
  start_ms: 82280
  end_ms: 84130
- text: <01:24.13>Am <01:24.31>I <01:24.43>your <01:24.63>favourite <01:25.07>artist?
  start_ms: 84130
  end_ms: 85690
- text: <01:25.69>Am <01:25.84>I <01:26.03>doing <01:26.35>what <01:26.57>you <01:26.68>want?
  start_ms: 85690
  end_ms: 87150
- text: <01:27.15>Do <01:27.32>you <01:27.53>listen <01:27.92>to <01:28.06>my <01:28.27>music?
  start_ms: 87150
  end_ms: 88960
- text: <01:28.96>Or <01:29.13>am <01:29.29>I <01:29.46>just <01:29.67>not <01:29.91>your <01:30.11>style?
  start_ms: 88960
  end_ms: 90710
- text: <01:30.71>Make <01:30.95>it <01:31.13>just <01:31.31>how <01:31.50>I <01:31.71>like <01:31.96>it
  start_ms: 90710
  end_ms: 92380
- text: <01:32.38>Make <01:32.65>it <01:32.88>the <01:32.99>way <01:33.29>I <01:33.42>want
  start_ms: 92380
  end_ms: 94070
- text: <01:34.07>Love <01:34.35>it <01:34.59>or <01:34.76>hate <01:35.13>me <01:35.34>I <01:35.51>am
  start_ms: 94070
  end_ms: 95990
- text: <01:35.99>(your <01:36.20>internet <01:36.77>pupstar)
  start_ms: 95990
  end_ms: 97510
- text: '<01:37.51>Rate <01:37.78>it <01:38.02>on <01:38.24>"Rate <01:38.56>Your <01:38.77>Music"'
  start_ms: 97510
  end_ms: 99600
- text: '<01:39.60>On <01:39.75>"Album <01:40.27>of <01:40.50>the <01:40.70>Year"'
  start_ms: 99600
  end_ms: 101320
- text: <01:41.32>Attention <01:41.87>whore, <01:42.21>I <01:42.42>need <01:42.63>it
  start_ms: 101320
  end_ms: 103090
- text: <01:43.09>(whisper <01:43.44>it <01:43.58>in <01:43.71>my <01:43.93>ear)
  start_ms: 103090
  end_ms: 104360
- text: <01:44.36>Tell <01:44.56>me <01:44.71>that <01:44.89>you <01:45.09>hate <01:45.32>my <01:45.42>music
  start_ms: 104360
  end_ms: 106120
- text: <01:46.12>Put <01:46.27>me <01:46.47>down <01:46.66>like <01:46.87>a <01:46.97>dog
  start_ms: 106120
  end_ms: 107430
- text: <01:47.43>I'm <01:47.68>on <01:47.90>all <01:48.24>fours <01:48.58>for <01:48.84>you <01:49.08>and
  start_ms: 107430
  end_ms: 109650
- text: <01:49.65>(I-I-I'll <01:50.24>be <01:50.46>your <01:50.72>pup-)
  start_ms: 109650
  end_ms: 111200
- text: <01:51.20>(schoolyard <01:51.90>underdog)
  start_ms: 111200
  end_ms: 113310
- text: <01:53.31>Is <01:53.51>it <01:53.69>imposter <01:54.33>syndrome
  start_ms: 113310
  end_ms: 115140
- text: <01:55.14>Or <01:55.33>am <01:55.48>I <01:55.71>just <01:55.94>a <01:56.07>fraud
  start_ms: 115140
  end_ms: 116700
- text: <01:56.70>An <01:56.92>egomaniac <01:58.01>but
  start_ms: 116700
  end_ms: 118540
- text: <01:58.54>I <01:58.77>hate <01:59.16>my <01:59.39>songs
  start_ms: 118540
  end_ms: 120220
- text: <02:00.22>I <02:00.38>always <02:00.76>think <02:00.90>in <02:01.10>past <02:01.29>tense
  start_ms: 120220
  end_ms: 121870
- text: <02:01.87>Can't <02:02.16>get <02:02.38>ahead <02:02.83>at <02:03.01>all
  start_ms: 121870
  end_ms: 123610
- text: <02:03.61>I've <02:03.86>got <02:04.02>to <02:04.13>make <02:04.40>a <02:04.50>better <02:04.86>album
  start_ms: 123610
  end_ms: 125530
- text: <02:05.53>To <02:05.70>drown <02:06.01>out <02:06.20>the <02:06.34>thoughts
  start_ms: 125530
  end_ms: 126920
- text: <02:06.92>Think <02:07.16>I'm <02:07.34>the <02:07.57>shit <02:07.81>on <02:07.99>friday
  start_ms: 126920
  end_ms: 128730
- text: <02:08.73>By <02:08.95>monday <02:09.42>a <02:09.56>rip-off
  start_ms: 128730
  end_ms: 130410
- text: <02:10.41>Pills <02:10.75>on <02:10.85>my <02:11.00>tongue <02:11.31>to <02:11.47>fix <02:11.71>it
  start_ms: 130410
  end_ms: 132140
- text: <02:12.14>Washed <02:12.42>down <02:12.66>with <02:12.84>alcohol
  start_ms: 132140
  end_ms: 133780
- text: <02:13.78>Scroll <02:14.01>through <02:14.24>the <02:14.39>comments <02:14.80>that <02:15.00>say
  start_ms: 133780
  end_ms: 135500
- text: '<02:15.50>"You''re <02:15.75>better <02:16.29>than <02:16.53>them <02:16.75>all!"'
  start_ms: 135500
  end_ms: 137380
- text: <02:17.38>I've <02:17.57>got <02:17.80>a <02:17.95>question <02:18.35>for <02:18.51>you
  start_ms: 137380
  end_ms: 138980
- text: <02:18.98>And <02:19.16>I <02:19.32>need <02:19.54>to <02:19.75>hear <02:19.96>your <02:20.14>thoughts
  start_ms: 138980
  end_ms: 140750
- text: <02:20.75>Am <02:20.89>I <02:21.05>your <02:21.21>favourite <02:21.75>artist?
  start_ms: 140750
  end_ms: 142340
- text: <02:22.34>Artist, <02:22.73>artist, <02:23.16>a-a-a-a-artist
  start_ms: 142340
  end_ms: 144190
- text: <02:24.19>Am <02:24.31>I <02:24.50>on <02:24.63>all <02:24.87>your <02:25.07>playlists?
  start_ms: 144190
  end_ms: 145740
- text: <02:25.74>Playlists, <02:26.14>playlists, <02:26.59>p-p-p-playlists
  start_ms: 145740
  end_ms: 147610
- text: <02:27.61>Am <02:27.75>I <02:27.90>your <02:28.07>favourite <02:28.49>artist?
  start_ms: 147610
  end_ms: 149190
- text: <02:29.19>Artist, <02:29.60>artist, <02:29.95>a-a-a-a-artist
  start_ms: 149190
  end_ms: 151050
- text: <02:31.05>Am <02:31.18>I <02:31.34>your <02:31.49>f-f-f-favourite
  start_ms: 151050
  end_ms: 152520
- text: <02:32.52>(pupstar)
  start_ms: 152520
  end_ms: 154520
- text: <02:34.52>Am <02:34.71>I <02:34.86>your <02:35.05>favourite <02:35.56>artist?
  start_ms: 154520
  end_ms: 156240
- text: <02:36.24>Am <02:36.43>I <02:36.64>just <02:36.85>what <02:37.14>you <02:37.35>want?
  start_ms: 156240
  end_ms: 157980
- text: <02:37.98>Am <02:38.13>I <02:38.36>on <02:38.48>all <02:38.77>your <02:38.92>playlists?
  start_ms: 157980
  end_ms: 159640
- text: <02:39.64>Or <02:39.85>am <02:40.06>I <02:40.28>not <02:40.49>your <02:40.71>style?
  start_ms: 159640
  end_ms: 161380
- text: <02:41.38>Make <02:41.57>it <02:41.78>just <02:41.99>how <02:42.20>I <02:42.37>like <02:42.63>it
  start_ms: 161380
  end_ms: 163040
- text: <02:43.04>Make <02:43.29>it <02:43.49>the <02:43.71>way <02:43.93>I <02:44.13>want
  start_ms: 163040
  end_ms: 164740
- text: <02:44.74>Love <02:44.99>it <02:45.19>or <02:45.32>hate <02:45.52>me <02:45.73>I <02:45.92>am
  start_ms: 164740
  end_ms: 166290
- text: <02:46.29>(your <02:46.60>internet <02:47.24>pupstar)
  start_ms: 166290
  end_ms: 168190
- text: '<02:48.19>Rate <02:48.43>it <02:48.64>on <02:48.76>"Rate <02:49.03>Your <02:49.20>Music"'
  start_ms: 168190
  end_ms: 169850
- text: '<02:49.85>On <02:50.03>"Album <02:50.57>of <02:50.78>the <02:50.95>Year"'
  start_ms: 169850
  end_ms: 171640
- text: <02:51.64>Attention <02:52.14>whore, <02:52.49>I <02:52.60>need <02:52.83>it
  start_ms: 171640
  end_ms: 173210
- text: <02:53.21>(whisper <02:53.68>it <02:53.99>in <02:54.20>my <02:54.42>ear)
  start_ms: 173210
  end_ms: 175130
- text: <02:55.13>Tell <02:55.36>me <02:55.49>you <02:55.70>hate <02:55.93>my <02:56.14>music
  start_ms: 175130
  end_ms: 176760
- text: <02:56.76>Put <02:57.04>me <02:57.21>down <02:57.43>like <02:57.78>a <02:57.95>dog
  start_ms: 176760
  end_ms: 178550
- text: <02:58.55>I'm <02:58.70>on <02:58.86>all <02:59.06>fours <02:59.29>for <02:59.41>you <02:59.56>and
  start_ms: 178550
  end_ms: 179950
- text: <02:59.95>(I-I-I'll <03:00.53>be <03:00.73>your <03:00.96>pupstar)
  start_ms: 179950
  end_ms: 181800
- text: <03:01.80>Am <03:01.97>I <03:02.14>your <03:02.35>favourite <03:02.85>artist?
  start_ms: 181800
  end_ms: 183560
- text: <03:03.56>Am <03:03.75>I <03:03.96>just <03:04.14>what <03:04.38>you <03:04.64>want?
  start_ms: 183560
  end_ms: 185200
- text: <03:05.20>Am <03:05.38>I <03:05.57>on <03:05.78>all <03:06.08>your <03:06.30>playlists?
  start_ms: 185200
  end_ms: 187190
- text: <03:07.19>Or <03:07.37>am <03:07.54>I <03:07.70>not <03:07.93>your <03:08.13>style?
  start_ms: 187190
  end_ms: 188760
- text: <03:08.76>Make <03:08.99>it <03:09.20>just <03:09.42>how <03:09.63>I <03:09.84>like <03:10.06>it
  start_ms: 188760
  end_ms: 190480
- text: <03:10.48>Make <03:10.70>it <03:10.93>the <03:11.13>way <03:11.44>I <03:11.66>want
  start_ms: 190480
  end_ms: 192270
- text: <03:12.27>Love <03:12.42>it <03:12.64>or <03:12.76>hate <03:12.98>me <03:13.07>I <03:13.28>am
  start_ms: 192270
  end_ms: 193620
- text: <03:13.62>(your <03:13.92>internet <03:14.56>pupstar)
  start_ms: 193620
  end_ms: 195620
- text: <03:15.62>Am <03:15.74>I <03:15.93>your <03:16.07>favourite <03:16.49>artist?
  start_ms: 195620
  end_ms: 197170
- text: <03:17.17>Artist, <03:17.56>artist, <03:17.99>a-a-a-a-artist
  start_ms: 197170
  end_ms: 199060
- text: <03:19.06>Am <03:19.17>I <03:19.35>on <03:19.49>all <03:19.70>your <03:19.93>playlists?
  start_ms: 199060
  end_ms: 200540
- text: <03:20.54>Playlists, <03:20.99>playlists, <03:21.42>p-p-p-playlists
  start_ms: 200540
  end_ms: 202460
- text: <03:22.46>Am <03:22.60>I <03:22.70>your <03:22.93>favourite <03:23.35>artist?
  start_ms: 202460
  end_ms: 203910
- text: <03:23.91>Artist, <03:24.32>artist, <03:24.75>a-a-a-a-artist
  start_ms: 203910
  end_ms: 205960
- text: <03:25.96>Am <03:26.14>I <03:26.28>your <03:26.43>f-f-f-favourite
  start_ms: 205960
  end_ms: 207480
- text: <03:27.48>(I-I-I'll <03:28.28>be <03:28.50>your <03:28.75>pupstar)
  start_ms: 207480
  end_ms: 209860
- text: ''
  start_ms: 209860`;

  const SAMPLE_LIVELEARN_YAML = `version: '1.0'
metadata:
  title: LIVE & LEARN (Interlude)
  artist: fur:trash, Miko Kailaste
  album: SCHOOLYARD UNDERDOG
  duration_ms: 189440
  instrumental: false
lines:
- text: <00:18.23>I <00:18.65>was <00:19.06>too <00:20.92>naive
  start_ms: 18230
  end_ms: 22370
- text: <00:22.37>Didn't <00:22.79>see <00:22.99>the <00:23.20>warning <00:23.92>signs
  start_ms: 22370
  end_ms: 25680
- text: <00:25.68>No <00:25.89>I <00:26.10>can't <00:26.51>trust <00:26.92>my <00:27.34>gut
  start_ms: 25680
  end_ms: 29410
- text: <00:29.41>At <00:29.82>all
  start_ms: 29410
  end_ms: 31480
- text: <00:31.48>And <00:31.89>I'm <00:32.30>too <00:34.17>afraid
  start_ms: 31480
  end_ms: 35410
- text: <00:35.41>That <00:35.61>I'll <00:35.92>make <00:36.23>the <00:36.44>same <00:37.06>mistakes
  start_ms: 35410
  end_ms: 38720
- text: <00:38.72>So <00:38.92>I <00:39.13>can't <00:39.54>get <00:39.75>out <00:40.17>of <00:40.58>bed
  start_ms: 38720
  end_ms: 42650
- text: <00:42.65>At <00:43.06>all
  start_ms: 42650
  end_ms: 44720
- text: <00:44.72>Oh <00:45.13>I'm <00:45.54>still <00:47.41>alive
  start_ms: 44720
  end_ms: 48860
- text: <00:48.86>Gotta <00:49.27>show <00:49.48>them <00:49.68>I <00:50.30>survived
  start_ms: 48860
  end_ms: 52170
- text: <00:52.17>And <00:52.37>prove <00:52.79>that <00:52.99>they <00:53.41>were <00:53.82>wrong
  start_ms: 52170
  end_ms: 55890
- text: <00:55.89>After <00:56.30>all
  start_ms: 55890
  end_ms: 57960
- text: <00:57.96>Yeah <00:58.37>I'm <00:58.79>still <01:00.65>alive
  start_ms: 57960
  end_ms: 61890
- text: <01:01.89>And <01:02.10>I'm <01:02.30>better <01:02.72>than <01:02.92>you <01:03.54>thought
  start_ms: 61890
  end_ms: 65410
- text: <01:05.41>Maybe <01:05.82>I'm <01:06.23>not <01:06.65>so <01:07.06>bad
  start_ms: 65410
  end_ms: 69130
- text: <01:09.13>After <01:09.54>all
  start_ms: 69130
  end_ms: 70460
- text: ''
  start_ms: 70460
  end_ms: 124170
- text: <02:04.17>I <02:04.58>was <02:04.99>too <02:06.86>naive
  start_ms: 124170
  end_ms: 128300
- text: <02:08.30>Didn't <02:08.72>see <02:08.92>the <02:09.13>warning <02:09.86>signs
  start_ms: 128300
  end_ms: 131610
- text: <02:11.61>No <02:11.82>I <02:12.03>can't <02:12.44>trust <02:12.86>my <02:13.27>gut
  start_ms: 131610
  end_ms: 135340
- text: <02:15.34>At <02:15.75>all
  start_ms: 135340
  end_ms: 137410
- text: <02:17.41>And <02:17.82>I'm <02:18.23>too <02:20.10>afraid
  start_ms: 137410
  end_ms: 141340
- text: <02:21.34>That <02:21.54>I'll <02:21.86>make <02:22.17>the <02:22.37>same <02:22.99>mistakes
  start_ms: 141340
  end_ms: 144650
- text: <02:24.65>So <02:24.86>I <02:25.06>can't <02:25.48>get <02:25.68>out <02:26.10>of <02:26.51>bed
  start_ms: 144650
  end_ms: 148580
- text: <02:28.58>At <02:28.99>all
  start_ms: 148580
  end_ms: 150650
- text: <02:30.65>Oh <02:31.06>I'm <02:31.48>still <02:33.34>alive
  start_ms: 150650
  end_ms: 154790
- text: <02:34.79>Gotta <02:35.20>show <02:35.41>them <02:35.61>I <02:36.23>survived
  start_ms: 154790
  end_ms: 158100
- text: <02:38.10>And <02:38.30>prove <02:38.72>that <02:38.92>they <02:39.34>were <02:39.75>wrong
  start_ms: 158100
  end_ms: 161820
- text: <02:41.82>After <02:42.23>all
  start_ms: 161820
  end_ms: 163890
- text: <02:43.89>Yeah <02:44.30>I'm <02:44.72>still <02:46.58>alive
  start_ms: 163890
  end_ms: 167820
- text: <02:47.82>And <02:48.03>I'm <02:48.23>better <02:48.65>than <02:48.86>you <02:49.48>thought
  start_ms: 167820
  end_ms: 171340
- text: <02:51.34>Maybe <02:51.75>I'm <02:52.17>not <02:52.58>so <02:52.99>bad
  start_ms: 171340
  end_ms: 175060
- text: <02:55.06>After <02:55.48>all
  start_ms: 175060
  end_ms: 176390
- text: ''
  start_ms: 176390`;

  const BUILTIN_TRACKS = [
    {
      id: 'spellcaster',
      index: 1,
      title: 'Spellcaster!',
      artist: 'SPARKLEWOLF RADIO',
      fullTitle: 'SPARKLEWOLF RADIO - Spellcaster!',
      src: 'assets/SPARKLEWOLF RADIO - Spellcaster!.mp3',
      durationSec: 153,
      lyrics: SAMPLE_GRRR_LRC,
      statusMsg: 'Đã đồng bộ từng từ · Spellcaster!'
    },
    {
      id: 'naive',
      index: 2,
      title: 'NAIVE',
      artist: 'fur:trash',
      album: 'SCHOOLYARD UNDERDOG',
      fullTitle: 'fur:trash - NAIVE',
      src: 'assets/music/naive.mp3',
      durationSec: 181,
      lyrics: SAMPLE_NAIVE_YAML,
      statusMsg: 'Đã đồng bộ từng từ · NAIVE (fur:trash)'
    },
    {
      id: 'pupstar',
      index: 3,
      title: 'INTERNET PUPSTAR (feat. pawcord)',
      artist: 'fur:trash, pawcord, Miko Kaila',
      album: 'SCHOOLYARD UNDERDOG',
      fullTitle: 'fur:trash - INTERNET PUPSTAR (feat. pawcord)',
      src: 'assets/music/internet-pupstar.mp3',
      durationSec: 216,
      lyrics: SAMPLE_PUPSTAR_YAML,
      statusMsg: 'Đã đồng bộ từng từ · INTERNET PUPSTAR (fur:trash, pawcord, Miko Kaila)'
    },
    {
      id: 'livelearn',
      index: 4,
      title: 'LIVE & LEARN (Interlude)',
      artist: 'fur:trash, Miko Kailaste',
      album: 'SCHOOLYARD UNDERDOG',
      fullTitle: 'fur:trash, Miko Kailaste - LIVE & LEARN (Interlude)',
      src: 'assets/music/live-and-learn.mp3',
      durationSec: 189,
      lyrics: SAMPLE_LIVELEARN_YAML,
      statusMsg: 'Đã đồng bộ từng từ · LIVE & LEARN (Interlude)'
    },
    {
      id:'riddance', index:5, title:'GOOD RIDDANCE', artist:'fur:trash, Miko Kailaste',
      fullTitle:'fur:trash, Miko Kailaste - GOOD RIDDANCE',album:'SCHOOLYARD UNDERDOG',
      src:'assets/cin/good-riddance.mp3',durationSec:230.249,
      lyrics:`[ti:GOOD RIDDANCE]
[ar:fur:trash, Miko Kailaste]
[length:03:50]
[00:00.80]<00:00.80>Underdog
[00:01.65]
[00:02.66]<00:02.66>na <00:03.06>na <00:03.56>na
[00:04.35]
[00:05.52]<00:05.52>na <00:05.92>na <00:06.36>na <00:06.80>na
[00:07.45]
[00:08.52]<00:08.52>na <00:08.94>na <00:09.44>na
[00:10.35]
[00:12.62]<00:12.62>I <00:13.38>feel <00:13.94>your <00:14.50>hands <00:15.64>on <00:16.10>mine
[00:17.60]
[00:18.62]<00:18.62>Were <00:19.16>they <00:19.72>always <00:21.38>this <00:21.96>cold?
[00:23.50]
[00:24.62]<00:24.62>Or <00:25.24>have <00:25.80>I <00:26.42>made <00:27.42>up <00:27.88>my <00:28.38>mind?
[00:29.70]
[00:30.62]<00:30.62>Is <00:30.98>it <00:31.36>time <00:32.48>to <00:32.86>let <00:33.34>it <00:33.72>go?
[00:35.10]
[00:36.36]<00:36.36>Good <00:37.16>riddance <00:38.86>to <00:39.36>old <00:40.26>me
[00:41.90]
[00:42.36]<00:42.36>You <00:43.06>uncovered <00:44.96>everything
[00:47.90]
[00:48.40]<00:48.40>Bone <00:49.30>by <00:49.76>bone
[00:50.90]
[00:51.26]<00:51.26>Revealed <00:52.46>my <00:52.92>soul
[00:54.00]
[00:54.30]<00:54.30>And <00:54.76>now <00:55.26>I <00:55.66>know
[00:57.10]
[00:57.68]<00:57.68>It's <00:58.04>time <00:58.42>to <00:58.72>let <00:59.06>go
[00:59.95]
[01:24.60]<01:24.60>I <01:25.16>can <01:25.56>see <01:26.38>without <01:27.60>opening <01:28.74>my <01:29.24>eyes
[01:30.35]
[01:30.62]<01:30.62>Vivid <01:31.72>colors <01:32.84>fill <01:33.60>my <01:34.14>mind
[01:35.60]
[01:36.60]<01:36.60>It <01:37.16>wasn't <01:37.74>my <01:38.26>fault <01:39.00>though <01:39.38>it <01:39.72>hurts <01:40.44>like <01:40.90>so
[01:42.00]
[01:42.30]<01:42.30>The <01:42.62>growing <01:43.50>pains <01:44.26>are <01:44.70>getting <01:46.00>old
[01:47.60]
[01:48.62]<01:48.62>I <01:49.36>feel <01:49.88>your <01:50.46>bruises <01:51.74>on <01:52.26>me
[01:53.70]
[01:54.62]<01:54.62>They <01:55.36>cover <01:56.70>every <01:57.96>part
[01:59.60]
[02:00.62]<02:00.62>They <02:01.36>haven't <02:02.48>healed <02:03.60>but <02:04.10>I'm <02:04.64>still
[02:05.90]
[02:06.62]<02:06.62>Ripping <02:07.80>up <02:08.60>every <02:09.90>scar
[02:11.70]
[02:12.36]<02:12.36>Good <02:13.16>riddance <02:14.86>to <02:15.36>old <02:16.26>me
[02:17.90]
[02:18.36]<02:18.36>You <02:19.06>uncovered <02:20.96>everything
[02:23.90]
[02:24.40]<02:24.40>Bone <02:25.30>by <02:25.76>bone
[02:26.90]
[02:27.26]<02:27.26>Revealed <02:28.46>my <02:28.92>soul
[02:30.00]
[02:30.30]<02:30.30>And <02:30.76>now <02:31.26>I <02:31.66>know
[02:33.10]
[02:33.68]<02:33.68>It's <02:34.04>time <02:34.42>to <02:34.72>let <02:35.06>go
[02:35.95]
[03:00.60]<03:00.60>I <03:01.16>can <03:01.56>see <03:02.38>without <03:03.60>opening <03:04.74>my <03:05.24>eyes
[03:06.35]
[03:06.62]<03:06.62>Vivid <03:07.72>colors <03:08.84>fill <03:09.60>my <03:10.14>mind
[03:11.60]
[03:12.60]<03:12.60>It <03:13.16>wasn't <03:13.74>my <03:14.26>fault <03:15.00>though <03:15.38>it <03:15.72>hurts <03:16.44>like <03:16.90>so
[03:18.00]
[03:18.30]<03:18.30>The <03:18.62>growing <03:19.50>pains <03:20.26>are <03:20.70>getting <03:22.00>old
[03:23.60]
[03:26.66]<03:26.66>na <03:27.06>na <03:27.56>na
[03:28.35]
[03:29.52]<03:29.52>na <03:29.92>na <03:30.36>na <03:30.80>na
[03:31.45]
[03:32.52]<03:32.52>na <03:32.94>na <03:33.44>na
[03:34.35]
[03:35.52]<03:35.52>na <03:35.92>na <03:36.36>na <03:36.80>na
[03:37.45]
[03:38.52]<03:38.52>na <03:38.94>na <03:39.44>na
[03:40.45]
`, statusMsg:'GOOD RIDDANCE · Đồng bộ từng từ'
    },
    {
      id: 'heavensays',
      index: 6,
      title: 'HEAVEN SAYS (MANDELA MIX)',
      artist: 'Z Sharp Studios',
      album: 'HEAVEN SAYS (MANDELA MIX)',
      fullTitle: 'Z Sharp Studios - HEAVEN SAYS (MANDELA MIX)',
      src: 'assets/music/heaven-says.mp3',
      durationSec: 257.045,
      lyrics: `[ti:HEAVEN SAYS (MANDELA MIX)]
[ar:Z Sharp Studios]
[al:HEAVEN SAYS (MANDELA MIX)]
[length:04:17]
[00:11.48]Angel
[00:14.44]Priests
[00:17.44]Mirror
[00:20.44]Thieves
[00:23.44]Bullet
[00:24.96](Bullet)
[00:26.48]Counties
[00:28.00](Counties)
[00:29.48]Heaven says
[00:30.96]Heaven says
[00:32.44]Turn on the TV!
[00:34.65]
[00:47.52]Dark days emerge
[00:50.56]You will be purged
[00:53.56]Do not have fear
[00:56.44]The end is near
[00:59.44]Now spell: ANSWER
[01:01.20]F R E E D O M
[01:04.04]Wrong!
[01:04.52]Try again
[01:05.48]Now spell: ANGEL
[01:07.28]G A B R I E L
[01:10.05]
[01:10.72]Correct!
[01:11.40]Now spell: MERCY
[01:13.20]M A N D E L A
[01:16.04]Wrong!
[01:16.52]Try again
[01:17.40]Now spell: SINNER
[01:19.32]M A N K I N D
[01:21.16]Wrong!
[01:21.60]The correct spelling is: Y O U
[01:24.60]You cannot run
[01:27.56]You cannot hide
[01:30.56]Let me in, Mark
[01:33.56]I have a surprise
[01:35.48]Heaven is dead
[01:38.52]Heaven is a lie
[01:41.44]You cannot stay here
[01:43.72]There is not enough room for the two of us
[01:47.50]
[01:48.96]Heaven says
[01:50.12]Original sin
[01:52.00]
[01:54.04]Heaven
[01:54.96]Heaven says
[01:56.48]Apple in the garden
[01:59.44]In the beginning, you couldn't see
[02:02.00]until I had an epiphany
[02:05.44]Man was a gift, born unfree
[02:08.04]So I lured them to the apple tree
[02:11.36]2 corinthians 11:14
[02:14.08]I fooled the shepherd
[02:15.48]Oh, how could it be?
[02:17.40]Noah had faith, yet didn't stop me
[02:20.36]Open your eyes and let me hear you plea
[02:23.44]Greater than life
[02:26.40]Laughter from pain
[02:29.40]Plunge us into terror
[02:30.88](Terror, terror, terror)
[02:32.40]On the wrong spectrum (spectrum)
[02:35.44]Language is a veil
[02:38.44]"You left me behind"
[02:41.44]Nothing is worth the risk
[02:42.92]Nothing is worth the risk
[02:44.44]Nothing is, nothing is, nothing (nothing)
[02:47.48]Dark days emerge
[02:50.40]You will be purged
[02:53.44]Do not have fear
[02:56.44]I am right here
[02:59.44]Heaven is dead
[03:00.88](Everyone else go away)
[03:02.36]Heaven is a lie
[03:04.28](You are an intruder)
[03:05.40]You cannot stay here
[03:07.52]There is not enough room for the two of us
[03:11.36]Now spell: ANSWER
[03:13.12]F R E E D O M
[03:15.96]Wrong!
[03:16.44]Try again
[03:17.32]Now spell: CESAR
[03:19.28]B A S T A R D
[03:21.88]Wrong! Wrong! Wrong!
[03:23.44]Now spell: DANGER
[03:25.32]A L T E R N A T E
[03:28.04]Wrong!
[03:28.52]Try again
[03:29.40]Now spell: VICTIM
[03:31.24]H E A T H C L I F F
[03:33.16]Wrong!
[03:33.64]The correct spelling is: Y O U
[03:35.44]This is goodbye
[03:38.44]Please do not cry
[03:41.48]Look to the sky
[03:44.44]You will soon fly
[03:47.40]Nothing is worth
[03:50.60]risks on this earth
[03:54.16]Do not make me
[03:57.96]wake the others
[04:01.30]
`,
      statusMsg: 'HEAVEN SAYS (MANDELA MIX) · LRCLIB #33783160 (đã chuẩn hóa nhịp & ngắt nhạc)'
    },
    {
      id: 'magicaldoctor',
      index: 7,
      title: 'マジカルドクター',
      aliases: ['Magical Doctor', 'マジカルドクター'],
      artist: 'MARETU',
      album: 'しう',
      fullTitle: 'MARETU - マジカルドクター',
      src: 'assets/music/magical-doctor.mp3',
      durationSec: 220.238,
      lyrics: `[ti:マジカルドクター]
[ar:MARETU]
[al:しう]
[length:03:40]
[00:01.52]NA MIDA
[00:03.32]NA MIDA
[00:05.88]NA MIDA
[00:08.19]NAMID
[00:09.30]イラッシャイマセ セセセ セ
[00:10.60]NA MIDA（セセ）
[00:12.66]NA MIDA（セセ）
[00:15.13]NA MIDA（セセ）
[00:17.56]NAMID
[00:19.92]ギャアアアアア
[00:23.50]
[00:57.95]こーら、保健室はサボるためにあるんじゃ無無無無無無無
[01:02.05]GO!
[01:02.78]先生私の病気は治るんですか？
[01:06.87]セセセ セセ先生私の病気は治るんですか？
[01:11.87]セセ セセセ先生私の病気は治るんですか？
[01:16.27]セセセ セセ先生私の病気は
[01:20.76]NA MIDA
[01:23.22]NA MIDA
[01:25.42]NA MIDA
[01:28.05]NAMID
[01:29.35]デ ィーデ ィーデ ィーデ ィデ ィデ ィーデ ィー
[01:30.28]NA MIDA（デ ィデ ィ）
[01:32.45]NA MIDA（デ ィデ ィ）
[01:34.89]NA MIDA（デ ィデ ィ）
[01:37.42]NAMID
[01:38.88]オーマイ
[01:40.63]ゴゥ！ゴゥ！ゴゥ！ゴゥ！ゴゥ！
[01:45.08]ゴゥ！ゴゥ！ゴゥ！ゴゥ！ゴゥ！ゴゥ！
[01:49.65]ゴゥ！ゴゥ！ゴゥ！ゴゥ！ゴゥ！
[01:54.54]ゴゥ！ゴゥ！ゴゥ！
[01:56.47]ギャアアアアア
[01:57.67]ウェルカムトゥーザブレインテン
[01:59.25]
[02:17.45]またあなた？保健室はサボるためにあるんじゃ無無無無無無
[02:22.06]GO!
[02:22.86]先生私は正気に戻るんですか？
[02:26.95]セセセ セセ先生私は正気に戻るんですか？
[02:31.56]セセ セセセ先生私は正気に戻るんですか？
[02:36.32]セセセ セセ先生私は正気に
[02:40.54]
[03:01.39]お姫様にはなれない
[03:06.03]あの頃には戻れない 戻らない
[03:10.55]お姫様にはなれない
[03:15.34]この痛みには勝てない 仕方ない
[03:18.68]NA MIDA（ウェウェ）
[03:20.83]NA MIDA（ウェウェ）
[03:23.22]NA MIDA（ウェウェ）
[03:25.54]NAMID
[03:27.00]エーエーエーエエイーイー
[03:27.98]NA MIDA（ウェウェイーイー）
[03:30.27]NA MIDA（ウェウェイーイー）
[03:32.42]NA MIDA（ウェウェイーイー）
[03:34.83]NAMIDA（ウェ）
[03:37.22]
`,
      statusMsg: 'MARETU - マジカルドクター · LRCLIB #41703381 (đã kiểm nhịp gốc)'
    },
    {
      id: 'idiot',
      index: 8,
      title: 'You Are an Idiot!',
      aliases: ['You Are an Idiot', 'You Are an Idiot!', 'Yaai', 'APOCALIPSIS mentalHAZRD'],
      artist: 'APOCALIPSIS, mentalHAZRD',
      album: '2006 Yaai!',
      fullTitle: 'APOCALIPSIS, mentalHAZRD - You Are an Idiot!',
      src: 'assets/music/you-are-an-idiot.mp3',
      durationSec: 125.884,
      lyrics: `[ti:You Are an Idiot!]
[ar:APOCALIPSIS, mentalHAZRD]
[al:2006 Yaai!]
[length:02:06]
[00:00.05]<00:00.05>あんた<00:00.55>本当に<00:01.25>バカですね
[00:02.60]
[00:25.10]<00:25.10>You <00:25.32>are <00:25.55>an <00:25.78>idiot! (<00:26.43>You <00:26.65>are <00:26.88>an <00:27.10>idiot!)
[00:27.77]<00:27.77>You <00:27.99>are <00:28.22>an <00:28.45>idiot! (<00:29.10>You <00:29.32>are <00:29.55>an <00:29.78>idiot!)
[00:30.43]<00:30.43>You <00:30.65>are <00:30.88>an <00:31.12>idiot! (<00:31.77>You <00:31.99>are <00:32.22>an <00:32.45>idiot!)
[00:33.10]<00:33.10>You <00:33.32>are <00:33.55>an <00:33.78>idiot! (<00:34.43>You <00:34.65>are <00:34.88>an <00:35.12>idiot!)
[00:35.77]<00:35.77>You <00:35.99>are <00:36.22>an <00:36.45>idiot! (<00:37.10>You <00:37.32>are <00:37.55>an <00:37.78>idiot!)
[00:38.43]<00:38.43>You <00:38.65>are <00:38.88>an <00:39.12>idiot! (<00:39.77>You <00:39.99>are <00:40.22>an <00:40.45>idiot!)
[00:41.10]<00:41.10>You <00:41.32>are <00:41.55>an <00:41.78>idiot! (<00:42.43>You <00:42.65>are <00:42.88>an <00:43.12>idiot!)
[00:43.77]<00:43.77>You <00:43.99>are <00:44.22>an <00:44.45>idiot! (<00:45.10>You <00:45.32>are <00:45.55>an <00:45.78>idiot!)
[00:46.20]<00:46.20>あんた<00:46.62>本当に<00:47.15>バカですね
[00:48.00]
[01:09.65]<01:09.65>You <01:09.90>are <01:10.15>an <01:10.42>idiot!
[01:11.05]<01:11.05>Ha <01:11.40>ha <01:11.75>ha <01:12.10>ha <01:12.45>ha <01:12.80>ha <01:13.20>ha!
[01:15.05]<01:15.05>You <01:15.30>are <01:15.55>an <01:15.82>idiot!
[01:16.45]<01:16.45>Ha <01:16.80>ha <01:17.15>ha <01:17.50>ha <01:17.85>ha <01:18.20>ha <01:18.55>ha!
[01:19.10]<01:19.10>Tennis! <01:19.45>Tennis! <01:19.80>Tennis! <01:20.15>Tennis!
[01:20.50]<01:20.50>You <01:20.75>are <01:21.00>an <01:21.28>idiot!
[01:21.90]<01:21.90>Ha <01:22.25>ha <01:22.60>ha <01:22.95>ha <01:23.30>ha <01:23.65>ha <01:24.05>ha!
[01:25.85]<01:25.85>You <01:26.10>are <01:26.35>an <01:26.62>idiot!
[01:27.25]<01:27.25>Ha <01:27.60>ha <01:27.95>ha <01:28.30>ha <01:28.65>ha <01:29.00>ha <01:29.40>ha!
[01:31.20]<01:31.20>You <01:31.42>are <01:31.65>an <01:31.88>idiot! (<01:32.53>You <01:32.75>are <01:32.98>an <01:33.20>idiot!)
[01:33.87]<01:33.87>You <01:34.10>are <01:34.32>an <01:34.55>idiot! (<01:35.20>You <01:35.42>are <01:35.65>an—)
[01:36.25]<01:36.25>あんた<01:36.68>本当に<01:37.20>バカですね
[01:38.00]
[01:59.80]<01:59.80>You <02:00.20>are <02:00.60>an <02:01.05>idiot!
[02:01.80]<02:01.80>Ha <02:02.18>ha <02:02.55>ha <02:02.92>ha <02:03.30>ha <02:03.70>ha <02:04.10>ha!
[02:04.85]
`,
      statusMsg: 'APOCALIPSIS, mentalHAZRD - You Are an Idiot! · 180 BPM word-sync (đã chuẩn hóa nhịp & ngắt drop)'
    }
  ];
  function cleanUploadedAudioFilename(rawName) {
    return String(rawName || '')
      .replace(/\.[^.]+$/, '')
      .replace(/[_-][0-9a-f]{7,10}$/i, '')
      .replace(/[_(\s]+(?:\d+)[_)\s]*$/g, '')
      .replace(/\s*_-_\s*/g, ' - ')
      .replace(/__+/g, ' ')
      .replace(/_/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  function matchBuiltinTrackByTitle(rawName, tracks = BUILTIN_TRACKS) {
    const cleaned = cleanUploadedAudioFilename(rawName)
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!cleaned || !Array.isArray(tracks)) return null;
    for (const bt of tracks) {
      const candidates = [
        String(bt.title || '').replace(/\([^)]*\)/g, ''),
        ...(Array.isArray(bt.aliases) ? bt.aliases : [])
      ];
      for (const cand of candidates) {
        const baseTitle = String(cand || '')
          .toLowerCase()
          .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        if (baseTitle.length >= 4 && cleaned.includes(baseTitle)) {
          return bt;
        }
      }
    }
    return null;
  }

  let activeBuiltinTrackId = 'livelearn';

  const lyricState = {
    lines: [],
    chunks: [],
    activeChunkIdx: -1,
    rawLrc: '',
    source: 'sample', // 'sample' | 'custom' | 'lrclib' | 'empty'
    syncMode: 'word', // 'word' | 'line' | 'mixed'
    requestToken: 0,
    dirty: true
  };
  let hasCustomAudio = false;

  function parseTimestampTag(m, s, frac) {
    const mins = parseInt(m, 10) || 0;
    const secs = parseInt(s, 10) || 0;
    const ms = frac ? parseFloat('0.' + frac) : 0;
    return mins * 60 + secs + ms;
  }


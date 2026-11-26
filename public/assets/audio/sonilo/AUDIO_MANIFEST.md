# Sonilo soundbank — Clawdy — agent-training league

AI-generated audio bank created with [Sonilo](https://sonilo.com) (Pro trial, November 2026),
loudness-normalized (SFX −16 LUFS / music −18 LUFS / ambience −30 LUFS, TP −1.5) and encoded as OGG Vorbis q6.

## Usage doctrine

- **Round-robin the variations**: never play the same variant twice in a row; random pitch ±5% / volume ±1dB at runtime hides repetition further.
- Files are named `<event>_g<generation>v<variant>.ogg` — all files under one event folder are interchangeable variations.
- Beds (ambience/long music) are not seamless loops: crossfade ~2s at the loop point or alternate two cues.

## Events

### sfx/crowd_idle_bed (120s target)
- prompt: `large arena crowd idle murmur: thousands of people talking and shuffling before a match, expectant atmosphere, seamless ambience bed, no music, no distinct words`

### sfx/crowd_anticipation_bed (120s target)
- prompt: `arena crowd rising anticipation: excited murmur swelling with occasional cheers and whistles, energy building before climax, seamless ambience bed, no music, no distinct words`

### sfx/crowd_eruption (4s target)
- prompt: `arena crowd eruption: massive explosive cheering and applause, ecstatic roar after a decisive moment, stadium crowd at peak excitement`

### sfx/crowd_gasp (2s target)
- prompt: `arena crowd collective gasp: thousands inhaling in shock at once, sudden tension, then brief silence`

### sfx/impact_hit (1s target)
- prompt: `arena rover collision impact: heavy metallic thud with scraping bumper grind, remote-control vehicle crash, punchy and clean, single hit`

### sfx/whoosh (1s target)
- prompt: `fast electric rover pass-by whoosh: quick electric motor whine doppler sweep, agile vehicle darting past, energetic`

### sfx/training_room_bed (90s target)
- prompt: `quiet workshop tuning room ambience: calm spacious indoor room tone with occasional soft servo whirs and distant equipment clanks, focused pit-garage atmosphere, seamless bed, no music`

### sfx/stinger_round_start (3s target)
- prompt: `arena round start stinger: dramatic drum hit with rising synth swell, battle begins announcement, energetic sports broadcast style`

### sfx/stinger_rank_up (4s target)
- prompt: `glorious rank up fanfare: bright ascending heroic brass and chimes, achievement unlocked, deeply rewarding, short celebration`

### sfx/stinger_victory (5s target)
- prompt: `arena victory stinger: triumphant punchy fanfare with crowd noise energy, decisive win, upbeat electronic orchestral hybrid`

### sfx/stinger_defeat (5s target)
- prompt: `arena defeat stinger: short descending electronic sting, deflating loss, muted and brief, not punishing`

### sfx/flood_warning (3s target)
- prompt: `flash flood warning klaxon in a desert canyon: echoing alarm tone with distant rumbling water approaching, urgent environmental danger`

### sfx/flood_surge_bed (30s target)
- prompt: `flash flood water rushing through a canyon: powerful churning water surge, continuous roar, no voices, seamless bed`

### sfx/crowd_short_cheer (2s target)
- prompt: `arena crowd short excited cheer burst: quick positive reaction to a skillful move, medium stadium crowd, brief`

### music/hype_loop_a (90s)
- prompt: `arena competition hype music: driving electronic sports anthem, punchy drums, energetic synth hooks, esports broadcast energy, no vocals, loopable`

### music/hype_loop_b (90s)
- prompt: `arena competition hype music: driving electronic sports anthem, punchy drums, variation with darker aggressive bass, esports broadcast energy, no vocals, loopable`

### music/training_calm (90s)
- prompt: `focused training montage music: steady motivating electronic pulse, calm determination, light optimistic synths, no vocals, loopable`

## Provenance & license

- Generated 2026-11-26 under the Sonilo Pro trial on the papaandthejimjams@gmail.com account.
- Full generation records (task JSON with timestamps, prompts, file ids) are archived in the
  `sonilo-audio-pipeline` repository under `out/provenance/tasks/` — keep them as license evidence.
- Original m4a masters + normalized wav masters live in `sonilo-audio-pipeline/out/clawdy/`.
- Sonilo's license grants commercial use for assets generated on a paid plan; the Pro trial was an active paid-tier plan at generation time.

# Scoring table and encounter IDs

Everything here is generated from `src/core/profile.js` and `src/core/director.js`. Change the tables in
those files, not the engine, to retune the game. It is a fictional narrative device, not an assessment.

## The model in one paragraph

Each of the four pairs (EI, SN, TF, JP) has a signed score in [-1, 1], starting at 0. Positive leans to the
first letter. For one pair:

```
quizSum    = sum of answers (+1 option A, -1 option B, 0 "not sure") over that pair's 4 items
behaviour  = clamp(sum of event weights for that pair, -0.9, +0.9)
             (at most 4 events per chapter count)
score      = clamp((1 * quizSum + behaviour) / 4, -1, 1); |score| < 0.05 becomes 0
letter     = first/second letter if |score| >= 0.2 and observations >= 2, otherwise "?"
confidence = min(1, |score|) * min(1, observations / 4)   (game-internal, not a statistic)
```

Quiz and behaviour evidence are stored separately. Behaviour is capped at 0.9, which is less than one
quiz answer, so small repeated actions can never outvote a deliberate answer. Re-answering a quiz item
replaces the old answer. Each in-game decision is counted once; replaying it does nothing; decisions marked
"revisable" can be changed and the new choice replaces the old. The six narrative variables are simple
clamped sums in [-1, 1] with at most 6 events per chapter.

The three original story axes (connection, certainty, discovery) are kept separate. They are integer sums
of the "Story axes" column, always recorded, and only pick the one-line epilogue. They survive a profile reset.

Never used: idle time, hesitation, speed, input device, missed inputs, pausing, retries, minigame replays,
accessibility or assist settings, intensity, or anything outside the game. There is a unit test for this.

## Behaviour events

| Event ID | Decision (counted once) | Chapter | Source | Story axes | Pair weights | Variable weights | Why |
|---|---|---|---|---|---|---|---|
| `ev.pet.greet` | pet.first | lobby | pet | connection:1 | TF:-0.2 | attachment:0.35,nostalgia:0.1 | You greeted your old pet. |
| `ev.pet.observe` | pet.first | lobby | pet | certainty:1 | TF:0.2,SN:0.15 | attachment:0.05,structure:0.1 | You checked the pet’s status panel before anything else. |
| `ev.pet.leave` | pet.first | lobby | pet | discovery:1 | EI:-0.15 | attachment:-0.25,exploration:0.1 | You left the pet to itself and moved on. |
| `ev.pet.follow` | pet.route (revisable) | lobby | pet | none | EI:0.2 | attachment:0.3 | You asked the pet to come with you. |
| `ev.pet.stay` | pet.route (revisable) | lobby | pet | none | EI:-0.2 | attachment:-0.1 | You asked the pet to wait in your room. |
| `ev.lobby.answer` | lobby.anomaly | lobby | anomaly | connection:2 | EI:0.25,TF:-0.15 | trust:0.25,nostalgia:0.2 | You answered the thing that should not have been switched on. |
| `ev.lobby.verify` | lobby.anomaly | lobby | anomaly | certainty:2 | SN:0.25,TF:0.2 | trust:-0.2,structure:0.2 | You checked the dates before believing it. |
| `ev.lobby.trace` | lobby.anomaly | lobby | anomaly | discovery:2 | SN:-0.25,JP:-0.15 | oddity:0.3,exploration:0.2 | You followed the oddity to see where it led. |
| `ev.lobby.ignore` | lobby.anomaly | lobby | anomaly | none | JP:0.2 | oddity:-0.3,structure:0.15 | You left the oddity alone and kept to the objective. |
| `ev.reef.tap` | reef.anomaly | reef | anomaly | connection:2 | TF:-0.25,EI:0.15 | trust:0.2,oddity:0.15 | You tapped the glass back at the fourth creature. |
| `ev.reef.count` | reef.anomaly | reef | anomaly | certainty:2 | SN:0.25,JP:0.15 | structure:0.25,trust:-0.1 | You counted the tank again. |
| `ev.reef.follow` | reef.anomaly | reef | anomaly | discovery:2 | SN:-0.25,JP:-0.2 | exploration:0.25,oddity:0.25 | You followed where the fourth creature was pointing. |
| `ev.reef.memory` | reef.memory | reef | memory | none | none | nostalgia:0.3 | You read the old high-score table to the end. |
| `ev.club.sit` | club.response | club | dialogue | connection:2 | TF:-0.25,JP:-0.1 | nostalgia:0.25,trust:0.15 | You sat down beside the empty sleeping bag. |
| `ev.club.rewind` | club.response | club | dialogue | certainty:2 | TF:0.25,SN:0.2 | structure:0.25 | You rewound to the time stamp. |
| `ev.club.behind` | club.response | club | dialogue | discovery:2 | SN:-0.25,JP:-0.2 | exploration:0.3,oddity:0.2 | You listened behind the television. |
| `ev.club.optional` | club.optional | club | memory | discovery:1 | none | exploration:0.2 | You looked into the optional scene on the way. |
| `ev.route.direct` | archive.route | archive | route | certainty:1 | JP:0.25 | structure:0.25 | You went straight to the recording. |
| `ev.route.wander` | archive.route | archive | route | discovery:1 | JP:-0.25 | exploration:0.25 | You walked the long way round the television pile first. |
| `ev.end.preserve` | ending | archive | dialogue | connection:2 | TF:-0.2 | attachment:0.2,nostalgia:0.3 | You chose to leave the world running. |
| `ev.end.understand` | ending | archive | dialogue | certainty:2 | TF:0.2 | structure:0.2 | You chose to take the recording and read the log. |
| `ev.end.beyond` | ending | archive | dialogue | discovery:2 | SN:-0.2 | exploration:0.3 | You chose the door that was not on the map. |

## Quiz items (original wording)

| Item | Pair | Prompt | Option A (first letter) | Option B (second letter) | Shown first |
|---|---|---|---|---|---|
| `q-ei-1` | EI | The lobby has two free beanbags. Where do you drop your bag? | Next to the busy chat table | In the corner with the good view | a |
| `q-ei-2` | EI | You finish a tricky level. What happens next? | I tell someone how I did it | I replay it quietly to see it again | b |
| `q-ei-3` | EI | A new room opens on the map today. | I go when my friends are going | I look around before it fills up | a |
| `q-ei-4` | EI | Your perfect Saturday login is… | A party room with the music up | Decorating my room for an hour | b |
| `q-sn-1` | SN | A poster in the hall is slightly different today. | I check exactly what changed | I wonder what it is hinting at | a |
| `q-sn-2` | SN | You are given a treasure map. | I follow the marked steps | I guess what the mapmaker was thinking | b |
| `q-sn-3` | SN | Describe your pet in one go. | Its colour, its size, the noise it makes | What it reminds me of | b |
| `q-sn-4` | SN | A game has a secret. How do you find it? | I try every tile, one by one | I chase the idea that feels right | a |
| `q-tf-1` | TF | Two players both want the last sticker. | Whoever was first in line gets it | Whoever it means the most to gets it | b |
| `q-tf-2` | TF | A friend’s drawing has a mistake in it. | I point it out so they can fix it | I say what I like about it first | a |
| `q-tf-3` | TF | The club needs a new rule. | One rule that is the same for everyone | A rule that bends for each situation | a |
| `q-tf-4` | TF | You are picking a team captain. | The one with the best record | The one everybody feels good around | b |
| `q-jp-1` | JP | There are five rooms to visit before bedtime. | I pick an order before I start | I go wherever the nearest door is | b |
| `q-jp-2` | JP | Your room is half decorated. | I finish it before doing anything else | I leave it open and add things as I find them | a |
| `q-jp-3` | JP | The quest log says “optional”. | I tick it off anyway, in order | I see if I bump into it later | b |
| `q-jp-4` | JP | A countdown appears on the big screen. | I am already where I need to be | I see how much I can fit in first | a |

## Encounter registry

Selection is deterministic: weight = base + sum(feature x coefficient), floored at 0, plus a seeded nudge of
at most 0.04 to settle exact ties the same way for the same seed. The highest eligible weight wins.
Features are the four pair scores, the six variables, and each story axis's share minus one third.
With adaptation off or no consent, the encounter marked neutral is always used. Intensity "Gentle" removes
severity 2 encounters; intensity is not part of the profile. A chosen encounter is saved and never re-rolled.
Cooldown and exclusivity fields exist in the registry; with one encounter per slot in this chapter they
are not exercised yet.

| Encounter ID | Slot | Severity | Base | Weight rules | Requires | Fallback | What happens |
|---|---|---|---|---|---|---|---|
| `enc.lobby.friend_ping` | lobby | 1 | 0.3 | connection:1.2,EI:0.5,TF:-0.4,attachment:0.4,nostalgia:0.3 | none | enc.lobby.other_trace | An offline friend’s prerecorded message plays on the Friends screen. |
| `enc.lobby.notice_contradiction` | lobby | 1 | 0.3 | certainty:1.2,SN:0.5,JP:0.4,structure:0.4,TF:0.2 | none | enc.lobby.other_trace | The notice board contradicts itself about when the world closed. |
| `enc.lobby.other_trace` | lobby | 1 | 0.42 | discovery:0.9,EI:-0.4,SN:-0.3,oddity:0.3 | none | is the neutral route | A name tag for another account hangs over an empty beanbag. |
| `enc.club.saved_seat` | club | 1 | 0.25 | connection:1.3,TF:-0.5,EI:0.3,attachment:0.5,nostalgia:0.3 | none | enc.club.documented_route | A second sleeping bag is laid out, and someone left a voice message for you. |
| `enc.club.sign_rewrite` | club | 1 | 0.25 | certainty:1.3,SN:0.5,JP:0.4,TF:0.3,structure:0.4 | none | enc.club.documented_route | The running order in the corridor has been rewritten since you walked past it. |
| `enc.club.hidden_viewing_room` | club | 2 | 0.25 | discovery:1.3,SN:-0.5,JP:-0.4,exploration:0.5,oddity:0.4 | none | enc.club.documented_route | The broken-link poster in the corridor is now a door to an unlisted viewing room. |
| `enc.club.documented_route` | club | 1 | 0.4 | none (neutral) | none | is the neutral route | A staff memo by the archive door explains the same thing plainly. |
| `enc.archive.pet_escort` | archive | 1 | 0.1 | attachment:1.4,connection:0.5 | pet:true,petFollowing:true | enc.archive.plain_shelf | Your pet reaches the recording before you do and waits on top of it. |
| `enc.archive.index_cards` | archive | 1 | 0.2 | structure:1,certainty:0.8,JP:0.5,SN:0.3 | none | enc.archive.plain_shelf | Every television carries a handwritten index card. One card is blank. |
| `enc.archive.all_channels` | archive | 2 | 0.2 | discovery:0.8,oddity:0.8,exploration:0.6,SN:-0.4 | none | enc.archive.plain_shelf | Every screen shows a different room of the world, all of them empty, one of them yours. |
| `enc.archive.plain_shelf` | archive | 1 | 0.38 | none (neutral) | none | is the neutral route | The recording sits on a labelled shelf beside the pile. |

## Reproducing the two adaptive paths

Both start from a new game with profiling allowed, intensity Standard.

**Path A, "saved seat"** (expected: `enc.lobby.friend_ping`, `enc.club.saved_seat`, `enc.archive.pet_escort`)
Quiz: pick the E, S, F, J options (company, concrete detail, people, plan). Choose any pet. Greet it and ask
it to come with you. Answer the Friends screen. In Bubble Reef tap the glass back. At the television, sit
beside the sleeping bag. Go straight to the shelf.

**Path B, "unlisted room"** (expected: `enc.lobby.other_trace`, `enc.club.hidden_viewing_room`, `enc.archive.all_channels`)
Quiz: pick the I, N, T, P options. Leave the pet to sleep. Follow where the name tag points. In Bubble Reef
look where the fourth creature points. At the television, listen behind it. Walk the long way round.

**Neutral route** (expected: `enc.lobby.other_trace`, `enc.club.documented_route`, `enc.archive.plain_shelf`)
Decline profiling on the "Before you play" screen, or turn Adaptive scenes off.

`npm run smoke` plays all three in a real browser and asserts these exact IDs.

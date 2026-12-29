# شكون الذيب؟

The Loup Garou (Werewolf) card game, in Tunisian and set in an old medina, for 4 to 24 friends (8 or more is best). Everyone plays on their own phone, and the app is the narrator: it wakes each role, collects the votes, and announces who died.

## Put it online (friends anywhere)

1. Put this folder in a GitHub repository.
2. Sign up at https://render.com, choose **New > Blueprint**, and pick the repository. `render.yaml` holds all the settings.
3. Open the address Render gives you, create a village, and send your friends the invite link.

A free Render server sleeps when nobody uses it, so the first visit can take about a minute. A restart ends any game in progress, because games live in memory.

## Play on the same Wi-Fi

Install Node.js 18 or newer (https://nodejs.org), then in this folder:

```bash
npm install
```

```bash
npm start
```

Your friends open the "Same Wi-Fi" address it prints.

## How this version handles the rules

- Base cards: Villager, Werewolf, Seer, Witch, Hunter, Cupid, Little Girl, Thief, and the elected Captain.
- Expansion cards: Guard, Elder, Village Idiot, Scapegoat, Two Sisters, Fox, Bear Tamer, Raven, Big Bad Wolf, White Werewolf.
- The host sets the number of players and picks the cards. Villagers fill the other seats, and the deck is shuffled when the game starts. The balance bar is a rough guide.
- A dead player's card is shown to everyone, as in the board game. Dead players never see the cards of the living until the game is over.
- The host can switch off "Show the cards of the dead" for a harder game. The narrator then keeps calling dead roles so nobody can guess.
- Neighbours (Fox, Bear Tamer) follow the order of the player list, in a circle, skipping the dead.
- Pack members see each other as "Werewolf", so nobody knows who the White Werewolf is.
- Five days in a row without a death end the game with no winner.
- Werewolves must all pick the same victim. If they disagree when time runs out, nobody dies.
- Werewolves win only when every other player is dead.
- A tied vote leads to a second vote between the tied players. If that ties too, nobody dies.
- Little Girl: she taps Peek. Four full seconds with her eyes open gives two names, one of which is a werewolf. Any wolf can tap "Look around for a spy" (two seconds, then a pause). If both happen together, she dies instead of the victim.
- If a role's card is in the centre, the narrator still calls it and waits, so nobody can tell.
- If someone runs out of time: Cupid's lovers and the Captain's successor are random; everyone else simply does nothing.

## Development

`lang.js` holds everything the narrator says; screen labels and card texts are in `public/client.js`. The cards keep their French names underneath. Two roles were adapted: Cupid is الخطّابة, and the Bear Tamer is مول السلوڨي, whose dog barks.

`game.js` holds the rules and decides what each player may see. `server.js` handles rooms and connections. `public/` is the app. `npm test` checks the rules and plays 300 random games.

## Credits

The wolves in the night scene are adapted from [QGISsvgAnimals](https://github.com/kazuhito84455/QGISsvgAnimals), released into the public domain (Unlicense).

The narrator's voice was recorded with [Habibi-TTS](https://github.com/SWivid/Habibi-TTS) by SWivid (Tunisian setting, unified model under CC BY-NC-SA 4.0), copying a computer voice from [Supertonic 3](https://github.com/supertone-inc/supertonic) by Supertone (OpenRAIL-M). It is a computer-generated voice, not a real person. **The recordings in `public/voice/` are for non-commercial use only**, under CC BY-NC-SA 4.0. `tools/voice-lines.py` holds the words it reads, for recording again. Remove every vowel mark first, the shadda included (it makes the voice add a stray "gh"), and write الدڨازة, السلوڨي and بلڨاسم with ڨ. After changing recordings, update their lengths in `voice-secs.json` and raise the `?v=` number in `public/client.js`.

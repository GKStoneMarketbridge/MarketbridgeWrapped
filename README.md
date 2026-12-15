# Marketbridge Wrapped: live version

Draft for review. Phones join by scanning a QR code on the shared screen. Nothing depends on the office network: the player page is public HTTPS on GitHub Pages and answers travel through Firebase, so it works on any wifi or on mobile data.

## How it works

- `docs/` is the **player site** (what phones open). It contains no deck content. Questions arrive live from the host.
- `host/host.html` is the **presenter deck**. You run it on the computer you share in Teams. It draws the QR code, shows the live joined count and live vote splits, and drives every phone.
- Scores are worked out on each phone. Everyone sees their own total at the end. There is no leaderboard.
- Realtime messages use Firebase Realtime Database over plain HTTPS (no sign-in, no SDK).

## Set-up (about 15 minutes)

### 1. GitHub
1. Create a new repo. Use an unguessable name (e.g. `wrapped-7k2q`) and upload everything in this folder.
2. Settings > Pages > Build from branch > `main` and folder `/docs`. Save.
3. Your player address will be `https://YOURORG.github.io/REPONAME/` (shown on that Pages screen).

### 2. Firebase
1. console.firebase.google.com > Add project (analytics off).
2. Build > Realtime Database > Create database. Pick a European region. Start in locked mode.
3. Rules tab: paste the contents of `firebase-rules.json` and Publish.
4. Copy the database URL from the Data tab (looks like `https://NAME-default-rtdb.europe-west1.firebasedatabase.app`).

### 3. Config
Edit `docs/config.js`:
```js
window.WRAPPED_CONFIG = {
  firebaseDbUrl: "https://NAME-default-rtdb.europe-west1.firebasedatabase.app",
  playerUrl: "https://YOURORG.github.io/REPONAME/"
};
```
Commit. Pages updates in a minute or two.

### 4. Run it
- Download the repo and open a terminal in it: `python3 -m http.server 8000`, then open `http://localhost:8000/host/host.html`. (Opening the file directly also works once `playerUrl` is set.)
- The first card shows the QR code, the 5-character room code and the joined count.
- Share the browser window in Teams. Click or press the right arrow to advance. Quiz cards run a 7 second timer and reveal automatically.
- **Play again** on the last card starts a fresh game and resets every phone's score.

### 5. Test before the day
1. Open the host page, scan the QR with a phone **on mobile data with wifi off**. It should join and the count should go up.
2. Repeat on a different wifi (home, guest).
3. Run a quiz card and check the phone shows the question, your answer, the reveal and points.
4. Skip to the last card and check the phone shows its total.

No Firebase yet? Leave `firebaseDbUrl` empty for demo mode: host and player in two tabs of the same browser can talk to each other. This tests the flow only, not other devices.

## Things to check before use

- **GitHub Pages and public repos are public.** `docs/` has no deck data and is noindex. `host/host.html` contains internal figures and a client name. Pages only serves `/docs`, but a public repo still shows every file in it. **Recommended: upload only `docs/` (plus README and rules) to GitHub, and keep `host/` on your own computer** next to a copy of `docs/` so `../docs/` resolves. If the repo is private, check with IT whether your plan allows Pages.
- **Firebase rules are open for `/rooms/*`.** Anyone with the URL could write to a room. That's fine for a one-off fun quiz, but delete the database or the project afterwards.
- The vote counts on the host are **live only when players have joined**. With no players, the cards show simulated sample votes, tagged "Sample votes".
- Scores live in each phone's browser. Clearing site data mid-game resets that person's score.
- The Firebase connection was tested here only against a local stand-in, not real Firebase. Run step 5 for real before the all-hands.

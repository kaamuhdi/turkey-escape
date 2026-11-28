# turkey-escape

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![make.fun rank](https://make.fun/badge/turkey-run-game-01/kaamuhdi/turkey-escape/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![make.fun reward](https://make.fun/badge/turkey-run-game-01/kaamuhdi/turkey-escape/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Turkey Trot: Great Escape** — a complete turkey escape game that runs offline in a desktop browser from static files. You are the turkey, and Thanksgiving dinner is coming for you: outrun the farmer through the farmyard, the barn and the kitchen, jump fences, hay bales and ovens, dodge falling carving knives, duck into haystacks to hide, grab corn for points, and reach the forest gate 1500 m away to escape. Keyboard (arrows/WASD/Space) and mouse/touch (click to jump, on-screen JUMP/HIDE buttons) both work; sounds are synthesized in code with the WebAudio API, no audio files.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no dependencies, no network. `main.ts` (Node 22, standard library only) hands the entry in: `MAKEFUN_OUTPUT_DIR=out node main.ts`.

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
